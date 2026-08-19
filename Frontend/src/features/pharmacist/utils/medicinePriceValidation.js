// Match billing input constraints early so invalid values never reach payload creation.
const PRICE_INPUT_PATTERN = /^\d*(?:\.\d{0,2})?$/;

export function isValidPriceInput(value) {
  return PRICE_INPUT_PATTERN.test(String(value ?? ""));
}

export function parseValidatedPrice(value) {
  const raw = String(value ?? "").trim();

  if (!raw) {
    return { valid: false, message: "Price is required." };
  }

  if (!isValidPriceInput(raw)) {
    return { valid: false, message: "Price must be a positive number with up to 2 decimals." };
  }

  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { valid: false, message: "Price must be greater than 0." };
  }

  return { valid: true, value: amount.toFixed(2) };
}
