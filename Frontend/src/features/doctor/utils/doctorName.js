export const formatDoctorDisplayName = (name, fallback = 'Unknown Doctor') => {
  const raw = String(name || '').trim();
  if (!raw) {
    return fallback;
  }

  const normalized = raw.replace(/^dr\.?\s+/i, '').trim();
  return `Dr. ${normalized}`;
};
