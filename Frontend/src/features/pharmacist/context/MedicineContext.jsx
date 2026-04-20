import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";

const MedicineContext = createContext(null);

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL)
    ? import.meta.env.VITE_API_BASE_URL
    : 'http://localhost:8081';

const API_BASE_CANDIDATES = [
  API_BASE,
  'http://localhost:8082',
  'http://localhost:8081',
  ''
].filter((value, index, array) => value !== undefined && value !== null && array.indexOf(value) === index);

const MEDICINES_PATH_CANDIDATES = ['/api/medicines', '/medicines'];
const GROUPS_PATH_CANDIDATES = ['/api/medicine-groups', '/medicine-groups'];

const buildUrl = (base, path) => `${(base || '').replace(/\/$/, '')}${path}`;

const isRetryableApiError = (error) => {
  const status = error?.response?.status;

  if (!status) {
    return true;
  }

  return status === 404 || (status >= 500 && status <= 599);
};

const requestPharmacistApi = async (pathCandidates, requestFn) => {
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

  throw lastError || new Error('Unable to connect to pharmacist inventory API');
};

const getAuthHeaders = () => {
    try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        return session?.token ? { headers: { Authorization: `Bearer ${session.token}` } } : {};
    } catch (e) {
        return {};
    }
};

export function MedicineProvider({ children }) {
  const [medicines, setMedicines] = useState([]);
  const [groups, setGroups]       = useState([]);

  // Fetch all medicines and groups on mount
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [medRes, grpRes] = await Promise.all([
          requestPharmacistApi(MEDICINES_PATH_CANDIDATES, (url) => axios.get(url, getAuthHeaders())),
          requestPharmacistApi(GROUPS_PATH_CANDIDATES, (url) => axios.get(url, getAuthHeaders())),
        ]);
        setMedicines(Array.isArray(medRes.data) ? medRes.data : []);
        setGroups(Array.isArray(grpRes.data)    ? grpRes.data : []);
      } catch (error) {
        console.error("Failed to fetch medicines / groups", error);
      }
    };
    fetchAll();
  }, []);

  // POST /medicines — create new medicine with initial stock batch
  const createMedicine = useCallback(async (payload) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES,
      (url) => axios.post(url, payload, getAuthHeaders())
    );
    setMedicines((prev) => [res.data, ...prev]);
    return res.data;
  }, []);

  // PUT /medicines/:id — update medicine details
  const updateMedicine = useCallback(async (id, payload) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}`),
      (url) => axios.put(url, payload, getAuthHeaders())
    );
    setMedicines((prev) => prev.map((m) => (m.id === id ? res.data : m)));
    return res.data;
  }, []);

  // DELETE /medicines/:id — delete medicine
  const deleteMedicine = useCallback(async (id) => {
    await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}`),
      (url) => axios.delete(url, getAuthHeaders())
    );
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  }, []);

  // POST /medicines/:id/stock — add a new stock batch to existing medicine
  const addStock = useCallback(async (id, payload) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}/stock`),
      (url) => axios.post(url, payload, getAuthHeaders())
    );
    setMedicines((prev) => prev.map((m) => (m.id === id ? res.data : m)));
    return res.data;
  }, []);

  // DELETE /medicines/:id/stock/:stockId — delete a single stock batch
  const deleteStock = useCallback(async (medicineId, stockId) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${medicineId}/stock/${stockId}`),
      (url) => axios.delete(url, getAuthHeaders())
    );
    setMedicines((prev) => prev.map((m) => (m.id === medicineId ? res.data : m)));
    return res.data;
  }, []);

  // GET /medicines/:id — fetch a single medicine (for detail page)
  const getMedicine = useCallback(async (id) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}`),
      (url) => axios.get(url, getAuthHeaders())
    );
    return res.data;
  }, []);

  const value = useMemo(
      () => ({ medicines, groups, createMedicine, updateMedicine, deleteMedicine, addStock, deleteStock, getMedicine }),
      [medicines, groups, createMedicine, updateMedicine, deleteMedicine, addStock, deleteStock, getMedicine]
  );

  return (
      <MedicineContext.Provider value={value}>
        {children}
      </MedicineContext.Provider>
  );
}

export function useMedicines() {
  const ctx = useContext(MedicineContext);
  if (!ctx) {
    throw new Error("useMedicines must be used inside MedicineProvider");
  }
  return ctx;
}