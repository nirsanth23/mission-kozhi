import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
// Group provider centralizes medicine group data so forms and selectors use the same source of truth.
import axios from "axios";

const MedicineGroupContext = createContext(null);
// Try to get the API URL from environment variables first, then fall back to common local development ports.
const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL)
  ? import.meta.env.VITE_API_BASE_URL
  : 'http://localhost:8081';
const GROUPS_API_URL = `${API_BASE.replace(/\/$/, '')}/medicine-groups`;

const API_BASE_CANDIDATES = [
  API_BASE,
  'http://localhost:8080',
  'http://localhost:8082',
  'http://localhost:8081',
  ''
].filter((value, index, array) => value !== undefined && value !== null && array.indexOf(value) === index);

const GROUPS_PATH_CANDIDATES = ['/medicine-groups', '/api/medicine-groups'];

const buildUrl = (base, path) => `${(base || '').replace(/\/$/, '')}${path}`;

const getAuthHeaders = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { headers: { Authorization: `Bearer ${session.token}` } } : {};
  } catch (e) {
    return {};
  }
};

const isRetryableApiError = (error) => {
  const status = error?.response?.status;

  if (!status) {
    return true;
  }

  return status === 404;
};

// Robust request helper that cycles through candidate paths to tolerate different dev/prod host setups.
const requestPharmacistGroupApi = async (pathCandidates, requestFn) => {
  let lastError;

  for (const baseUrl of API_BASE_CANDIDATES) {
    for (const path of pathCandidates) {
      const url = buildUrl(baseUrl, path);

      try {
        return await requestFn(url);
      } catch (error) {
        lastError = error;
        if (!isRetryableApiError(error)) {
          throw error;
        }
      }
    }
  }

  throw lastError || new Error('Unable to connect to medicine groups API');
};

export function MedicineGroupProvider({ children }) {
  const [groups, setGroups] = useState([]);

  // Fetch groups once so the provider offers a populated list for UI controls like dropdowns.
  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await requestPharmacistGroupApi(
          GROUPS_PATH_CANDIDATES,
          (url) => axios.get(url, getAuthHeaders())
        );
        setGroups(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Failed to fetch medicine groups", error);
        setGroups([]);
      }
    };

    fetchGroups();
  }, []);

  const createGroup = useCallback(async (groupPayload) => {
    const res = await requestPharmacistGroupApi(
      GROUPS_PATH_CANDIDATES,
      (url) => axios.post(url, groupPayload, getAuthHeaders())
    );
    setGroups((prev) => [res.data, ...prev]);
    return res.data;
  }, []);

  const updateGroup = useCallback(async (id, groupPayload) => {
    const res = await requestPharmacistGroupApi(
      GROUPS_PATH_CANDIDATES.map((path) => `${path}/${id}`),
      (url) => axios.put(url, groupPayload, getAuthHeaders())
    );
    setGroups((prev) => prev.map((g) => (g.id === id ? res.data : g)));
    return res.data;
  }, []);

  const deleteGroup = useCallback(async (id) => {
    await requestPharmacistGroupApi(
      GROUPS_PATH_CANDIDATES.map((path) => `${path}/${id}`),
      (url) => axios.delete(url, getAuthHeaders())
    );
    setGroups((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const value = useMemo(
      () => ({ groups, createGroup, updateGroup, deleteGroup }),
      [groups, createGroup, updateGroup, deleteGroup]
  );

  return (
    <MedicineGroupContext.Provider value={value}>
      {children}
    </MedicineGroupContext.Provider>
  );
}

export function useMedicineGroups() {
  const ctx = useContext(MedicineGroupContext);
  if (!ctx) {
    throw new Error("useMedicineGroups must be used inside MedicineGroupProvider");
  }
  return ctx;
}


