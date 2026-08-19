// Restrict stock input to whole numbers so inventory quantities stay dependable.
const STOCK_INPUT_PATTERN = /^\d*$/;

export function isValidStockInput(value) {
  return STOCK_INPUT_PATTERN.test(String(value ?? ""));
}

export function parseValidatedStock(value, { fieldLabel = "Stock", allowZero = false } = {}) {
  const raw = String(value ?? "").trim();

  if (!raw) {
    return { valid: false, message: `${fieldLabel} is required.` };
  }

  if (!isValidStockInput(raw)) {
    return { valid: false, message: `${fieldLabel} must be a whole number.` };
  }

  const amount = Number(raw);
  if (!Number.isInteger(amount)) {
    return { valid: false, message: `${fieldLabel} must be a whole number.` };
  }

  if (allowZero ? amount < 0 : amount <= 0) {
    return {
      valid: false,
      message: allowZero
        ? `${fieldLabel} cannot be negative.`
        : `${fieldLabel} must be greater than 0.`,
    };
  }

  return { valid: true, value: amount };
}
