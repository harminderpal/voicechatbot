/**
 * IFB Voice Bot - Main Server
 * Production-ready Voice AI Bot for Customer Care
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const twilio = require('twilio');
const { logger, requestLogger } = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');
const callController = require('./controllers/callController');

const app = express();
const PORT = process.env.PORT || 5000;

function extractLikelyName(text = '') {
  const raw = text.toString().trim();
  if (!raw) return null;

  // Ignore obvious correction/error statements that are not names.
  // Use word boundaries and exclude 'nahi'/'नहीं' — too common in normal Hindi speech
  // (e.g. "nahi, mera naam Rahul hai") to safely reject.
  if (/\b(galat|wrong|number|नंबर|mobile|मोबाइल|phone|फोन|issue|problem|दिक्कत|समस्या)\b/i.test(raw)) {
    return null;
  }

  let cleaned = raw
    .replace(/(mera|meri|mera poora|my|naam|name|hai|hoon|hun|is|ji|please|kripya|कृपया|मेरा|मेरी|पूरा|नाम|है|हूँ|जी)/gi, ' ')
    .replace(/[^\p{L}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return null;

  const parts = cleaned.split(' ').filter((p) => p.length >= 2);
  if (parts.length >= 2) return parts.slice(0, 4).join(' ');
  if (parts.length === 1 && parts[0].length >= 3) return parts[0];
  return null;
}

function formatDigitsForSpeech(value = '') {
  const digits = (value || '').toString().replace(/\D/g, '');
  return digits.split('').join(' ');
}

function extractProductFromText(text = '') {
  const t = text.toLowerCase();
  if (/(washing\s*machine|vashing|dhobi\s*machine|washer)/i.test(t)) return 'washing_machine';
  if (/(microwave|micro\s*wave)/i.test(t)) return 'microwave';
  if (/(refrigerator|fridge|freez(er)?)/i.test(t)) return 'refrigerator';
  if (/(dishwasher|dish\s*washer)/i.test(t)) return 'dishwasher';
  if (/(\boven\b)/i.test(t)) return 'oven';
  if (/(cooktop|cook\s*top|hob)/i.test(t)) return 'cooktop';
  if (/(\bac\b|air\s*conditioner|aircon)/i.test(t)) return 'ac';
  return 'NOT_FOUND';
}

function extractAddressFromText(text = '') {
  const raw = text.toString().trim();
  if (!raw) return { area: 'NOT_FOUND', pincode: 'NOT_FOUND' };

  const pincodeMatch = raw.match(/\b\d{6}\b/);
  const pincode = pincodeMatch ? pincodeMatch[0] : 'NOT_FOUND';

  let area = raw
    .replace(/\b\d{6}\b/g, ' ')
    .replace(/[,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  area = area.replace(/^(it\s*is|it's|this\s*is|my\s*area\s*is|mera\s*area\s*hai|address\s*is|mera\s*pata\s*hai)\s+/i, '').trim();

  if (!area || area.length < 3) area = 'NOT_FOUND';
  return { area, pincode };
}

function buildConfirmation(data = {}) {
  const spokenMobile = formatDigitsForSpeech(data.mobileNumber || '');
  const spokenPincode = formatDigitsForSpeech(data.pincode || '');
  const areaPart = data.area ? `${data.area}` : 'NOT_PROVIDED';
  const productPart = data.productType || 'NOT_PROVIDED';
  const issuePart = data.issue || 'NOT_PROVIDED';

  return `Thik hai ji, main confirm kar leta hoon:\n- Naam: ${data.customerName || 'NOT_PROVIDED'}\n- Number: ${spokenMobile || 'NOT_PROVIDED'}\n- Product: ${productPart}\n- Address: ${areaPart}, ${spokenPincode || 'NOT_PROVIDED'}\n- Problem: ${issuePart}\n\nKya yeh sab sahi hai?`;
}

// ============ MIDDLEWARE ============
app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001'], credentials: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(requestLogger);

// ============ ROUTES ============

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// Twilio webhook for incoming calls
app.post('/voice/webhook', callController.handleIncomingCall);

// Webhook for capturing user speech input
app.post('/voice/process-speech', callController.processSpeechInput);

// Generate Twilio Voice Access Token for browser client
app.post('/api/twilio/token', (req, res) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const apiKey = process.env.TWILIO_API_KEY || process.env.TWILIO_API_KEY_SID || process.env.TWILIO_KEY_SID;
  const apiSecret = process.env.TWILIO_API_SECRET || process.env.TWILIO_KEY_SECRET || process.env.TWILIO_SECRET;
  const twimlAppSid = process.env.TWILIO_TWIML_APP_SID || process.env.TWILIO_APP_SID || process.env.TWILIO_APPLICATION_SID;

  const missing = [];
  if (!accountSid) missing.push('TWILIO_ACCOUNT_SID');
  if (!apiKey) missing.push('TWILIO_API_KEY (or TWILIO_API_KEY_SID/TWILIO_KEY_SID)');
  if (!apiSecret) missing.push('TWILIO_API_SECRET (or TWILIO_KEY_SECRET/TWILIO_SECRET)');
  if (!twimlAppSid) missing.push('TWILIO_TWIML_APP_SID (or TWILIO_APP_SID/TWILIO_APPLICATION_SID)');

  if (missing.length) {
    return res.status(500).json({
      error: {
        message: `Twilio Voice is not configured. Missing: ${missing.join(', ')}`,
      },
    });
  }

  const identity = String(req.body?.identity || `web-user-${Date.now()}`).slice(0, 64);

  const AccessToken = twilio.jwt.AccessToken;
  const VoiceGrant = AccessToken.VoiceGrant;

  const token = new AccessToken(accountSid, apiKey, apiSecret, { identity, ttl: 3600 });
  const voiceGrant = new VoiceGrant({
    outgoingApplicationSid: twimlAppSid,
    incomingAllow: true,
  });
  token.addGrant(voiceGrant);

  return res.json({ token: token.toJwt(), identity });
});

// Get conversation history
app.get('/conversations/:sessionId', callController.getConversationHistory);

// Case status endpoint
app.get('/cases/:caseId', callController.getCaseStatus);

// ============ FRONTEND API ROUTES ============
// These are called by the React app directly (not Twilio)

// Start a new chat session (replaces Twilio webhook for browser-based UI)
app.post('/api/chat/start', async (req, res, next) => {
  try {
    const conversationManager = require('./services/conversationManager');
    const { CALL_STATES }     = require('./config/constants');
    const { phoneNumber } = req.body;

    if (!phoneNumber || phoneNumber.replace(/\D/g, '').length !== 10) {
      return res.status(400).json({ error: { message: 'Invalid phone number' } });
    }

    const session = conversationManager.createSession(phoneNumber);

    // Immediately advance past the GREETING state so the message handler
    // starts at INTENT_DETECTION (the greeting has already been delivered)
    conversationManager.updateState(session.sessionId, CALL_STATES.INTENT_DETECTION);

    const greeting =
      'Namaste! IFB services mein aapka swagat hai. Main aapki kaise madad kar sakta hoon?';

    conversationManager.addConversationTurn(session.sessionId, 'bot', greeting);

    res.json({
      sessionId: session.sessionId,
      reply: greeting,
      state: session.currentState,
    });
  } catch (err) {
    next(err);
  }
});

// Send a message in an existing chat session
app.post('/api/chat/message', async (req, res, next) => {
  try {
    const conversationManager = require('./services/conversationManager');
    const llmService           = require('./services/llmService');
    const caseService          = require('./services/caseManagementService');
    const validators           = require('./utils/validators');
    const { CALL_STATES }      = require('./config/constants');
    const { sessionId, message } = req.body;

    if (!sessionId || !message) {
      return res.status(400).json({ error: { message: 'sessionId and message required' } });
    }

    const session = conversationManager.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: { message: 'Session not found' } });
    }

    // ── META-INTENT DETECTION (repeat, clarify, correction, escalate, etc.) ──
    const metaIntent = await llmService.detectMetaIntent(message).catch(() => 'normal');
    
    if (metaIntent === 'repeat') {
      const history = conversationManager.getConversationHistory(sessionId);
      const lastBotMsg = [...history].reverse().find((t) => t.role === 'bot');
      const reply = lastBotMsg
        ? `Thik hai, dobara keh raha hoon:\n\n${lastBotMsg.message}`
        : 'Sorry, mujhe thoda clear nahi suna, kya aap dobara bata sakte ho?';
      conversationManager.addConversationTurn(sessionId, 'bot', reply);
      return res.json({ reply, state: session.currentState });
    }
    if (metaIntent === 'clarify') {
      const reply = 'Sorry, mujhe thoda clear nahi suna, kya aap dobara bata sakte ho?';
      conversationManager.addConversationTurn(sessionId, 'bot', reply);
      return res.json({ reply, state: session.currentState });
    }
    if (metaIntent === 'escalate') {
      const reply = 'Bilkul ji. Main is request ko humare senior support team ko forward kar raha hoon. Koi agent jald hi aapko call karega. Dhanyavaad!';
      conversationManager.addConversationTurn(sessionId, 'bot', reply);
      return res.json({ reply, state: 'closing', escalated: true });
    }
    if (metaIntent === 'correction') {
      // Track correction turn.
      conversationManager.addConversationTurn(sessionId, 'user', message);
      session.metadata.retryCount = 0;

      // If user says previously captured number/name is wrong, reset and ask again.
      const correctionText = message.toLowerCase();
      const isNumberCorrection = /(number|mobile|phone|नंबर|मोबाइल|फोन)/i.test(correctionText);
      const isNameCorrection = /(name|नाम)/i.test(correctionText);
      const isProductCorrection = /(product|appliance|machine|fridge|ac|microwave|dishwasher|oven|cooktop|उत्पाद|प्रोडक्ट)/i.test(correctionText);
      const isIssueCorrection = /(issue|problem|complaint|fault|समस्या|दिक्कत|प्रॉब्लम)/i.test(correctionText);
      const isAddressCorrection = /(address|area|locality|पता|एरिया|इलाका|लोकैलिटी)/i.test(correctionText);
      const isPincodeCorrection = /(pincode|pin code|postal|पिनकोड|पिन कोड)/i.test(correctionText);

      if (session.currentState === CALL_STATES.CUSTOMER_IDENTIFICATION && isNumberCorrection) {
        conversationManager.updateExtractedData(sessionId, { mobileNumber: null });
        const reply = 'Thik hai ji, main number update kar deta hoon. Kripya apna sahi 10 digit mobile number batayein.';
        conversationManager.addConversationTurn(sessionId, 'bot', reply);
        return res.json({ reply, state: session.currentState });
      }

      if (session.currentState === CALL_STATES.CUSTOMER_IDENTIFICATION && isNameCorrection) {
        conversationManager.updateExtractedData(sessionId, { customerName: null });
        const reply = 'Thik hai ji, naam update kar deta hoon. Kripya apna poora naam dobara batayein.';
        conversationManager.addConversationTurn(sessionId, 'bot', reply);
        return res.json({ reply, state: session.currentState });
      }

      if ((session.currentState === CALL_STATES.PRODUCT_SELECTION || session.currentState === CALL_STATES.CONFIRMATION) && isProductCorrection) {
        conversationManager.updateExtractedData(sessionId, { productType: null });
        conversationManager.updateState(sessionId, CALL_STATES.PRODUCT_SELECTION);
        const reply = 'Thik hai ji, product update kar dete hain. Kripya batayein aapka sahi product kya hai — Washing Machine, Microwave, Refrigerator, Dishwasher, Oven, Cooktop, ya AC?';
        conversationManager.addConversationTurn(sessionId, 'bot', reply);
        return res.json({ reply, state: CALL_STATES.PRODUCT_SELECTION });
      }

      if ((session.currentState === CALL_STATES.ISSUE_CAPTURE || session.currentState === CALL_STATES.CONFIRMATION) && isIssueCorrection) {
        conversationManager.updateExtractedData(sessionId, {
          issue: null,
          awaitingAddress: false,
          awaitingPincode: false,
        });
        conversationManager.updateState(sessionId, CALL_STATES.ISSUE_CAPTURE);
        const reply = 'Thik hai ji, issue update kar deta hoon. Kripya dobara batayein aapke product mein kya problem aa rahi hai.';
        conversationManager.addConversationTurn(sessionId, 'bot', reply);
        return res.json({ reply, state: CALL_STATES.ISSUE_CAPTURE });
      }

      if ((session.currentState === CALL_STATES.ISSUE_CAPTURE || session.currentState === CALL_STATES.CONFIRMATION) && isAddressCorrection) {
        conversationManager.updateExtractedData(sessionId, {
          area: null,
          address: null,
          awaitingAddress: true,
          awaitingPincode: false,
        });
        conversationManager.updateState(sessionId, CALL_STATES.ISSUE_CAPTURE);
        const reply = 'Thik hai ji, address update kar deta hoon. Kripya apna area/locality aur pincode dobara batayein.';
        conversationManager.addConversationTurn(sessionId, 'bot', reply);
        return res.json({ reply, state: CALL_STATES.ISSUE_CAPTURE });
      }

      if ((session.currentState === CALL_STATES.ISSUE_CAPTURE || session.currentState === CALL_STATES.CONFIRMATION) && isPincodeCorrection) {
        conversationManager.updateExtractedData(sessionId, {
          pincode: null,
          awaitingPincode: true,
          awaitingAddress: false,
        });
        conversationManager.updateState(sessionId, CALL_STATES.ISSUE_CAPTURE);
        const reply = 'Bilkul ji, pincode update kar dete hain. Kripya sahi 6 digit pincode batayein.';
        conversationManager.addConversationTurn(sessionId, 'bot', reply);
        return res.json({ reply, state: CALL_STATES.ISSUE_CAPTURE });
      }

      // Generic correction fallback when field is unclear.
      const genericReply = 'Thik hai ji, main details update kar deta hoon. Kripya jis detail ko sahi karna hai woh clearly batayein (number, naam, product, issue, address ya pincode).';
      conversationManager.addConversationTurn(sessionId, 'bot', genericReply);
      return res.json({ reply: genericReply, state: session.currentState });
    } else if (metaIntent === 'frustration') {
      const reply = 'Mujhe samajh aata hai, aur main aapki poori madad karna chahta hoon. Kripya mujhe batayein kya problem hai?';
      conversationManager.addConversationTurn(sessionId, 'bot', reply);
      return res.json({ reply, state: session.currentState });
    } else if (metaIntent === 'interrupt') {
      const reply = 'Bilkul ji, main sun raha hoon. Bataiye.';
      conversationManager.addConversationTurn(sessionId, 'bot', reply);
      return res.json({ reply, state: session.currentState });
    }

    // ── Detect language on first user message (only if not yet set) ──
    const d0 = conversationManager.getExtractedData(sessionId);
    if (!d0.language || d0.language === 'hinglish') {
      const detectedLang = await llmService.detectLanguage(message).catch(() => 'hinglish');
      conversationManager.updateExtractedData(sessionId, { language: detectedLang });
    }

    // ── NORMAL FLOW ──
    if (metaIntent !== 'correction') {
      conversationManager.addConversationTurn(sessionId, 'user', message);
    }

    // ── Retry guard: if user has failed 3 times in a row, escalate ──
    const MAX_RETRIES = 3;
    if (session.metadata.retryCount >= MAX_RETRIES) {
      const escalationMsg = 'Kshama karein, baar baar galat jaankari mili. Hamara agent aapse jald contact karega. Dhanyavaad.';
      conversationManager.addConversationTurn(sessionId, 'bot', escalationMsg);
      return res.json({ reply: escalationMsg, state: 'closing', escalated: true });
    }

    let reply = '';
    let caseId = null;
    const state = session.currentState;

    // ── INTENT DETECTION ──
    if (state === CALL_STATES.INTENT_DETECTION) {
        const intent = await llmService.extractIntent(message).catch(() => 'service_request');
        conversationManager.updateExtractedData(sessionId, { intent });

        if (intent === 'repair_status') {
          reply = 'Kripya apna registered mobile number batayein, hum aapki request status check karenge.';
          conversationManager.updateState(sessionId, CALL_STATES.CUSTOMER_IDENTIFICATION);
        } else if (intent === 'amc_inquiry') {
          reply = 'AMC (Annual Maintenance Contract) ke baare mein jaankari ke liye, kripya apna registered mobile number batayein.';
          conversationManager.updateState(sessionId, CALL_STATES.CUSTOMER_IDENTIFICATION);
        } else {
          // service_request (default) and complaint
          conversationManager.updateState(sessionId, CALL_STATES.CUSTOMER_IDENTIFICATION);
          reply = 'Kripya apna 10 digit mobile number batayein.';
        }
      }

    // ── CUSTOMER IDENTIFICATION — step by step: mobile first, then name ──
    else if (state === CALL_STATES.CUSTOMER_IDENTIFICATION) {
      const d = conversationManager.getExtractedData(sessionId);

      const phoneRaw = await llmService.extractEntity(message, 'phone').catch(() => 'NOT_FOUND');
      const nameRaw  = await llmService.extractEntity(message, 'name').catch(() => 'NOT_FOUND');

      // Deterministic fallback for phone parsing when LLM misses user-provided digits.
      const fallbackFromMessage = validators.cleanPhoneNumber(message);
      const fallbackName = extractLikelyName(message);

      // Always try to update whatever was provided
      if (validators.validateMobileNumber(fallbackFromMessage)) {
        conversationManager.updateExtractedData(sessionId, { mobileNumber: fallbackFromMessage });
      } else if (phoneRaw !== 'NOT_FOUND') {
        const cleaned = validators.cleanPhoneNumber(phoneRaw);
        conversationManager.updateExtractedData(sessionId, { mobileNumber: cleaned });
      }
      if (nameRaw !== 'NOT_FOUND') {
        conversationManager.updateExtractedData(sessionId, { customerName: nameRaw });
      } else if (!d.customerName && fallbackName) {
        conversationManager.updateExtractedData(sessionId, { customerName: fallbackName });
      } else if (!d.customerName && validators.validateMobileNumber(d.mobileNumber)) {
        // Phone already captured → user is answering the name prompt.
        // Last-resort: strip common filler words and treat the rest as the name.
        const directName = message
          .replace(/\b(mera|meri|my|naam|name|hai|hoon|hun|hain|is|ji|please|kripya|aur|bhi|apna|poora)\b/gi, ' ')
          .replace(/[^\p{L}\s]/gu, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (directName.length >= 2) {
          conversationManager.updateExtractedData(sessionId, { customerName: directName });
        }
      }

      const fresh = conversationManager.getExtractedData(sessionId);

      if (!validators.validateMobileNumber(fresh.mobileNumber)) {
        conversationManager.incrementRetry(sessionId);
        const hint = fresh.mobileNumber
          ? `"${fresh.mobileNumber}" 10 digit ka nahi laga. Kripya dobara bolein.`
          : 'Kripya apna 10 digit mobile number batayein.';
        reply = hint;
      } else if (!fresh.customerName) {
        session.metadata.retryCount = 0;
        session.metadata.namePromptCount = (session.metadata.namePromptCount || 0) + 1;
        if (session.metadata.namePromptCount === 1) {
          reply = `Shukriya. Number note ho gaya, ${formatDigitsForSpeech(fresh.mobileNumber)}. Ab kripya apna poora naam batayein.`;
        } else {
          reply = 'Kripya apna poora naam batayein.';
        }
      } else {
        session.metadata.retryCount = 0;
        session.metadata.namePromptCount = 0;
        conversationManager.updateState(sessionId, CALL_STATES.PRODUCT_SELECTION);
        reply = `Dhanyavaad ${fresh.customerName} ji. Kripya batayein aapka product kya hai — Washing Machine, Microwave, Refrigerator, Dishwasher, Oven, Cooktop, ya AC?`;
      }
    }

    // ── PRODUCT SELECTION ──
    else if (state === CALL_STATES.PRODUCT_SELECTION) {
      const productRaw = await llmService.extractEntity(message, 'product').catch(() => 'NOT_FOUND');
      const product = productRaw !== 'NOT_FOUND' ? productRaw.toLowerCase() : extractProductFromText(message);
      if (product === 'NOT_FOUND') {
        conversationManager.incrementRetry(sessionId);
        reply = 'Kshama karein, samajh nahi aaya. Washing Machine, Microwave, Refrigerator, Dishwasher, Oven, Cooktop, ya AC mein se ek batayein.';
      } else {
        session.metadata.retryCount = 0;
        conversationManager.updateExtractedData(sessionId, { productType: product });
        conversationManager.updateState(sessionId, CALL_STATES.ISSUE_CAPTURE);
        reply = `Thik hai, ${product}. Kripya batayein aapke ${product} mein kya problem aa rahi hai?`;
      }
    }

    // ── ISSUE CAPTURE — also awaits address+pincode ──
    else if (state === CALL_STATES.ISSUE_CAPTURE) {
      const d = conversationManager.getExtractedData(sessionId);

      // Sub-step: waiting for pincode only (already have area)
      if (d.awaitingPincode) {
        const pincodeRaw = await llmService.extractEntity(message, 'pincode').catch(() => 'NOT_FOUND');
        let cleaned = pincodeRaw !== 'NOT_FOUND' ? validators.cleanPincode(pincodeRaw) : null;
        // Regex fallback: LLM may fail — pull any 6-digit number directly from the text
        if (!validators.validatePincode(cleaned)) {
          const directMatch = message.replace(/\s/g, '').match(/\b\d{6}\b/) || message.match(/\b\d{6}\b/);
          if (directMatch) cleaned = directMatch[0];
        }
        if (!validators.validatePincode(cleaned)) {
          conversationManager.incrementRetry(sessionId);
          reply = 'Pincode 6 digit ka hona chahiye. Kripya dobara bolein.';
        } else {
          session.metadata.retryCount = 0;
          conversationManager.updateExtractedData(sessionId, { pincode: cleaned, awaitingPincode: false });
          conversationManager.updateState(sessionId, CALL_STATES.CONFIRMATION);
          const upd = conversationManager.getExtractedData(sessionId);
          reply = buildConfirmation(upd);
        }
      }
      // Sub-step: waiting for address (have issue, need address+pincode)
      else if (d.awaitingAddress) {
        let addrResult = { area: 'NOT_FOUND', pincode: 'NOT_FOUND' };
        try {
          const raw = await llmService.extractEntity(message, 'address');
          addrResult = JSON.parse(raw);
        } catch (_) {}

        // Deterministic fallback for any missing address field.
        if (addrResult.area === 'NOT_FOUND' || addrResult.pincode === 'NOT_FOUND') {
          const fallbackAddr = extractAddressFromText(message);
          if (addrResult.area === 'NOT_FOUND' && fallbackAddr.area !== 'NOT_FOUND') {
            addrResult.area = fallbackAddr.area;
          }
          if (addrResult.pincode === 'NOT_FOUND' && fallbackAddr.pincode !== 'NOT_FOUND') {
            addrResult.pincode = fallbackAddr.pincode;
          }
        }

        const updates = {};
        if (addrResult.area !== 'NOT_FOUND') updates.area = addrResult.area;
        if (addrResult.pincode !== 'NOT_FOUND') updates.pincode = validators.cleanPincode(addrResult.pincode);
        conversationManager.updateExtractedData(sessionId, updates);

        const freshAddr = conversationManager.getExtractedData(sessionId);

        if (!freshAddr.area) {
          conversationManager.incrementRetry(sessionId);
          reply = 'Kripya apna area ya locality clearly batayein (jaise Sector 22, Chandigarh).';
        } else if (!validators.validatePincode(freshAddr.pincode)) {
          // Have area, need pincode
          conversationManager.updateExtractedData(sessionId, { awaitingPincode: true, awaitingAddress: false });
          reply = `Area note ho gaya: ${freshAddr.area}. Ab kripya 6 digit pincode batayein.`;
        } else {
          session.metadata.retryCount = 0;
          conversationManager.updateExtractedData(sessionId, { awaitingAddress: false });
          conversationManager.updateState(sessionId, CALL_STATES.CONFIRMATION);
          const conf = conversationManager.getExtractedData(sessionId);
          reply = buildConfirmation(conf);
        }
      }
      // Normal: first entry into issue capture — extract issue
      else {
        const issue = await llmService.extractEntity(message, 'issue').catch(() => message.slice(0, 200));
        conversationManager.updateExtractedData(sessionId, { issue });
        // Also try to extract address from same message (user may have included it with the issue)
        let addrResult = { area: 'NOT_FOUND', pincode: 'NOT_FOUND' };
        try {
          const raw = await llmService.extractEntity(message, 'address');
          addrResult = JSON.parse(raw);
        } catch (_) {}

        // Only trust the regex fallback when a 6-digit pincode is actually present in the
        // text — that is a strong signal the message contains a real address. Without a
        // pincode the remaining text is almost certainly the issue description, not an area.
        if (addrResult.area === 'NOT_FOUND' || addrResult.pincode === 'NOT_FOUND') {
          const fallbackAddr = extractAddressFromText(message);
          if (fallbackAddr.pincode !== 'NOT_FOUND') {
            // Pincode found → message likely contains address info alongside the issue
            if (addrResult.area === 'NOT_FOUND') addrResult.area = fallbackAddr.area;
            if (addrResult.pincode === 'NOT_FOUND') addrResult.pincode = fallbackAddr.pincode;
          }
          // If no pincode found the text is the issue description — do not treat it as area
        }

        const updates = {};
        if (addrResult.area !== 'NOT_FOUND') updates.area = addrResult.area;
        if (addrResult.pincode !== 'NOT_FOUND') updates.pincode = validators.cleanPincode(addrResult.pincode);
        conversationManager.updateExtractedData(sessionId, updates);

        const freshIssue = conversationManager.getExtractedData(sessionId);
        if (!freshIssue.area) {
            console.log('Awaiting address, no area found in issue capture:', { message, addrResult });
          // Need address
          conversationManager.updateExtractedData(sessionId, { awaitingAddress: true });
          reply = 'Shukriya. Service visit ke liye — kripya apna area aur pincode batayein (jaise "Sector 22, Chandigarh, 160022").';
        } else if (!validators.validatePincode(freshIssue.pincode)) {
          // Have area, need pincode
          conversationManager.updateExtractedData(sessionId, { awaitingPincode: true });
          reply = `Area note ho gaya: ${freshIssue.area}. Kripya 6 digit pincode batayein.`;
        } else {
          session.metadata.retryCount = 0;
          conversationManager.updateState(sessionId, CALL_STATES.CONFIRMATION);
          reply = buildConfirmation(freshIssue);
        }
      }
    }

    // ── CONFIRMATION ──
    else if (state === CALL_STATES.CONFIRMATION) {
      const lower = message.toLowerCase();
      const confirmed = ['हाँ', 'haan', 'ha', 'yes', 'sahi', 'correct', 'thik', 'ok', 'bilkul'].some((w) => lower.includes(w));
      if (confirmed) {
        conversationManager.updateState(sessionId, CALL_STATES.CASE_CREATION);
        const d = conversationManager.getExtractedData(sessionId);
        const caseData = caseService.createCase({
          name: d.customerName,
          mobileNumber: d.mobileNumber,
          pincode: d.pincode,
          area: d.area,
          address: d.area ? `${d.area}, ${d.pincode}` : d.pincode,
          productType: d.productType,
          issue: d.issue,
          intent: d.intent,
          purchaseDate: d.purchaseDate,
          language: d.language,
        });
        caseId = caseData.caseId;
        const serviceRequestJSON = caseService.toServiceRequestJSON(caseData);
        reply = `Dhanyavaad! Aapki request register ho gayi hai. Aapka service request ID hai ${caseId}. Hamari team 24 ghante mein aapko contact karegi. IFB ke saath aapka din shubh ho!`;
        conversationManager.addConversationTurn(sessionId, 'bot', reply);
        return res.json({ reply, state: CALL_STATES.CASE_CREATION, caseId, serviceRequestJSON });

      } else {
        // User said no � go back to issue capture to re-collect
        conversationManager.updateState(sessionId, CALL_STATES.ISSUE_CAPTURE);
        conversationManager.updateExtractedData(sessionId, {
          issue: null, area: null, pincode: null, awaitingAddress: false, awaitingPincode: false,
        });
        reply = 'Thik hai, main dobara le leta hoon. Kripya batayein aapke product mein kya problem hai?';
      }
    }

    //  FALLBACK 
    else {
      reply = 'Kripya aapka jawab batayein, main sun raha hoon.';
    }

    // Add bot reply to conversation history
    conversationManager.addConversationTurn(sessionId, 'bot', reply);

    return res.json({
      reply,
      state: session.currentState,
      ...(caseId && { caseId }),
    });

  } catch (error) {
    console.error('Chat message error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`IFB Voice Bot server running on port ${PORT}`);
});
