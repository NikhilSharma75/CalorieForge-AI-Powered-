/**
 * Date helpers.
 *
 * The server pins its timezone to APP_TIMEZONE (see server.js), so Date's local
 * methods (setHours, getDay, ...) always mean "the user's day". These helpers
 * make sure we never fall back to UTC when bucketing by day.
 */
const pad = (n) => String(n).padStart(2, '0');

/** YYYY-MM-DD for the *local* calendar day (not UTC). */
const dateKey = (input) => {
  const d = input instanceof Date ? input : new Date(input);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a client-supplied date. A bare "YYYY-MM-DD" is interpreted as that
 * local calendar day (new Date('2026-12-05') would be UTC midnight, which can
 * land on the previous day). Returns null for invalid input.
 */
const parseLocalDate = (input) => {
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : new Date(input);
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  if (typeof input === 'string') {
    const m = DATE_ONLY.exec(input.trim());
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Date to store on a log entry: date-only strings become local noon. */
const toStoredDate = (input) => {
  if (input === undefined || input === null || input === '') return new Date();
  const d = parseLocalDate(input);
  if (!d) return new Date();
  if (typeof input === 'string' && DATE_ONLY.test(input.trim())) d.setHours(12, 0, 0, 0);
  return d;
};

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const endOfDay = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };

module.exports = { dateKey, parseLocalDate, toStoredDate, startOfDay, endOfDay };
