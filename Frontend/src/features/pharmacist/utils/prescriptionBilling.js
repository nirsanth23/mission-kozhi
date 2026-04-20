function normalizeName(value) {
  return String(value || "").trim().toLowerCase();
}

function parseNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value !== "string") return 0;

  const cleaned = value.replace(/,/g, "").replace(/[^0-9.]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function parseQuantity(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value !== "string") return 0;

  const match = value.match(/[0-9]+(?:\.[0-9]+)?/);
  if (!match) return 0;

  const num = parseFloat(match[0]);
  return Number.isFinite(num) ? num : 0;
}

export function formatBillAmount(value) {
  const amount = Number.isFinite(value) ? value : 0;
  return `Rs ${amount.toFixed(2)}`;
}

export function calculatePrescriptionBill(items = [], medicines = []) {
  const medicinePriceMap = new Map(
    medicines.map((medicine) => [normalizeName(medicine.name), parseNumber(medicine.price)])
  );

  const lineItems = (items || []).map((item) => {
    const quantity = parseQuantity(item.qty);
    const unitPrice = medicinePriceMap.get(normalizeName(item.medicine)) || 0;
    const lineTotal = quantity * unitPrice;

    return {
      ...item,
      quantity,
      unitPrice,
      lineTotal,
      missingPrice: unitPrice <= 0,
    };
  });

  const total = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const unpricedCount = lineItems.filter((item) => item.missingPrice).length;

  return { lineItems, total, unpricedCount };
}
