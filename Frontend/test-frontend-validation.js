import { isValidPriceInput, parseValidatedPrice } from "./src/features/pharmacist/utils/medicinePriceValidation.js";
import { isValidStockInput, parseValidatedStock } from "./src/features/pharmacist/utils/medicineStockValidation.js";
import { validatePhoneNumber } from "./src/features/pharmacist/utils/phoneValidation.js";

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`❌ FAILED: ${message}`);
  }
}

console.log("Running Frontend Pharmacist Portal Validation Unit Tests...");

// 1. Price Validations
assert(isValidPriceInput("10.50") === true, "10.50 should be valid price input format");
assert(isValidPriceInput("10.555") === false, "10.555 should be invalid price input format");
assert(isValidPriceInput("-5") === false, "Negative numbers should be invalid price input format");

const p1 = parseValidatedPrice("10.99");
assert(p1.valid === true && p1.value === "10.99", "Parse 10.99 should succeed");

const p2 = parseValidatedPrice("");
assert(p2.valid === false && p2.message === "Price is required.", "Empty price should fail with 'Price is required.'");

const p3 = parseValidatedPrice("-1");
assert(p3.valid === false, "Negative price should fail validation");

const p4 = parseValidatedPrice("0.00");
assert(p4.valid === false && p4.message === "Price must be greater than 0.", "Zero price should fail validation");

// 2. Stock Validations
assert(isValidStockInput("100") === true, "100 should be valid stock input format");
assert(isValidStockInput("10.5") === false, "Decimals should be invalid stock input format");
assert(isValidStockInput("-1") === false, "Negative stock string should be invalid input format");

const s1 = parseValidatedStock("50", { allowZero: false });
assert(s1.valid === true && s1.value === 50, "Parse 50 stock should succeed");

const s2 = parseValidatedStock("0", { allowZero: true });
assert(s2.valid === true && s2.value === 0, "Parse 0 stock with allowZero=true should succeed");

const s3 = parseValidatedStock("0", { allowZero: false });
assert(s3.valid === false, "Parse 0 stock with allowZero=false should fail");

const s4 = parseValidatedStock("");
assert(s4.valid === false && s4.message === "Stock is required.", "Empty stock should fail");

// 3. Phone Validations
const pVal1 = validatePhoneNumber("");
assert(pVal1.valid === true, "Empty phone should be valid (optional field)");

const pVal2 = validatePhoneNumber("771234567");
assert(pVal2.valid === false && pVal2.message.includes("must start with '+'"), "Phone without '+' should be invalid");

const pVal3 = validatePhoneNumber("+94771234567");
assert(pVal3.valid === true, "Valid Sri Lanka number +94771234567 should be valid");

const pVal4 = validatePhoneNumber("+9477123456");
assert(pVal4.valid === false && pVal4.message.includes("exactly 9 digits"), "Sri Lanka number with 8 digits should be invalid");

const pVal5 = validatePhoneNumber("+947712345678");
assert(pVal5.valid === false && pVal5.message.includes("exactly 9 digits"), "Sri Lanka number with 10 digits should be invalid");

const pVal6 = validatePhoneNumber("+919876543210");
assert(pVal6.valid === true, "Valid India number +919876543210 should be valid");

const pVal7 = validatePhoneNumber("+14155552671");
assert(pVal7.valid === true, "Valid USA number +14155552671 should be valid");

const pVal8 = validatePhoneNumber("+99912345678");
assert(pVal8.valid === true, "Unmapped code (+999) E.164 compliant should be valid");

console.log(`\nTests Completed: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
