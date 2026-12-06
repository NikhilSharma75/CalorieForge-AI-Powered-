/**
 * Request-body hygiene.
 *  - drops keys that start with "$" or contain "." (NoSQL operator injection)
 *  - strips control characters from strings
 *  - optionally caps string length (use on routes whose text goes into AI prompts)
 */
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const clean = (value, maxLen, depth = 0) => {
  if (depth > 12) return undefined;
  if (typeof value === 'string') {
    const s = value.replace(CONTROL_CHARS, '');
    return maxLen ? s.slice(0, maxLen) : s;
  }
  if (Array.isArray(value)) return value.map((v) => clean(v, maxLen, depth + 1));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.') || k === '__proto__') continue;
      out[k] = clean(v, maxLen, depth + 1);
    }
    return out;
  }
  return value;
};

const sanitizeBody = (maxLen) => (req, res, next) => {
  if (req.body && typeof req.body === 'object') req.body = clean(req.body, maxLen);
  next();
};

module.exports = { sanitizeBody, clean };
