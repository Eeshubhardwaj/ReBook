/**
 * Strict input type validation helpers to prevent non-string JSON payloads
 * (e.g., objects/arrays used in NoSQL operator injection) from crashing .trim()
 * or passing unexpected types into Mongoose queries.
 */

const isString = (value) => typeof value === 'string';

const validateRequiredString = (value, fieldLabel) => {
  if (!isString(value)) {
    return {
      ok: false,
      message: `${fieldLabel} must be a valid text string.`,
    };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      ok: false,
      message: `${fieldLabel} is required and cannot be blank.`,
    };
  }
  return { ok: true, value: trimmed };
};

const validateOptionalString = (value, fieldLabel, defaultValue = '') => {
  if (value === undefined) {
    return { ok: true, value: defaultValue, provided: false };
  }
  if (!isString(value)) {
    return {
      ok: false,
      message: `${fieldLabel} must be a valid text string.`,
    };
  }
  return { ok: true, value: value.trim(), provided: true };
};

const parsePagination = (query = {}, { defaultLimit = 10, maxLimit = 100 } = {}) => {
  const rawPage = query.page;
  const rawLimit = query.limit;

  let page = 1;
  if (rawPage !== undefined) {
    if ((!isString(rawPage) && typeof rawPage !== 'number') || !/^\d+$/.test(String(rawPage).trim())) {
      return { ok: false, message: 'Page must be a positive integer.' };
    }
    page = Number(String(rawPage).trim());
    if (!Number.isSafeInteger(page) || page < 1) {
      return { ok: false, message: 'Page must be at least 1.' };
    }
  }

  let limit = defaultLimit;
  if (rawLimit !== undefined) {
    if ((!isString(rawLimit) && typeof rawLimit !== 'number') || !/^\d+$/.test(String(rawLimit).trim())) {
      return { ok: false, message: `Limit must be an integer between 1 and ${maxLimit}.` };
    }
    limit = Number(String(rawLimit).trim());
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > maxLimit) {
      return { ok: false, message: `Limit must be an integer between 1 and ${maxLimit}.` };
    }
  }

  return {
    ok: true,
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

module.exports = {
  isString,
  validateRequiredString,
  validateOptionalString,
  parsePagination,
};
