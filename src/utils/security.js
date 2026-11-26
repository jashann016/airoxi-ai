/**
 * Security & Input Sanitization Utilities for AirOXi AI.
 * Prevents XSS, control-character injection, and oversized prompt payloads.
 */

const MAX_INPUT_LENGTH = 500;

/**
 * Sanitizes user-supplied text before rendering or sending to GenAI APIs.
 * @param {string} rawInput - Raw user input string.
 * @returns {string} Sanitized, trimmed string.
 */
export function sanitizeInput(rawInput) {
  if (typeof rawInput !== 'string') {
    return '';
  }

  return rawInput
    .replace(/[\u0000-\u001F\u007F]/g, '') // Strip control characters
    .replace(/[<>]/g, '') // Prevent HTML/script tag injection
    .trim()
    .slice(0, MAX_INPUT_LENGTH);
}

/**
 * Validates a Gemini API key format without logging or exposing the key.
 * @param {string} key - Candidate API key.
 * @returns {boolean} True if key passes basic format validation.
 */
export function isValidApiKeyFormat(key) {
  if (typeof key !== 'string') return false;
  const trimmed = key.trim();
  return trimmed.length >= 20 && trimmed.startsWith('AIza') && !/\s/.test(trimmed);
}
