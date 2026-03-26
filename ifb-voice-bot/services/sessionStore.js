/**
 * Session Storage with Redis (Optional)
 * For production use with multiple server instances
 */

const redis = require('redis');
const { logger } = require('../middleware/logger');

class SessionStore {
  constructor() {
    this.client = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD,
    });

    this.client.on('error', (err) => {
      logger.error('Redis connection error', { error: err.message });
    });

    this.client.on('connect', () => {
      logger.info('Redis connected');
    });
  }

  /**
   * Store session in Redis
   */
  async storeSession(sessionId, sessionData) {
    try {
      const ttl = 3600; // 1 hour
      await this.client.setex(
        `session:${sessionId}`,
        ttl,
        JSON.stringify(sessionData)
      );

      logger.debug('Session stored in Redis', { sessionId });
    } catch (error) {
      logger.error('Failed to store session in Redis', {
        sessionId,
        error: error.message,
      });
    }
  }

  /**
   * Retrieve session from Redis
   */
  async getSession(sessionId) {
    try {
      const sessionData = await this.client.get(`session:${sessionId}`);

      if (!sessionData) {
        return null;
      }

      logger.debug('Session retrieved from Redis', { sessionId });

      return JSON.parse(sessionData);
    } catch (error) {
      logger.error('Failed to retrieve session from Redis', {
        sessionId,
        error: error.message,
      });

      return null;
    }
  }

  /**
   * Delete session
   */
  async deleteSession(sessionId) {
    try {
      await this.client.del(`session:${sessionId}`);

      logger.debug('Session deleted from Redis', { sessionId });
    } catch (error) {
      logger.error('Failed to delete session', {
        sessionId,
        error: error.message,
      });
    }
  }

  /**
   * Update session TTL
   */
  async updateSessionTTL(sessionId, ttl = 3600) {
    try {
      await this.client.expire(`session:${sessionId}`, ttl);

      logger.debug('Session TTL updated', { sessionId, ttl });
    } catch (error) {
      logger.error('Failed to update session TTL', {
        sessionId,
        error: error.message,
      });
    }
  }

  /**
   * Clear all sessions
   */
  async clearAllSessions() {
    try {
      const keys = await this.client.keys('session:*');

      if (keys.length > 0) {
        await this.client.del(...keys);
      }

      logger.info('All sessions cleared', { count: keys.length });
    } catch (error) {
      logger.error('Failed to clear sessions', {
        error: error.message,
      });
    }
  }

  /**
   * Get session count
   */
  async getSessionCount() {
    try {
      const keys = await this.client.keys('session:*');
      return keys.length;
    } catch (error) {
      logger.error('Failed to get session count', {
        error: error.message,
      });

      return 0;
    }
  }

  /**
   * Close Redis connection
   */
  async close() {
    try {
      await this.client.quit();
      logger.info('Redis connection closed');
    } catch (error) {
      logger.error('Error closing Redis connection', {
        error: error.message,
      });
    }
  }
}

module.exports = new SessionStore();
