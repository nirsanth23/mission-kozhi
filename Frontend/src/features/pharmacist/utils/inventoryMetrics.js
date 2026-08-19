export const SHORTAGE_THRESHOLD = 100;

export function getInventoryMetrics(medicines = [], groups = []) {
  // Keep inventory card calculations together so every page reads the same stock health.
  const medicinesAvailable = medicines.length;
  const groupsCount = groups.length;
  const lowStockCount = medicines.filter((m) => (m.activeStock ?? 0) < SHORTAGE_THRESHOLD).length;
  const expiredStockCount = medicines.filter((m) => (m.expiredStock ?? 0) > 0).length;
  const isInventoryBad = lowStockCount > 0 || expiredStockCount > 0;

  return {
    medicinesAvailable,
    groupsCount,
    lowStockCount,
    expiredStockCount,
    isInventoryBad,
  };
}
