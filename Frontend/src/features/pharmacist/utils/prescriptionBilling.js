function normalizeName(value) {
  return String(value || "").trim().toLowerCase();
}

function parseNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value !== "string") return 0;

  // Be defensive: strip currency symbols, commas and any non-numeric characters
  // so we can handle values coming from varied sources (API, user input, CSV).
  const cleaned = value.replace(/,/g, "").replace(/[^0-9.]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function parseQuantity(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value !== "string") return 0;

  // Extract the first numeric token from free-text quantities (e.g. "2 tabs", "1.5")
  // so the UI can accept flexible input formats while still computing totals.
  const match = value.match(/[0-9]+(?:\.[0-9]+)?/);
  if (!match) return 0;

  const num = parseFloat(match[0]);
  return Number.isFinite(num) ? num : 0;
}

export function formatBillAmount(value) {
  // Keep currency formatting centralized so all displays use a consistent format.
  const amount = Number.isFinite(value) ? value : 0;
  return `Rs ${amount.toFixed(2)}`;
}

export function calculatePrescriptionBill(items = [], medicines = []) {
  // Build a normalized name -> medicine map once for fast lookup and to avoid
  // repeated normalization while calculating multiple line items.
  const medicineMap = new Map(
    medicines.map((medicine) => [normalizeName(medicine.name), medicine])
  );

  // Compute enriched line items: quantity, resolved unitPrice, lineTotal, stock availability,
  // and flags so the UI can accurately identify shortages.
  const lineItems = (items || []).map((item) => {
    const rawName = item.medicine || item.medicineName || "";
    const quantity = parseQuantity(item.qty || item.quantity);
    const medObj = medicineMap.get(normalizeName(rawName));
    const unitPrice = parseNumber(medObj?.price) || parseNumber(item.unitPrice) || 0;
    const lineTotal = quantity * unitPrice;

    // Available stock from medicine object or API itemDto
    let availableStock = 0;
    if (medObj && typeof medObj.stock === "number") {
      availableStock = medObj.stock;
    } else if (item.availableStock !== undefined && item.availableStock !== null) {
      availableStock = Number(item.availableStock) || 0;
    }

    const isOutOfStock = quantity > availableStock;

    return {
      ...item,
      medicine: rawName,
      medicineName: rawName,
      qty: item.qty || item.quantity || quantity,
      quantity,
      unitPrice,
      lineTotal,
      missingPrice: unitPrice <= 0,
      strength: medObj?.strength || item.strength || "",
      dosageForm: medObj?.dosageForm || item.dosageForm || "Capsule",
      expiryDate: medObj?.expiryDate || item.expiryDate || "",
      availableStock,
      isOutOfStock,
    };
  });

  // Total and a count of unpriced lines let the caller decide whether to
  // block checkout or show a warning to the user.
  const total = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const unpricedCount = lineItems.filter((item) => item.missingPrice).length;
  const outOfStockItems = lineItems.filter((item) => item.isOutOfStock);
  const hasInsufficientStock = outOfStockItems.length > 0;

  return { lineItems, total, unpricedCount, outOfStockItems, hasInsufficientStock };
}
