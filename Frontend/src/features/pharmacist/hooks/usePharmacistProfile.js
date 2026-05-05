import { useCallback, useEffect, useState } from "react";
import {
  getPharmacistProfileSettings,
  updatePharmacistProfile,
} from "../api/pharmacistSettingsApi";
import {
  PHARMACIST_PROFILE_SYNC_EVENT,
  resolveSessionFullName,
} from "../utils/profileUtils";

export default function usePharmacistProfile() {
  const [profile, setProfile] = useState({
    fullName: resolveSessionFullName(),
    avatar: null,
    emailAddress: "",
    phoneNumber: "",
    licenseNumber: "",
    profilePicture: "",
  });

  // Load profile from backend on mount and on sync events.
  const refreshProfile = useCallback(async () => {
    try {
      const data = await getPharmacistProfileSettings();
      if (!data) return null;

      const normalized = {
        fullName: data.fullName?.trim() || resolveSessionFullName(),
        avatar: data.profilePicture || null,
        emailAddress: data.emailAddress || "",
        phoneNumber: data.phoneNumber || "",
        licenseNumber: data.licenseNumber || "",
        profilePicture: data.profilePicture || "",
      };

      setProfile(normalized);
      return normalized;
    } catch (error) {
      console.warn("Failed to fetch pharmacist profile details", error);
      return null;
    }
  }, []);

  const updateProfile = useCallback(
    async (updates = {}) => {
      try {
        const payload = { ...profile, ...updates };
        await updatePharmacistProfile(payload);
        setProfile(payload);
        window.dispatchEvent(new Event(PHARMACIST_PROFILE_SYNC_EVENT));
        return payload;
      } catch (error) {
        console.warn("Failed to update pharmacist profile", error);
        throw error;
      }
    },
    [profile]
  );

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const loaded = await refreshProfile();
      if (!mounted || !loaded) return;
    };

    load();

    const syncProfile = async () => {
      await refreshProfile();
    };

    window.addEventListener(PHARMACIST_PROFILE_SYNC_EVENT, syncProfile);
    return () => {
      mounted = false;
      window.removeEventListener(PHARMACIST_PROFILE_SYNC_EVENT, syncProfile);
    };
  }, [refreshProfile]);

  return {
    profile,
    setProfile,
    refreshProfile,
    updateProfile,
  };
}
