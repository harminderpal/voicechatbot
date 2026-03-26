/**
 * Conversation State Manager
 * Manages the session state and conversation flow
 */

const { v4: uuidv4 } = require('uuid');
const { CALL_STATES } = require('../config/constants');
const { logger } = require('../middleware/logger');

class ConversationManager {
  constructor() {
    // In-memory store (use Redis in production)
    this.sessions = new Map();
  }

  /**
   * Create new session
   */
  createSession(phoneNumber, callerInfo = {}) {
    const sessionId = uuidv4();
    
    const session = {
      sessionId,
      phoneNumber,
      callerInfo,
      currentState: CALL_STATES.GREETING,
      conversationHistory: [],
      extractedData: {
        customerName: null,
        mobileNumber: null,
        pincode: null,
        area: null,          // address locality/neighborhood
        address: null,       // full address string
        productType: null,
        issue: null,
        purchaseDate: null,
        intent: null,
        language: 'hinglish', // detected language: hindi, punjabi, english, hinglish, punjabi_mix
        awaitingDate: false,
        awaitingAddress: false,  // waiting for address after issue
        awaitingPincode: false,  // have area, waiting for pincode
      },
      metadata: {
        startTime: new Date(),
        lastActivity: new Date(),
        retryCount: 0,
        sessionDuration: 0,
      },
    };

    this.sessions.set(sessionId, session);
    logger.info('Session created', { sessionId, phoneNumber });
    
    return session;
  }

  /**
   * Get session
   */
  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }

  /**
   * Update session state
   */
  updateState(sessionId, newState) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');
    
    session.currentState = newState;
    session.metadata.lastActivity = new Date();
    logger.debug('State updated', { sessionId, previousState: session.currentState, newState });
  }

  /**
   * Add conversation turn
   */
  addConversationTurn(sessionId, role, message) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');
    
    session.conversationHistory.push({
      timestamp: new Date(),
      role, // 'user' or 'bot'
      message,
    });
  }

  /**
   * Update extracted data
   */
  updateExtractedData(sessionId, data) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');
    
    session.extractedData = {
      ...session.extractedData,
      ...data,
    };
  }

  /**
   * Get extracted data
   */
  getExtractedData(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');
    
    return session.extractedData;
  }

  /**
   * Increment retry count
   */
  incrementRetry(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');
    
    session.metadata.retryCount += 1;
  }

  /**
   * Get conversation history
   */
  getConversationHistory(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');
    
    return session.conversationHistory;
  }

  /**
   * End session
   */
  endSession(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) throw new Error('Session not found');
    
    session.metadata.sessionDuration = 
      new Date() - session.metadata.startTime;
    
    logger.info('Session ended', { 
      sessionId, 
      duration: session.metadata.sessionDuration,
      stateAtEnd: session.currentState,
    });
    
    return session;
  }

  /**
   * Clear old sessions (cleanup)
   */
  clearOldSessions(maxAge = 3600000) { // 1 hour default
    const now = Date.now();
    
    for (const [sessionId, session] of this.sessions.entries()) {
      const age = now - session.metadata.lastActivity.getTime();
      if (age > maxAge) {
        this.sessions.delete(sessionId);
        logger.info('Old session cleaned up', { sessionId, age });
      }
    }
  }
}

module.exports = new ConversationManager();
