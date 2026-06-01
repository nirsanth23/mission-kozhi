export const PHARMACIST_PROFILE_SYNC_EVENT = "hms_pharmacist_profile_sync";

export function getPharmacistSession() {
  // Guard bad browser storage values so profile UI can recover without crashing.
  try {
    const raw =
      localStorage.getItem("hms_session") ||
      sessionStorage.getItem("hms_session");
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.warn("Failed to parse pharmacist session", error);
    return null;
  }
}

export function resolveSessionFullName() {
  const session = getPharmacistSession();
  const fullName = session?.fullName;
  return typeof fullName === "string" && fullName.trim()
    ? fullName.trim()
    : "Pharmacist User";
}
