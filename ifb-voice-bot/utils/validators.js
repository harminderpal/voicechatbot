/**
 * Validation Utilities
 */

const { VALIDATION_RULES } = require('../config/constants');
const { logger } = require('../middleware/logger');

// ─────────────────────────────────────────────────────────────
// Hindi / Punjabi / Devanagari word-to-digit maps
// Covers spoken Hindi AND Punjabi numbers:
//   Hindi:  एक दो तीन चार पाँच छह सात आठ नौ शून्य
//   Punjabi: ik do tin char panj chhe sat at nau zero
// ─────────────────────────────────────────────────────────────
const HINDI_DIGIT_MAP = {
  // zero variants — Hindi: शून्य / Punjabi: zero, sifar
  'शून्य': '0', 'zero': '0', 'sifar': '0',
  // one — Hindi: एक / Punjabi: ik
  'एक': '1', 'ek': '1', 'ik': '1',
  // two — Hindi: दो / Punjabi: do
  'दो': '2', 'do': '2',
  // three — Hindi: तीन / Punjabi: tin
  'तीन': '3', 'teen': '3', 'tin': '3',
  // four — Hindi: चार / Punjabi: char
  'चार': '4', 'char': '4',
  // five — Hindi: पाँच / Punjabi: panj
  'पाँच': '5', 'पांच': '5', 'paanch': '5', 'panch': '5', 'panj': '5',
  // six — Hindi: छह / Punjabi: chhe
  'छः': '6', 'छह': '6', 'chhe': '6', 'chhah': '6', 'che': '6',
  // seven — Hindi: सात / Punjabi: sat
  'सात': '7', 'saat': '7', 'sat': '7',
  // eight — Hindi: आठ / Punjabi: at
  'आठ': '8', 'aath': '8', 'at': '8',
  // nine — Hindi: नौ / Punjabi: nau
  'नौ': '9', 'nau': '9', 'nao': '9',
};

// Devanagari numeral ↔ ASCII map (०→0, १→1, …)
const DEVANAGARI_DIGIT_MAP = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

/**
 * Convert Hindi spoken/Devanagari digits to ASCII digits.
 * "नौ आठ सात छह पाँच चार तीन दो एक शून्य" → "9876543210"
 * "९८७६५४३२१०" → "9876543210"
 */
const hindiToDigits = (text) => {
  if (!text) return text;

  // 1. Replace Devanagari numerals
  let result = text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGIT_MAP[ch] || ch);

  // 2. Replace Hindi number words (word-boundary aware, longest match first)
  const sortedWords = Object.keys(HINDI_DIGIT_MAP).sort((a, b) => b.length - a.length);
  for (const word of sortedWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    result = result.replace(regex, HINDI_DIGIT_MAP[word]);
  }

  return result;
};

/**
 * Validate Mobile Number (10 digits)
 */
const validateMobileNumber = (phone) => {
  if (!phone) return false;
  const cleaned = phone.toString().replace(/\D/g, '');
  const isValid = cleaned.length === VALIDATION_RULES.MOBILE_LENGTH && /^\d+$/.test(cleaned);
  
  if (!isValid) {
    logger.warn('Invalid mobile number format', { phone });
  }
  
  return isValid;
};

/**
 * Validate Pincode (6 digits)
 */
const validatePincode = (pincode) => {
  if (!pincode) return false;
  console.log('Validating pincode:', pincode);
  const cleaned = pincode.toString().replace(/\D/g, '');
  const isValid = cleaned.length === VALIDATION_RULES.PINCODE_LENGTH && /^\d+$/.test(cleaned);
  
  if (!isValid) {
    logger.warn('Invalid pincode format', { pincode });
  }
  
  return isValid;
};

/**
 * Extract Numbers from Text
 */
const extractNumbers = (text) => {
  const matches = text.match(/\d+/g);
  return matches ? matches.map(Number) : [];
};

/**
 * Clean Phone Number — handles Hindi word digits, Devanagari numerals, and separators
 */
const cleanPhoneNumber = (phone) => {
  const converted = hindiToDigits(phone.toString());
  return converted.replace(/\D/g, '').slice(-10);
};

/**
 * Clean Pincode — handles Hindi word digits, Devanagari numerals
 */
const cleanPincode = (pincode) => {
  const converted = hindiToDigits(pincode.toString());
  return converted.replace(/\D/g, '').slice(0, 6);
};

/**
 * Validate Email
 */
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Sanitize Input
 */
const sanitizeInput = (input) => {
  if (!input) return '';
  return input
    .trim()
    .replace(/[<>]/g, '')
    .slice(0, 1000); // Limit to 1000 chars
};

module.exports = {
  validateMobileNumber,
  validatePincode,
  extractNumbers,
  cleanPhoneNumber,
  cleanPincode,
  validateEmail,
  sanitizeInput,
  hindiToDigits,
};
