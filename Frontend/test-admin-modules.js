import { validatePhoneNumber } from "./src/features/pharmacist/utils/phoneValidation.js";

const getCategoryCode = (categoryName) => {
  if (!categoryName) return "GEN";
  const cat = categoryName.trim().toLowerCase();
  if (cat.includes("equipment")) return "EQU";
  if (cat.includes("furniture")) return "FUR";
  if (cat.includes("facility")) return "FAC";
  if (cat.includes("it") || cat.includes("hardware")) return "ITH";
  const clean = categoryName.replace(/[^a-zA-Z]/g, "").toUpperCase();
  return clean.slice(0, 3) || "GEN";
};

const generateAssetId = (categoryName, currentAssets = []) => {
  const code = getCategoryCode(categoryName);
  const regex = new RegExp(`^AST-${code}-(\\d+)$`, "i");
  let maxNum = 0;
  (currentAssets || []).forEach((a) => {
    const idStr = a.assetId || a.id || "";
    const match = String(idStr).match(regex);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });
  return `AST-${code}-${maxNum + 1}`;
};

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

console.log("Running Frontend Admin Modules Unit Tests...\n");

// 1. Asset Category Code & ID Generation Tests
console.log("--- 1. Asset Management Module ---");
assert(getCategoryCode("Medical Equipment") === "EQU", "Medical Equipment should map to EQU");
assert(getCategoryCode("Ward Furniture") === "FUR", "Ward Furniture should map to FUR");
assert(getCategoryCode("Hospital Facility") === "FAC", "Hospital Facility should map to FAC");
assert(getCategoryCode("IT Infrastructure") === "ITH", "IT Infrastructure should map to ITH");
assert(getCategoryCode("") === "GEN", "Empty category should default to GEN");

const mockAssets = [
  { id: "AST-FUR-1", assetId: "AST-FUR-1", category: "Furniture" },
  { id: "AST-FUR-5", assetId: "AST-FUR-5", category: "Furniture" },
  { id: "AST-EQU-2", assetId: "AST-EQU-2", category: "Equipment" }
];

assert(generateAssetId("Furniture", mockAssets) === "AST-FUR-6", "Next Furniture asset should be AST-FUR-6");
assert(generateAssetId("Equipment", mockAssets) === "AST-EQU-3", "Next Equipment asset should be AST-EQU-3");
assert(generateAssetId("Facility", mockAssets) === "AST-FAC-1", "First Facility asset should be AST-FAC-1");

function validateAssetValues(purchaseValue, currentValue) {
  const pVal = parseFloat(purchaseValue);
  if (isNaN(pVal) || pVal < 0) {
    return "Purchase value cannot be negative.";
  }
  if (currentValue !== undefined && currentValue !== null && currentValue !== "") {
    const cVal = parseFloat(currentValue);
    if (isNaN(cVal) || cVal < 0) {
      return "Current value cannot be negative.";
    }
  }
  return null;
}

assert(validateAssetValues("-10", "5") === "Purchase value cannot be negative.", "Negative purchase value should return purchase error");
assert(validateAssetValues("10", "-5") === "Current value cannot be negative.", "Negative current value should return current error");
assert(validateAssetValues("10", "5") === null, "Valid positive values should pass");

console.log("✅ Asset Management tests completed.");

// 2. Pending Requests Metrics Calculation Tests
console.log("\n--- 2. Pending Supply Requests Module ---");
function calculatePendingStats(requests) {
  const pendingCount = requests.length;
  const totalValSum = requests.reduce((sum, r) => sum + r.value, 0);
  const urgentOrdersCount = requests.filter((r) => r.priority === "EMERGENCY" || r.priority === "HIGH").length;

  let formattedVal = "Rs 0";
  if (totalValSum >= 1000) {
    formattedVal = `Rs ${(totalValSum / 1000).toFixed(1)}k`;
  } else {
    formattedVal = `Rs ${totalValSum.toFixed(2)}`;
  }

  return {
    pendingCount: pendingCount.toString().padStart(2, "0"),
    totalValue: formattedVal,
    urgentOrders: urgentOrdersCount.toString().padStart(2, "0"),
    avgTime: "1.2h"
  };
}

const mockRequests = [
  { id: 1, value: 450.00, priority: "ROUTINE" },
  { id: 2, value: 1200.00, priority: "HIGH" },
  { id: 3, value: 350.00, priority: "EMERGENCY" }
];

const stats = calculatePendingStats(mockRequests);
assert(stats.pendingCount === "03", "Pending count should be formatted as 03");
assert(stats.totalValue === "Rs 2.0k", "Total value sum (2000) should format to Rs 2.0k");
assert(stats.urgentOrders === "02", "Urgent orders (HIGH + EMERGENCY) count should be 02");

const lowValueStats = calculatePendingStats([{ id: 1, value: 25.50, priority: "ROUTINE" }]);
assert(lowValueStats.totalValue === "Rs 25.50", "Low value sum (25.50) should format to Rs 25.50");
console.log("✅ Pending Supply Requests tests completed.");

// 3. Supplier Management phone validations
console.log("\n--- 3. Supplier Management Module ---");
assert(validatePhoneNumber("+94771234567").valid === true, "Valid Sri Lanka number (+94) with 9 local digits should pass");
assert(validatePhoneNumber("+9477123456").valid === false, "Short Sri Lanka number (+94) with 8 local digits should fail");
assert(validatePhoneNumber("+947712345678").valid === false, "Long Sri Lanka number (+94) with 10 local digits should fail");
assert(validatePhoneNumber("+919876543210").valid === true, "Valid India number (+91) with 10 local digits should pass");
assert(validatePhoneNumber("+91987654321").valid === false, "Short India number (+91) with 9 local digits should fail");
assert(validatePhoneNumber("+14155552671").valid === true, "Valid US number (+1) with 10 local digits should pass");
console.log("✅ Supplier phone format tests completed.");

// 4. Stock Report Analysis Log Movements Mapping
console.log("\n--- 4. Stockreport & Movements Analysis ---");
function mapStockMovementQty(type, quantity) {
  const qtyNum = Math.abs(Number(quantity));
  return type === "OUT" || type === "DISPOSAL" ? -qtyNum : qtyNum;
}

assert(mapStockMovementQty("OUT", 50) === -50, "OUT movement should register as negative quantity");
assert(mapStockMovementQty("DISPOSAL", "25") === -25, "DISPOSAL movement should register as negative quantity");
assert(mapStockMovementQty("IN", 100) === 100, "IN movement should register as positive quantity");
assert(mapStockMovementQty("ADJUST", "10") === 10, "ADJUST movement should register as positive quantity");
console.log("✅ Stock Report Analysis tests completed.");

// 5. Blood Bank donor status and category checks
console.log("\n--- 5. Blood Bank Module ---");
function evaluateDonorStatus(lastDonationDays, healthStatus) {
  if (healthStatus === "Deferred" || healthStatus === "Rejected") return "Ineligible";
  if (lastDonationDays < 90) return "Deferred (Cooldown)";
  return "Eligible";
}

assert(evaluateDonorStatus(120, "Fit") === "Eligible", "Donor fit and > 90 days cooldown should be Eligible");
assert(evaluateDonorStatus(45, "Fit") === "Deferred (Cooldown)", "Donor within 90 days cooldown should be Deferred");
assert(evaluateDonorStatus(150, "Deferred") === "Ineligible", "Deferred health status should override cooldown and be Ineligible");

function validateBloodUnitQuantity(val) {
  const amount = Number(val);
  if (String(val).trim() === "") return "Quantity is required.";
  if (isNaN(amount)) return "Quantity must be a valid number.";
  if (amount <= 0) return "Quantity must be greater than 0.";
  return null;
}

assert(validateBloodUnitQuantity("-5") === "Quantity must be greater than 0.", "Negative blood quantity should show greater than 0 error");
assert(validateBloodUnitQuantity("0") === "Quantity must be greater than 0.", "Zero blood quantity should show greater than 0 error");
assert(validateBloodUnitQuantity("") === "Quantity is required.", "Empty blood quantity should show required error");
assert(validateBloodUnitQuantity("abc") === "Quantity must be a valid number.", "Non-numeric blood quantity should show valid number error");
assert(validateBloodUnitQuantity("5") === null, "Valid blood quantity should return no error");

function validateDonorPhone(val) {
  if (!val.trim()) return "Contact number is required.";
  const digitsOnly = val.replace(/\D/g, "");
  if (digitsOnly.length > 10) return "Contact number should not exceed 10 digits.";
  return null;
}

function validateDonorNationalId(val) {
  if (!val.trim()) return "National ID is required.";
  const isValidNic = /^(\d{12}|\d{9}[Vv])$/.test(val.trim());
  if (!isValidNic) return "National ID must contain 12 numbers or 9 numbers ending with 'V'.";
  return null;
}

assert(validateDonorPhone("0771234567") === null, "Valid 10-digit phone should pass");
assert(validateDonorPhone("07712345678") === "Contact number should not exceed 10 digits.", "11-digit phone should fail");
assert(validateDonorNationalId("199812345678") === null, "Valid 12-digit NIC should pass");
assert(validateDonorNationalId("981234567V") === null, "Valid 9 numbers + V NIC should pass");
assert(validateDonorNationalId("9812345678V") === "National ID must contain 12 numbers or 9 numbers ending with 'V'.", "10 numbers + V NIC should fail");
assert(validateDonorNationalId("981234567") === "National ID must contain 12 numbers or 9 numbers ending with 'V'.", "NIC without V ending and not 12-digits should fail");

// 6. Additional Admin Modules Tests
console.log("\n--- 6. Additional Admin Portal Validation & Calculation Tests ---");

// 6.1 Asset depreciation calculator
function calculateDepreciatedValue(purchaseValue, yearsElapsed, annualRate) {
  const pVal = parseFloat(purchaseValue);
  const years = parseFloat(yearsElapsed);
  const rate = parseFloat(annualRate);
  if (isNaN(pVal) || isNaN(years) || isNaN(rate) || pVal < 0 || years < 0 || rate < 0) {
    return 0;
  }
  const factor = Math.max(0, 1 - (rate * years));
  return Number((pVal * factor).toFixed(2));
}

assert(calculateDepreciatedValue(1000, 2, 0.1) === 800, "Depreciating 1000 by 10% annually for 2 years should yield 800");
assert(calculateDepreciatedValue(1000, 12, 0.1) === 0, "Depreciating 1000 by 10% annually for 12 years should yield 0, not negative");

// 6.2 Next maintenance scheduler validation
function validateMaintenanceSchedule(lastDateStr, nextDateStr) {
  if (!lastDateStr || !nextDateStr) return "Dates are required.";
  const last = new Date(lastDateStr);
  const next = new Date(nextDateStr);
  if (isNaN(last.getTime()) || isNaN(next.getTime())) return "Invalid date format.";
  if (next <= last) return "Next maintenance date must be chronologically after last maintenance date.";
  return null;
}

assert(validateMaintenanceSchedule("2026-08-01", "2026-09-01") === null, "Valid maintenance sequence should pass");
assert(validateMaintenanceSchedule("2026-08-01", "2026-08-01") === "Next maintenance date must be chronologically after last maintenance date.", "Same dates should fail");
assert(validateMaintenanceSchedule("2026-08-01", "2026-07-01") === "Next maintenance date must be chronologically after last maintenance date.", "Past next date should fail");

// 6.3 Ambulance booking validator
function validateAmbulanceBookingDates(startStr, endStr) {
  if (!startStr || !endStr) return "Booking times are required.";
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return "Invalid booking date format.";
  if (end <= start) return "Booking end time must be after start time.";
  return null;
}

assert(validateAmbulanceBookingDates("2026-08-15T08:00:00", "2026-08-15T12:00:00") === null, "Valid booking range should pass");
assert(validateAmbulanceBookingDates("2026-08-15T12:00:00", "2026-08-15T08:00:00") === "Booking end time must be after start time.", "End time before start time should fail");

// 6.4 Driver shift overlap checker
function checkDriverShiftOverlap(shiftA, shiftB) {
  const startA = new Date(shiftA.start).getTime();
  const endA = new Date(shiftA.end).getTime();
  const startB = new Date(shiftB.start).getTime();
  const endB = new Date(shiftB.end).getTime();
  return startA < endB && startB < endA;
}

const shift1 = { start: "2026-08-15T08:00:00", end: "2026-08-15T16:00:00" };
const shift2 = { start: "2026-08-15T14:00:00", end: "2026-08-15T22:00:00" };
const shift3 = { start: "2026-08-15T16:00:00", end: "2026-08-15T23:59:00" };

assert(checkDriverShiftOverlap(shift1, shift2) === true, "Overlapping driver shifts should return true");
assert(checkDriverShiftOverlap(shift1, shift3) === false, "Consecutive non-overlapping driver shifts should return false");

// 6.5 Supplier registration format validations
function validateSupplierRegistrationInput(email, website) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return "Invalid email address format.";
  if (website) {
    const webRegex = /^(https?:\/\/)?(www\.)?[a-zA-Z0-9-]+(\.[a-zA-Z]{2,})+$/;
    if (!webRegex.test(website)) return "Invalid website URL format.";
  }
  return null;
}

assert(validateSupplierRegistrationInput("supplier@test.com", "https://supplier.com") === null, "Valid supplier email and website should pass");
assert(validateSupplierRegistrationInput("invalid-email", "supplier.com") === "Invalid email address format.", "Invalid email format should fail");
assert(validateSupplierRegistrationInput("supplier@test.com", "invalid_web_format") === "Invalid website URL format.", "Invalid website format should fail");

// 6.6 Blood unit expiry calculation
function getBloodUnitExpiryStatus(collectionDateStr, lifespandays) {
  const collectionDate = new Date(collectionDateStr);
  if (isNaN(collectionDate.getTime())) return "Unknown";
  const expiryDate = new Date(collectionDate);
  expiryDate.setDate(expiryDate.getDate() + lifespandays);
  const now = new Date();
  if (now > expiryDate) return "Expired";
  const diffDays = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
  if (diffDays <= 5) return "Expiring Soon";
  return "Safe";
}

const formatOffsetDate = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
};

assert(getBloodUnitExpiryStatus(formatOffsetDate(-45), 35) === "Expired", "Whole blood collected 45 days ago should be Expired");
assert(getBloodUnitExpiryStatus(formatOffsetDate(-2), 5) === "Expiring Soon", "Platelets collected 2 days ago with 5 days lifespan should be Expiring Soon (3 days left)");
assert(getBloodUnitExpiryStatus(formatOffsetDate(0), 42) === "Safe", "Fresh blood should be Safe");

// 6.7 Blood group compatibility mapping
function checkBloodCompatibility(donorGroup, recipientGroup) {
  const matrix = {
    "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    "O+": ["O+", "A+", "B+", "AB+"],
    "A-": ["A-", "A+", "AB-", "AB+"],
    "A+": ["A+", "AB+"],
    "B-": ["B-", "B+", "AB-", "AB+"],
    "B+": ["B+", "AB+"],
    "AB-": ["AB-", "AB+"],
    "AB+": ["AB+"]
  };
  const list = matrix[donorGroup] || [];
  return list.includes(recipientGroup);
}

assert(checkBloodCompatibility("O-", "AB+") === true, "O- is compatible with AB+");
assert(checkBloodCompatibility("A+", "O-") === false, "A+ is incompatible with O-");
assert(checkBloodCompatibility("AB+", "AB+") === true, "AB+ is compatible with AB+");

console.log("✅ Additional Admin Portal validations and compatibility checks completed.");

console.log(`\nTests Completed: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
