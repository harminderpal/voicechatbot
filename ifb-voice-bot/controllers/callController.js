/**
 * Call Controller
 * Handles incoming calls and conversation flow
 */

const { v4: uuidv4 } = require('uuid');
const conversationManager = require('../services/conversationManager');
const llmService = require('../services/llmService');
const caseManagementService = require('../services/caseManagementService');
const twilioVoiceService = require('../services/twilioVoiceService');
const { asyncHandler } = require('../middleware/errorHandler');
const { logger } = require('../middleware/logger');
const validators = require('../utils/validators');
const constants = require('../config/constants');

class CallController {
  static buildGatherResponse(botResponse, sessionId) {
    return `<?xml version="1.0" encoding="UTF-8"?>
      <Response>
        <Gather
          input="speech"
          timeout="8"
          language="hi-IN"
          speechTimeout="auto"
          actionOnEmptyResult="true"
          action="/voice/process-speech?sessionId=${sessionId}"
          method="POST"
        >
          <Say language="hi-IN" voice="alice">
            ${botResponse}
          </Say>
        </Gather>
      </Response>`;
  }

  static getPromptForCurrentState(sessionId, currentState) {
    const data = conversationManager.getExtractedData(sessionId);

    switch (currentState) {
      case constants.CALL_STATES.INTENT_DETECTION:
        return 'कृपया बताएं कि आप आज हमसे क्या सहायता चाहते हैं? क्या यह सर्विस के लिए है, इंस्टॉलेशन के लिए, या कोई सामान्य प्रश्न है?';
      case constants.CALL_STATES.CUSTOMER_IDENTIFICATION:
        if (!validators.validateMobileNumber(data.mobileNumber)) {
          return 'कृपया अपना 10 अंकों का मोबाइल नंबर बताएं।';
        }
        if (!data.customerName) {
          return 'कृपया अपना पूरा नाम बताएं।';
        }
        if (!validators.validatePincode(data.pincode)) {
          return 'कृपया अपना 6 अंकों का पिनकोड बताएं।';
        }
        return 'धन्यवाद।';
      case constants.CALL_STATES.PRODUCT_SELECTION:
        return 'कृपया बताएं कि आपका उत्पाद कौन सा है: वॉशिंग मशीन, माइक्रोवेव, रेफ्रिजरेटर, डिशवॉशर, ओवन, या कुकटॉप?';
      case constants.CALL_STATES.ISSUE_CAPTURE:
        if (data.awaitingDate) {
          return 'कृपया साल या तारीख बताएं (जैसे: 2022 या 15/03/2022)।';
        }
        return 'कृपया बताएं कि आपके उत्पाद में क्या समस्या है।';
      case constants.CALL_STATES.CONFIRMATION:
        return 'अगर सारी जानकारी सही है तो "हाँ" बोलें, नहीं तो "नहीं" बोलें।';
      default:
        return 'कृपया दोबारा बोलें।';
    }
  }

  static isCorrectionOrRepeatRequest(userInput) {
    const text = (userInput || '').toLowerCase();
    // Intentionally narrow — exclude common Hindi words (nahi/nahin) that appear
    // legitimately in name-giving and other conversational contexts.
    return /\b(wrong|incorrect|galat|glt|dobara|again|repeat|phir se)\b/.test(text);
  }

  /**
   * Handle incoming call from Twilio
   */
  static handleIncomingCall = asyncHandler(async (req, res) => {
    try {
      const { From, To, CallSid } = req.body;
      
      logger.info('Incoming call received', { from: From, callSid: CallSid });

      // Create new conversation session
      const session = conversationManager.createSession(From, {
        callSid: CallSid,
        toNumber: To,
      });

      // Greeting is already spoken in TwiML, so collect the very next user input as intent.
      conversationManager.updateState(session.sessionId, constants.CALL_STATES.INTENT_DETECTION);
      conversationManager.addConversationTurn(
        session.sessionId,
        'bot',
        'नमस्ते, आईएफबी एप्लायंसेस कस्टमर केयर में आपका स्वागत है। कृपया बताएं, मैं आपकी कैसे मदद कर सकता हूँ?'
      );

      // Generate greeting TwiML response
      const twiml = twilioVoiceService.generateGreetingTwiML(session.sessionId);

      res.type('text/xml');
      res.send(twiml);
    } catch (error) {
      logger.error('Error handling incoming call', {
        error: error.message,
      });

      // Return error TwiML
      const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
      <Response>
        <Say language="hi-IN">
          क्षमा करें, कुछ तकनीकी समस्या हुई है। कृपया बाद में कोशिश करें।
        </Say>
      </Response>`;

      res.type('text/xml');
      res.send(errorTwiml);
    }
  });

  /**
   * Process user speech input
   */
  static processSpeechInput = asyncHandler(async (req, res) => {
    try {
      const { SpeechResult, CallSid } = req.body;
      const userInput = (SpeechResult || '').trim();
      
      logger.info('Processing speech input', { callSid: CallSid });

      // Find session by CallSid
      // In production, retrieve from database using CallSid
      const sessionId = req.body.sessionId || null;

      if (!sessionId) {
        throw new Error('Session not found');
      }

      const session = conversationManager.getSession(sessionId);

      if (!session) {
        throw new Error('Invalid session');
      }

      const currentState = session.currentState;

      // If speech is empty/silence timeout, ask the same question again.
      if (!userInput) {
        const reprompt = CallController.getPromptForCurrentState(sessionId, currentState);
        conversationManager.addConversationTurn(sessionId, 'bot', reprompt);
        const twiml = CallController.buildGatherResponse(reprompt, sessionId);
        res.type('text/xml');
        return res.send(twiml);
      }

      // Handle explicit correction/repeat requests by asking the same question again.
      const metaIntent = await llmService.detectMetaIntent(userInput).catch(() => 'normal');
      if (metaIntent === 'repeat' || metaIntent === 'clarify' || metaIntent === 'correction' || CallController.isCorrectionOrRepeatRequest(userInput)) {
        const reprompt = CallController.getPromptForCurrentState(sessionId, currentState);
        conversationManager.addConversationTurn(sessionId, 'user', userInput);
        conversationManager.addConversationTurn(sessionId, 'bot', reprompt);
        const twiml = CallController.buildGatherResponse(reprompt, sessionId);
        res.type('text/xml');
        return res.send(twiml);
      }

      // Add user message to conversation
      conversationManager.addConversationTurn(sessionId, 'user', userInput);

      // Get conversation history for context
      const history = conversationManager
        .getConversationHistory(sessionId)
        .slice(-6) // Last 6 turns
        .map(turn => ({
          role: turn.role === 'user' ? 'user' : 'assistant',
          content: turn.message,
        }));

      // Process based on current state
      let botResponse;
      switch (currentState) {
        case constants.CALL_STATES.GREETING:
          botResponse = await CallController.handleGreeting(
            sessionId,
            userInput
          );
          break;

        case constants.CALL_STATES.INTENT_DETECTION:
          botResponse = await CallController.handleIntentDetection(
            sessionId,
            userInput,
            history
          );
          break;

        case constants.CALL_STATES.CUSTOMER_IDENTIFICATION:
          botResponse = await CallController.handleCustomerIdentification(
            sessionId,
            userInput,
            history
          );
          break;

        case constants.CALL_STATES.PRODUCT_SELECTION:
          botResponse = await CallController.handleProductSelection(
            sessionId,
            userInput,
            history
          );
          break;

        case constants.CALL_STATES.ISSUE_CAPTURE:
          botResponse = await CallController.handleIssueCapture(
            sessionId,
            userInput,
            history
          );
          break;

        case constants.CALL_STATES.CONFIRMATION:
          botResponse = await CallController.handleConfirmation(
            sessionId,
            userInput,
            history
          );
          break;

        case constants.CALL_STATES.CASE_CREATION:
          botResponse = await CallController.handleCaseCreation(sessionId);
          break;

        default:
          botResponse = 'क्षमा करें, कुछ गलत हुआ। कृपया दोबारा कोशिश करें।';
      }

      // Add bot response to conversation
      conversationManager.addConversationTurn(sessionId, 'bot', botResponse);

      // Generate TwiML response
      const twiml = CallController.buildGatherResponse(botResponse, sessionId);

      res.type('text/xml');
      res.send(twiml);
    } catch (error) {
      logger.error('Error processing speech input', {
        error: error.message,
      });

      res.type('text/xml');
      res.send(`<?xml version="1.0" encoding="UTF-8"?>
      <Response>
        <Say language="hi-IN">
          क्षमा करें, समझ नहीं आया। कृपया दोबारा बोलें।
        </Say>
      </Response>`);
    }
  });

  /**
   * Handle greeting state
   */
  static async handleGreeting(sessionId, userInput) {
    // Move to intent detection state
    conversationManager.updateState(
      sessionId,
      constants.CALL_STATES.INTENT_DETECTION
    );

    return `धन्यवाद। कृपया बताएं कि आप आज हमसे क्या सहायता चाहते हैं? क्या यह सर्विस के लिए है, इंस्टॉलेशन के लिए, या कोई सामान्य प्रश्न है?`;
  }

  /**
   * Handle intent detection
   */
  static async handleIntentDetection(sessionId, userInput, history) {
    // Extract intent using LLM
    const intent = await llmService.extractIntent(userInput);

    conversationManager.updateExtractedData(sessionId, { intent });

    // Move to customer identification
    conversationManager.updateState(
      sessionId,
      constants.CALL_STATES.CUSTOMER_IDENTIFICATION
    );

    return `धन्यवाद। अब मुझे कुछ जानकारी चाहिए। कृपया अपना पूरा नाम बताएं।`;
  }

  /**
   * Handle customer identification
   */
  static async handleCustomerIdentification(sessionId, userInput, history) {
    const extractedData = conversationManager.getExtractedData(sessionId);
    const conversationHistory = conversationManager.getConversationHistory(sessionId);

    // Extract name using LLM
    const name = await llmService.extractEntity(userInput, 'name');

    // Extract phone using LLM
    const phone = await llmService.extractEntity(userInput, 'phone');

    // Only store what was actually found — never overwrite already-captured data with null.
    const dataUpdates = {};
    if (name !== 'NOT_FOUND') dataUpdates.customerName = name;
    if (phone !== 'NOT_FOUND') {
      const cleaned = validators.cleanPhoneNumber(phone);
      if (validators.validateMobileNumber(cleaned)) dataUpdates.mobileNumber = cleaned;
    }
    // Direct name fallback: when phone is already captured, treat the spoken input
    // as the name directly (stripped of common filler words).
    if (!dataUpdates.customerName && !extractedData.customerName && validators.validateMobileNumber(extractedData.mobileNumber)) {
      const directName = userInput
        .replace(/\b(mera|meri|my|naam|name|hai|hoon|hun|hain|is|ji|please|kripya|aur|bhi|apna|poora)\b/gi, ' ')
        .replace(/[^\p{L}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (directName.length >= 2) dataUpdates.customerName = directName;
    }
    if (Object.keys(dataUpdates).length > 0) {
      conversationManager.updateExtractedData(sessionId, dataUpdates);
    }

    const currentData = conversationManager.getExtractedData(sessionId);

    // Check which data is missing
    if (!validators.validateMobileNumber(currentData.mobileNumber)) {
      return `कृपया अपना 10 अंकों का मोबाइल नंबर बताएं।`;
    }

    if (!currentData.customerName) {
      return `और आपका नाम क्या है?`;
    }

    // Extract pincode
    const pincode = await llmService.extractEntity(userInput, 'pincode');

    if (pincode !== 'NOT_FOUND') {
      conversationManager.updateExtractedData(sessionId, {
        pincode: validators.cleanPincode(pincode),
      });

      // Move to product selection
      conversationManager.updateState(
        sessionId,
        constants.CALL_STATES.PRODUCT_SELECTION
      );

      return `धन्यवाद। अब कृपया बताएं कि आप किस उत्पाद की सहायता चाहते हैं? वॉशिंग मशीन, माइक्रोवेव, रेफ्रिजरेटर, डिशवॉशर, ओवन, या कुकटॉप?`;
    }

    return `कृपया अपना 6 अंकों का पिनकोड बताएं।`;
  }

  /**
   * Handle product selection
   */
  static async handleProductSelection(sessionId, userInput, history) {
    // Extract product type
    const product = await llmService.extractEntity(userInput, 'product');

    if (product === 'NOT_FOUND') {
      return `क्षमा करें, समझ नहीं आया। कृपया वॉशिंग मशीन, माइक्रोवेव, रेफ्रिजरेटर, डिशवॉशर, ओवन, या कुकटॉप से कोई एक बताएं।`;
    }

    conversationManager.updateExtractedData(sessionId, {
      productType: product,
    });

    // Move to issue capture
    conversationManager.updateState(sessionId, constants.CALL_STATES.ISSUE_CAPTURE);

    return `धन्यवाद। अब कृपया विस्तार से बताएं कि आपके ${product} में क्या समस्या है?`;
  }

  /**
   * Handle issue capture (including purchase date)
   */
  static async handleIssueCapture(sessionId, userInput, history) {
    const data = conversationManager.getExtractedData(sessionId);
    const isAwaitingDate = data.awaitingDate === true;

    // If we're waiting for a date, extract it from this message
    if (isAwaitingDate) {
      const dateMatch = userInput.match(/\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4})\b/);
      const purchaseDate = dateMatch ? dateMatch[0] : null;

      if (!purchaseDate) {
        return `क्षमा करें, कोई तारीख नहीं मिली। कृपया साल या तारीख बताएं (जैसे: 2022 या 15/03/2022)।`;
      }

      conversationManager.updateExtractedData(sessionId, { purchaseDate, awaitingDate: false });
      conversationManager.updateState(sessionId, constants.CALL_STATES.CONFIRMATION);

      const confirmed = conversationManager.getExtractedData(sessionId);
      return `कृपया पुष्टि करें:\nनाम: ${confirmed.customerName}\nमोबाइल: ${confirmed.mobileNumber}\nपिनकोड: ${confirmed.pincode}\nउत्पाद: ${confirmed.productType}\nखरीद तारीख: ${confirmed.purchaseDate}\nसमस्या: ${confirmed.issue}\n\nसही है तो "हाँ" बोलें।`;
    }

    // Normal issue capture
    const issue = await llmService.extractEntity(userInput, 'issue');
    const dateMatch = userInput.match(/\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4})\b/);
    const purchaseDate = dateMatch ? dateMatch[0] : null;

    const updates = { issue };
    if (purchaseDate) updates.purchaseDate = purchaseDate;
    conversationManager.updateExtractedData(sessionId, updates);

    const freshData = conversationManager.getExtractedData(sessionId);

    // If we have both issue and date, move to confirmation
    if (freshData.purchaseDate) {
      conversationManager.updateState(sessionId, constants.CALL_STATES.CONFIRMATION);
      return `कृपया पुष्टि करें:\nनाम: ${freshData.customerName}\nमोबाइल: ${freshData.mobileNumber}\nपिनकोड: ${freshData.pincode}\nउत्पाद: ${freshData.productType}\nखरीद तारीख: ${freshData.purchaseDate}\nसमस्या: ${freshData.issue}\n\nसही है तो "हाँ" बोलें।`;
    }

    // Only have issue, ask for date
    conversationManager.updateExtractedData(sessionId, { awaitingDate: true });
    return `धन्यवाद। एक और जानकारी — यह उत्पाद कब खरीदा था? अनुमानित साल या तारीख बताएं (जैसे: 2022 या 15/03/2022)।`;
  }

  /**
   * Handle confirmation
   */
  static async handleConfirmation(sessionId, userInput, history) {
    const lowerInput = userInput.toLowerCase();

    // Check if confirmed
    if (
      lowerInput.includes('हाँ') ||
      lowerInput.includes('yes') ||
      lowerInput.includes('ha') ||
      lowerInput.includes('sahi')
    ) {
      // Move to case creation
      conversationManager.updateState(
        sessionId,
        constants.CALL_STATES.CASE_CREATION
      );

      return `धन्यवाद। मैं आपके केस को रजिस्टर कर रहा हूँ।`;
    }

    // Move back to issue capture if not confirmed
    conversationManager.updateState(
      sessionId,
      constants.CALL_STATES.ISSUE_CAPTURE
    );

    return `ठीक है, कृपया अपनी जानकारी दोबारा बताएं।`;
  }

  /**
   * Handle case creation
   */
  static async handleCaseCreation(sessionId) {
    const data = conversationManager.getExtractedData(sessionId);

    // Create case with all extracted data including purchaseDate
    const caseData = caseManagementService.createCase({
      name: data.customerName,
      mobileNumber: data.mobileNumber,
      pincode: data.pincode,
      productType: data.productType,
      issue: data.issue,
      intent: data.intent,
      purchaseDate: data.purchaseDate,
    });

    // Move to closing
    conversationManager.updateState(sessionId, constants.CALL_STATES.CLOSING);

    const response = `
    आपका केस सफलतापूर्वक रजिस्टर हो गया है।
    आपका केस नंबर है: ${caseData.caseId}
    कृपया इसे नोट कर लें। हमारा टीम 24 घंटों में आपसे संपर्क करेगी।
    धन्यवाद और अपनी समस्या के लिए खेद है।
    `;

    return response;
  }

  /**
   * Get conversation history
   */
  static getConversationHistory = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;

    const history = conversationManager.getConversationHistory(sessionId);

    res.json({
      sessionId,
      conversationHistory: history,
      timestamp: new Date(),
    });
  });

  /**
   * Get case status
   */
  static getCaseStatus = asyncHandler(async (req, res) => {
    const { caseId } = req.params;

    const caseData = caseManagementService.getCase(caseId);

    if (!caseData) {
      return res.status(404).json({
        error: 'Case not found',
        caseId,
      });
    }

    res.json({
      caseData,
      summary: caseManagementService.generateCaseSummary(caseData),
    });
  });
}

module.exports = CallController;
