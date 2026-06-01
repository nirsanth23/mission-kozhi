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
  // Start with a safe profile shape so settings screens can render before API data arrives.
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

      // Keep mapped profile values consistent so all pharmacist components read the same structure.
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

  // Save merged profile updates so partial edits do not wipe existing fields.
  const updateProfile = useCallback(
    async (updates = {}) => {
      try {
        const payload = { ...profile, ...updates };
        await updatePharmacistProfile(payload);
        setProfile(payload);
        // Broadcast profile updates so header/avatar widgets refresh across open views.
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

    // Hydrate profile once on load so forms show the latest server state.
    const load = async () => {
      const loaded = await refreshProfile();
      if (!mounted || !loaded) return;
    };

    load();

    // Keep profile state synced when other components signal a profile change.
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
