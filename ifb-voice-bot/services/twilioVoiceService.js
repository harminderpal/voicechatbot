/**
 * Twilio Voice Service
 * Handles voice interactions via Twilio
 */

const twilio = require('twilio');
const { logger } = require('../middleware/logger');

class TwilioVoiceService {
  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID;
    this.authToken = process.env.TWILIO_AUTH_TOKEN;
    this.phoneNumber = process.env.TWILIO_PHONE_NUMBER;
    
    this.client = twilio(this.accountSid, this.authToken);
  }

  /**
   * Generate TwiML response for IVR
   */
  generateGreetingTwiML(sessionId) {
    return `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
      <Say language="hi-IN" voice="alice">
        नमस्ते, आईएफबी एप्लायंसेस कस्टमर केयर में आपका स्वागत है।
        कृपया बताएं, मैं आपकी कैसे मदद कर सकता हूँ?
      </Say>
      <Gather 
        input="speech"
        language="hi-IN"
        speechTimeout="auto"
        timeout="10" 
        action="/voice/process-speech?sessionId=${sessionId}" 
        method="POST"
      />
    </Response>`;
  }

  /**
   * Generate TwiML for capturing speech
   */
  generateSpeechCaptureTwiML(action, timeout = 10) {
    return `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
      <Gather 
        input="speech" 
        timeout="${timeout}" 
        language="hi-IN"
        speechTimeout="auto"
        action="${action}" 
        method="POST"
      >
        <Say language="hi-IN" voice="alice">
          कृपया बोलिए। मैं सुन रहा हूँ।
        </Say>
      </Gather>
    </Response>`;
  }

  /**
   * Generate confirmation TwiML
   */
  generateConfirmationTwiML(message) {
    return `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
      <Say language="hi-IN" voice="alice">
        ${message}
      </Say>
      <Gather 
        numDigits="1" 
        timeout="5" 
        action="/voice/confirm" 
        method="POST"
      >
        <Say language="hi-IN" voice="alice">
          अगर सही है तो 1 दबाएं, सही नहीं है तो 2 दबाएं।
        </Say>
      </Gather>
    </Response>`;
  }

  /**
   * Make outbound call
   */
  async makeCall(toNumber, twimlURL) {
    try {
      const call = await this.client.calls.create({
        from: this.phoneNumber,
        to: toNumber,
        url: twimlURL,
      });

      logger.info('Outbound call initiated', {
        callSid: call.sid,
        toNumber,
      });

      return call;
    } catch (error) {
      logger.error('Call creation failed', {
        toNumber,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Get call details
   */
  async getCallDetails(callSid) {
    try {
      const call = await this.client.calls(callSid).fetch();
      return call;
    } catch (error) {
      logger.error('Failed to fetch call details', { callSid });
      throw error;
    }
  }

  /**
   * Hangup call
   */
  async hangupCall(callSid) {
    try {
      await this.client.calls(callSid).update({ status: 'completed' });
      logger.info('Call terminated', { callSid });
    } catch (error) {
      logger.error('Failed to hangup call', { callSid });
      throw error;
    }
  }

  /**
   * Send SMS
   */
  async sendSMS(toNumber, message) {
    try {
      const sms = await this.client.messages.create({
        from: this.phoneNumber,
        to: toNumber,
        body: message,
      });

      logger.info('SMS sent', {
        messageSid: sms.sid,
        toNumber,
      });

      return sms;
    } catch (error) {
      logger.error('SMS sending failed', { toNumber });
      throw error;
    }
  }
}

module.exports = new TwilioVoiceService();
