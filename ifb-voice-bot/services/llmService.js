/**
 * LLM Service
 * Handles OpenAI GPT interactions
 */

const { OpenAI } = require('openai');
const { logger } = require('../middleware/logger');
const prompts = require('../prompts/systemPrompts');

class LLMService {
  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    
    this.model = process.env.OPENAI_MODEL || 'gpt-4';
  }

  /**
   * Chat completion with context
   */
  async chat(userMessage, conversationHistory = [], systemPrompt = null) {
    try {
      const messages = [
        {
          role: 'system',
          content: systemPrompt || prompts.SYSTEM_PROMPT,
        },
        ...conversationHistory,
        {
          role: 'user',
          content: userMessage,
        },
      ];

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages,
        temperature: 0.7,
        max_tokens: 500,
      });

      const assistantMessage = response.choices[0].message.content;
      
      logger.debug('LLM response generated', { 
        messageLength: userMessage.length,
        responseLength: assistantMessage.length,
      });

      return assistantMessage;
    } catch (error) {
      logger.error('LLM API Error', {
        message: error.message,
        userMessage,
      });
      throw error;
    }
  }

  /**
   * Extract intent from user message
   */
  async extractIntent(userMessage) {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: prompts.INTENT_EXTRACTION_PROMPT,
          },
          {
            role: 'user',
            content: userMessage,
          },
        ],
        temperature: 0.3,
        max_tokens: 50,
      });

      const intent = response.choices[0].message.content.trim().toLowerCase();
      
      logger.debug('Intent extracted', { userMessage, intent });
      
      return intent;
    } catch (error) {
      logger.error('Intent extraction error', { error: error.message });
      throw error;
    }
  }

  /**
   * Extract entity from message
   */
  async extractEntity(userMessage, entityType) {
    try {
      const entityPrompts = {
        phone: prompts.PHONE_EXTRACTION_PROMPT,
        pincode: prompts.PINCODE_EXTRACTION_PROMPT,
        product: prompts.PRODUCT_EXTRACTION_PROMPT,
        issue: prompts.ISSUE_EXTRACTION_PROMPT,
        name: prompts.NAME_EXTRACTION_PROMPT,
        address: prompts.ADDRESS_EXTRACTION_PROMPT,
      };

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: entityPrompts[entityType] || prompts.ENTITY_EXTRACTION_PROMPT,
          },
          {
            role: 'user',
            content: userMessage,
          },
        ],
        temperature: 0.2,
        max_tokens: 100,
      });

      const entity = response.choices[0].message.content.trim();
      
      logger.debug('Entity extracted', { entityType, entity });
      
      return entity;
    } catch (error) {
      logger.error('Entity extraction error', { 
        entityType, 
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Generate response for specific state
   */
  async generateStateResponse(currentState, extractedData = {}, conversationHistory = []) {
    try {
      const statePrompts = {
        greeting: prompts.GREETING_PROMPT,
        intent_detection: prompts.INTENT_DETECTION_PROMPT,
        customer_identification: prompts.CUSTOMER_IDENTIFICATION_PROMPT,
        product_selection: prompts.PRODUCT_SELECTION_PROMPT,
        issue_capture: prompts.ISSUE_CAPTURE_PROMPT,
        confirmation: prompts.CONFIRMATION_PROMPT,
        case_creation: prompts.CASE_CREATION_PROMPT,
      };

      const contextData = JSON.stringify(extractedData, null, 2);

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `${statePrompts[currentState] || prompts.SYSTEM_PROMPT}\n\nExtracted Data:\n${contextData}`,
          },
          ...conversationHistory,
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      const message = response.choices[0].message.content;
      
      logger.debug('State response generated', { 
        state: currentState,
        messageLength: message.length,
      });

      return message;
    } catch (error) {
      logger.error('State response generation error', { 
        state: currentState,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Detect meta-intent (repeat, clarify, frustration, interrupt, escalate, or normal)
   */
  async detectMetaIntent(userMessage) {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: prompts.META_INTENT_DETECTION_PROMPT },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.3,
        max_tokens: 50,
      });
      return response.choices[0].message.content.trim().toLowerCase();
    } catch (error) {
      logger.error('Meta-intent detection error', { error: error.message });
      return 'normal';
    }
  }

  /**
   * Detect user's language (hindi, punjabi, english, hinglish, punjabi_mix)
   */
  async detectLanguage(userMessage) {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: prompts.LANGUAGE_DETECTION_PROMPT },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.1,
        max_tokens: 20,
      });
      return response.choices[0].message.content.trim().toLowerCase();
    } catch (error) {
      logger.error('Language detection error', { error: error.message });
      return 'hinglish';
    }
  }
}

module.exports = new LLMService();
