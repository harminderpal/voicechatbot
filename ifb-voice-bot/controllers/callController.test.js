/**
 * Test Suite for Call Controller
 */

const request = require('supertest');
const app = require('../server');
const conversationManager = require('../services/conversationManager');

describe('Call Controller', () => {
  // Cleanup before each test
  beforeEach(() => {
    conversationManager.sessions.clear();
  });

  // ============ Incoming Call Tests ============
  describe('POST /voice/webhook', () => {
    it('should handle incoming call and create session', async () => {
      const response = await request(app)
        .post('/voice/webhook')
        .send({
          From: '+919876543210',
          To: '+1234567890',
          CallSid: 'CA12345678',
        });

      expect(response.status).toBe(200);
      expect(response.type).toBe('text/xml');
      expect(response.text).toContain('नमस्ते');
    });

    it('should return error TwiML on failure', async () => {
      // Mock error scenario
      const response = await request(app)
        .post('/voice/webhook')
        .send({
          From: null, // Invalid
        });

      // Should still return valid TwiML error response
      expect(response.status).toBe(200);
    });
  });

  // ============ Speech Processing Tests ============
  describe('POST /voice/process-speech', () => {
    it('should process speech input', async () => {
      // Create a session first
      const session = conversationManager.createSession('+919876543210');

      const response = await request(app)
        .post('/voice/process-speech')
        .send({
          SpeechResult: 'मेरी वॉशिंग मशीन खराब है',
          CallSid: 'CA12345678',
          sessionId: session.sessionId,
        });

      expect(response.status).toBe(200);
      expect(response.type).toBe('text/xml');
    });

    it('should handle empty speech input', async () => {
      const session = conversationManager.createSession('+919876543210');

      const response = await request(app)
        .post('/voice/process-speech')
        .send({
          SpeechResult: '',
          sessionId: session.sessionId,
        });

      expect(response.status).toBe(200);
    });
  });

  // ============ Conversation History Tests ============
  describe('GET /conversations/:sessionId', () => {
    it('should return conversation history', async () => {
      const session = conversationManager.createSession('+919876543210');

      // Add some conversation
      conversationManager.addConversationTurn(
        session.sessionId,
        'user',
        'नमस्ते'
      );
      conversationManager.addConversationTurn(
        session.sessionId,
        'bot',
        'स्वागत है'
      );

      const response = await request(app).get(
        `/conversations/${session.sessionId}`
      );

      expect(response.status).toBe(200);
      expect(response.body.conversationHistory).toHaveLength(2);
      expect(response.body.conversationHistory[0].role).toBe('user');
      expect(response.body.conversationHistory[1].role).toBe('bot');
    });

    it('should return not found for invalid session', async () => {
      const response = await request(app).get('/conversations/invalid-id');

      expect(response.status).toBe(404);
    });
  });

  // ============ Case Status Tests ============
  describe('GET /cases/:caseId', () => {
    it('should return case details', async () => {
      const caseManagementService = require('../services/caseManagementService');

      const caseData = caseManagementService.createCase({
        name: 'राजेश शर्मा',
        mobileNumber: '9876543210',
        pincode: '110001',
        productType: 'washing_machine',
        issue: 'पानी नहीं भर रहा',
      });

      const response = await request(app).get(`/cases/${caseData.caseId}`);

      expect(response.status).toBe(200);
      expect(response.body.caseData.caseId).toBe(caseData.caseId);
      expect(response.body.caseData.customerData.name).toBe('राजेश शर्मा');
    });

    it('should return 404 for non-existent case', async () => {
      const response = await request(app).get('/cases/NONEXISTENT');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Case not found');
    });
  });

  // ============ Health Check Tests ============
  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ok');
      expect(response.body.timestamp).toBeDefined();
    });
  });

  // ============ 404 Tests ============
  describe('Non-existent routes', () => {
    it('should return 404 for unknown route', async () => {
      const response = await request(app).get('/unknown-route');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Route not found');
    });
  });
});
