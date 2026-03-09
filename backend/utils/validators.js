function isNonEmptyString(value, min, max) {
  if (typeof value !== 'string') {
    return false;
  }

  var trimmed = value.trim();
  if (!trimmed) {
    return false;
  }

  if (typeof min === 'number' && trimmed.length < min) {
    return false;
  }

  if (typeof max === 'number' && trimmed.length > max) {
    return false;
  }

  return true;
}

function isEmail(value) {
  if (typeof value !== 'string') {
    return false;
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isStrongPassword(value) {
  return typeof value === 'string' && value.length >= 6;
}

function toPositiveInteger(value) {
  var numberValue = Number(value);
  if (!Number.isInteger(numberValue) || numberValue <= 0) {
    return null;
  }

  return numberValue;
}

function toNonNegativeNumber(value) {
  var numberValue = Number(value);
  if (!Number.isFinite(numberValue) || numberValue < 0) {
    return null;
  }

  return numberValue;
}

function normalizeSku(value) {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim().toUpperCase();
}

function isValidSku(value) {
  var sku = normalizeSku(value);
  return /^[A-Z0-9][A-Z0-9-_]{1,19}$/.test(sku);
}

function collectValidationErrors(validationChecks) {
  var errors = [];

  validationChecks.forEach(function (validation) {
    if (!validation.valid) {
      errors.push(validation.message);
    }
  });

  return errors;
}

module.exports = {
  isNonEmptyString: isNonEmptyString,
  isEmail: isEmail,
  isStrongPassword: isStrongPassword,
  toPositiveInteger: toPositiveInteger,
  toNonNegativeNumber: toNonNegativeNumber,
  normalizeSku: normalizeSku,
  isValidSku: isValidSku,
  collectValidationErrors: collectValidationErrors
};
