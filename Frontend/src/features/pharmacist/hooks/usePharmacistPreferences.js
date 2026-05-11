import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getPharmacistProfileSettings,
  updatePharmacistPreferences,
} from "../api/pharmacistSettingsApi";
import {
  PHARMACIST_PREFERENCES_SYNC_EVENT,
  notifyPreferencesChanged,
} from "../utils/notificationUtils";

// Keep sensible defaults so settings still behave predictably before server data arrives.
const DEFAULT_PREFERENCES = {
  notifStockAlerts: true,
  notifPrescriptionQueue: true,
  notifSound: false,
  sessionTimeout: 30,
  twoFactor: false,
};

// Keep the preference shape stable so UI code can rely on consistent values.
function normalizePreferences(data = {}, fallback = DEFAULT_PREFERENCES) {
  return {
    notifStockAlerts: data.notifStockAlerts ?? fallback.notifStockAlerts,
    notifPrescriptionQueue:
      data.notifPrescriptionQueue ?? fallback.notifPrescriptionQueue,
    notifSound: data.notifSound ?? fallback.notifSound,
    sessionTimeout: Number(data.sessionTimeout ?? fallback.sessionTimeout),
    twoFactor: data.twoFactor ?? fallback.twoFactor,
  };
}

export default function usePharmacistPreferences(initialPreferences = {}) {
  // Merge per-screen overrides with global defaults so each page can tune startup values safely.
  const defaults = useMemo(
    () => ({ ...DEFAULT_PREFERENCES, ...initialPreferences }),
    [initialPreferences]
  );

  // Hold the active settings snapshot used by toggles and save handlers.
  const [preferences, setPreferences] = useState(defaults);

  // Pull latest preferences from backend so manual refresh and first load stay aligned.
  const refreshPreferences = useCallback(async () => {
    const data = await getPharmacistProfileSettings();
    if (!data) return null;

    const normalized = normalizePreferences(data, defaults);
    setPreferences(normalized);
    return normalized;
  }, [defaults]);

  // Save merged values to backend so partial updates do not reset other preferences.
  const savePreferences = useCallback(
    async (nextValues = {}) => {
      const payload = normalizePreferences(
        { ...preferences, ...nextValues },
        defaults
      );

      const updated = await updatePharmacistPreferences(payload);
      const normalized = normalizePreferences(updated || payload, defaults);
      setPreferences(normalized);
      // Notify sibling views so open pharmacist tabs refresh without a full reload.
      notifyPreferencesChanged();
      return normalized;
    },
    [defaults, preferences]
  );

  useEffect(() => {
    let mounted = true;

    // Load once on mount so toggles reflect persisted server preferences immediately.
    const load = async () => {
      try {
        const normalized = await refreshPreferences();
        if (!mounted || !normalized) return;
      } catch (error) {
        console.warn("Failed to fetch pharmacist notification preferences", error);
      }
    };

    load();

    // Listen for cross-view sync events so settings stay consistent across screens.
    const syncPreferences = () => {
      refreshPreferences().catch((error) => {
        console.warn("Failed to sync pharmacist notification preferences", error);
      });
    };

    window.addEventListener(PHARMACIST_PREFERENCES_SYNC_EVENT, syncPreferences);
    return () => {
      mounted = false;
      window.removeEventListener(
        PHARMACIST_PREFERENCES_SYNC_EVENT,
        syncPreferences
      );
    };
  }, [refreshPreferences]);

  return {
    preferences,
    setPreferences,
    refreshPreferences,
    savePreferences,
  };
}
