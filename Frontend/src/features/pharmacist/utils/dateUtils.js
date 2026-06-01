export const parseDispensedDate = (entry) => {
  // Prefer backend timestamp first so displayed times stay precise after dispensing.
  if (entry?.dispensedAt) {
    const parsed = new Date(entry.dispensedAt);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  if (entry?.date && /^\d{2}\/\d{2}\/\d{4}$/.test(entry.date)) {
    const [day, month, year] = entry.date.split("/").map(Number);
    return new Date(year, month - 1, day);
  }

  return null;
};

export const formatDispensedDateTime = (entry, fallback = "-") => {
  const parsed = parseDispensedDate(entry);
  if (!parsed) {
    return entry?.date || fallback;
  }

  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};
