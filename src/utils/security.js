/**
 * Security, Input Sanitization & Session Key Utilities for AirOXi AI.
 * Prevents XSS, control-character injection, and oversized prompt payloads.
 */

const MAX_INPUT_LENGTH = 500;
const SESSION_KEY_NAME = 'airoxi_gemini_key';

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

/**
 * Reads a validated session-scoped Gemini API key from sessionStorage.
 * @returns {string}
 */
export function readSessionApiKey() {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return '';
  }
  const stored = window.sessionStorage.getItem(SESSION_KEY_NAME) || '';
  return isValidApiKeyFormat(stored) ? stored.trim() : '';
}

/**
 * Persists a validated API key into sessionStorage (never persisted to disk).
 * @param {string} key
 */
export function writeSessionApiKey(key) {
  if (
    typeof window !== 'undefined' &&
    window.sessionStorage &&
    isValidApiKeyFormat(key)
  ) {
    window.sessionStorage.setItem(SESSION_KEY_NAME, key.trim());
  }
}

/**
 * Removes the session-scoped Gemini API key from sessionStorage.
 */
export function clearSessionApiKey() {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    window.sessionStorage.removeItem(SESSION_KEY_NAME);
  }
}
