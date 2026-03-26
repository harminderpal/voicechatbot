/**
 * Validator Tests
 */

const validators = require('../utils/validators');

describe('Validators', () => {
  describe('validateMobileNumber', () => {
    it('should validate correct 10-digit phone number', () => {
      expect(validators.validateMobileNumber('9876543210')).toBe(true);
      expect(validators.validateMobileNumber(9876543210)).toBe(true);
    });

    it('should reject numbers with less than 10 digits', () => {
      expect(validators.validateMobileNumber('987654321')).toBe(false);
    });

    it('should reject numbers with more than 10 digits', () => {
      expect(validators.validateMobileNumber('98765432101')).toBe(false);
    });

    it('should reject non-numeric input', () => {
      expect(validators.validateMobileNumber('9876 5432ab')).toBe(false);
      expect(validators.validateMobileNumber('abc')).toBe(false);
    });

    it('should reject null/undefined', () => {
      expect(validators.validateMobileNumber(null)).toBe(false);
      expect(validators.validateMobileNumber(undefined)).toBe(false);
    });
  });

  describe('validatePincode', () => {
    it('should validate correct 6-digit pincode', () => {
      expect(validators.validatePincode('110001')).toBe(true);
      expect(validators.validatePincode(110001)).toBe(true);
    });

    it('should reject numbers with less than 6 digits', () => {
      expect(validators.validatePincode('11000')).toBe(false);
    });

    it('should reject numbers with more than 6 digits', () => {
      expect(validators.validatePincode('1100001')).toBe(false);
    });

    it('should reject non-numeric input', () => {
      expect(validators.validatePincode('11000a')).toBe(false);
    });
  });

  describe('extractNumbers', () => {
    it('should extract all numbers from text', () => {
      const result = validators.extractNumbers('मेरा नंबर 9876543210 है');
      expect(result).toEqual([9876543210]);
    });

    it('should return empty array for no numbers', () => {
      const result = validators.extractNumbers('कोई संख्या नहीं');
      expect(result).toEqual([]);
    });
  });

  describe('cleanPhoneNumber', () => {
    it('should clean phone number with formatting', () => {
      expect(validators.cleanPhoneNumber('98-765-43210')).toBe('9876543210');
      expect(validators.cleanPhoneNumber('+91 9876543210')).toBe('9876543210');
    });

    it('should handle numbers with extra digits', () => {
      expect(validators.cleanPhoneNumber('919876543210')).toBe('9876543210');
    });
  });

  describe('validateEmail', () => {
    it('should validate correct email format', () => {
      expect(validators.validateEmail('test@example.com')).toBe(true);
      expect(validators.validateEmail('user+tag@domain.co.in')).toBe(true);
    });

    it('should reject invalid emails', () => {
      expect(validators.validateEmail('test')).toBe(false);
      expect(validators.validateEmail('test@')).toBe(false);
      expect(validators.validateEmail('@example.com')).toBe(false);
    });
  });

  describe('sanitizeInput', () => {
    it('should remove harmful characters', () => {
      const result = validators.sanitizeInput('<script>alert("xss")</script>');
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
    });

    it('should trim whitespace', () => {
      expect(validators.sanitizeInput('  hello  ')).toBe('hello');
    });

    it('should limit length', () => {
      const longString = 'a'.repeat(2000);
      expect(validators.sanitizeInput(longString).length).toBeLessThanOrEqual(1000);
    });
  });
});
