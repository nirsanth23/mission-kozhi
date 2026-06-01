import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getPharmacistProfileSettings,
  updatePharmacistPreferences,
} from "../api/pharmacistSettingsApi";
import {
  PHARMACIST_PREFERENCES_SYNC_EVENT,
  notifyPreferencesChanged,
} from "../utils/notificationUtils";

const DEFAULT_PREFERENCES = {
  notifStockAlerts: true,
  notifPrescriptionQueue: true,
  notifSound: false,
  sessionTimeout: 30,
  twoFactor: false,
};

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
  const defaults = useMemo(
    () => ({ ...DEFAULT_PREFERENCES, ...initialPreferences }),
    [initialPreferences]
  );

  const [preferences, setPreferences] = useState(defaults);

  const refreshPreferences = useCallback(async () => {
    const data = await getPharmacistProfileSettings();
    if (!data) return null;

    const normalized = normalizePreferences(data, defaults);
    setPreferences(normalized);
    return normalized;
  }, [defaults]);

  const savePreferences = useCallback(
    async (nextValues = {}) => {
      const payload = normalizePreferences(
        { ...preferences, ...nextValues },
        defaults
      );

      const updated = await updatePharmacistPreferences(payload);
      const normalized = normalizePreferences(updated || payload, defaults);
      setPreferences(normalized);
      notifyPreferencesChanged();
      return normalized;
    },
    [defaults, preferences]
  );

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const normalized = await refreshPreferences();
        if (!mounted || !normalized) return;
      } catch (error) {
        console.warn("Failed to fetch pharmacist notification preferences", error);
      }
    };

    load();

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
