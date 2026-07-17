import logger from './logger.js';

/**
 * Validates email format using RFC 5322 simplified regex
 * @param {string} email - Email to validate
 * @returns {boolean} - True if valid, false otherwise
 */
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isValid = emailRegex.test(email);
  
  if (!isValid) {
    logger.warn(`Invalid email format: ${email}`);
  }
  
  return isValid;
};

export { validateEmail };