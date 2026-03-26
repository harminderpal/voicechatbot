/**
 * Constants Configuration
 */

const PRODUCTS = {
  WASHING_MACHINE: 'washing_machine',
  MICROWAVE: 'microwave',
  REFRIGERATOR: 'refrigerator',
  DISHWASHER: 'dishwasher',
  OVEN: 'oven',
  COOKTOP: 'cooktop',
};

const PRODUCT_NAMES_HI = {
  washing_machine: 'वॉशिंग मशीन',
  microwave: 'माइक्रोवेव',
  refrigerator: 'रेफ्रिजरेटर',
  dishwasher: 'डिशवॉशर',
  oven: 'ओवन',
  cooktop: 'कुकटॉप',
};

const INTENTS = {
  SERVICE_REQUEST: 'service_request',
  INSTALLATION_REQUEST: 'installation_request',
  GENERAL_INQUIRY: 'general_inquiry',
  WARRANTY_INQUIRY: 'warranty_inquiry',
  BILLING_INQUIRY: 'billing_inquiry',
};

const CALL_STATES = {
  GREETING: 'greeting',
  INTENT_DETECTION: 'intent_detection',
  CUSTOMER_IDENTIFICATION: 'customer_identification',
  PRODUCT_SELECTION: 'product_selection',
  ISSUE_CAPTURE: 'issue_capture',
  CONFIRMATION: 'confirmation',
  CASE_CREATION: 'case_creation',
  CLOSING: 'closing',
};

const VALIDATION_RULES = {
  MOBILE_LENGTH: 10,
  PINCODE_LENGTH: 6,
};

const IVR_TIMEOUTS = {
  SPEECH_TIMEOUT: 5000, // 5 seconds
  DIGIT_TIMEOUT: 10000, // 10 seconds
  MAX_RETRIES: 3,
};

const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
};

module.exports = {
  PRODUCTS,
  PRODUCT_NAMES_HI,
  INTENTS,
  CALL_STATES,
  VALIDATION_RULES,
  IVR_TIMEOUTS,
  HTTP_STATUS,
};
