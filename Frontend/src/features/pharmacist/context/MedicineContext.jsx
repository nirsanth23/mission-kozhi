import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";

// Centralized inventory context so medicine data and stock operations are shared reliably across pharmacist UI.
const MedicineContext = createContext(null);

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL)
    ? import.meta.env.VITE_API_BASE_URL
    : '';

const API_BASE_CANDIDATES = [''];

const MEDICINES_PATH_CANDIDATES = ['/api/medicines'];
const GROUPS_PATH_CANDIDATES = ['/api/medicine-groups'];

const buildUrl = (base, path) => path;

const isRetryableApiError = (error) => {
  const status = error?.response?.status;

  if (!status) {
    return true;
  }

  return status === 404;
};

// Attempt multiple URL candidates to make API calls resilient across local and remote setups.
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

// Attach session token when available so API calls act as the logged-in pharmacist.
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
  const [suppliers, setSuppliers] = useState([]);
  const [supplierRequests, setSupplierRequests] = useState([]);

  // Fetch medicines, groups, and suppliers once so the provider offers a ready inventory snapshot to consumers.
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [medRes, grpRes, supRes, supReqRes] = await Promise.all([
          requestPharmacistApi(MEDICINES_PATH_CANDIDATES, (url) => axios.get(url, getAuthHeaders())),
          requestPharmacistApi(GROUPS_PATH_CANDIDATES, (url) => axios.get(url, getAuthHeaders())),
          requestPharmacistApi(['/api/suppliers'], (url) => axios.get(url, getAuthHeaders())).catch(() => ({ data: [] })),
          requestPharmacistApi(['/api/supplier-requests'], (url) => axios.get(url, getAuthHeaders())).catch(() => ({ data: [] })),
        ]);
        setMedicines(Array.isArray(medRes.data) ? medRes.data : []);
        setGroups(Array.isArray(grpRes.data)    ? grpRes.data : []);
        setSuppliers(Array.isArray(supRes.data) ? supRes.data : []);
        setSupplierRequests(Array.isArray(supReqRes.data) ? supReqRes.data : []);
      } catch (error) {
        console.error("Failed to fetch medicines / groups / suppliers / requests", error);
      }
    };
    fetchAll();
  }, []);


  const createMedicine = useCallback(async (payload) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES,
      (url) => axios.post(url, payload, getAuthHeaders())
    );
    const savedMedicine = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${res.data.id}`),
      (url) => axios.get(url, getAuthHeaders())
    );
    setMedicines((prev) => [savedMedicine.data, ...prev.filter((medicine) => medicine.id !== savedMedicine.data.id)]);
    return savedMedicine.data;
  }, []);

  const fetchMedicines = useCallback(async () => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES,
      (url) => axios.get(url, getAuthHeaders())
    );
    const nextMedicines = Array.isArray(res.data) ? res.data : [];
    setMedicines(nextMedicines);
    return nextMedicines;
  }, []);

  const fetchGroups = useCallback(async () => {
    const res = await requestPharmacistApi(
      GROUPS_PATH_CANDIDATES,
      (url) => axios.get(url, getAuthHeaders())
    );
    const nextGroups = Array.isArray(res.data) ? res.data : [];
    setGroups(nextGroups);
    return nextGroups;
  }, []);

  const createSupplier = useCallback(async (payload) => {
    const res = await requestPharmacistApi(
      ['/api/suppliers'],
      (url) => axios.post(url, payload, getAuthHeaders())
    );
    setSuppliers((prev) => [res.data, ...prev]);
    return res.data;
  }, []);

  const fetchSuppliers = useCallback(async () => {
    const res = await requestPharmacistApi(
      ['/api/suppliers'],
      (url) => axios.get(url, getAuthHeaders())
    );
    const nextSuppliers = Array.isArray(res.data) ? res.data : [];
    setSuppliers(nextSuppliers);
    return nextSuppliers;
  }, []);

  const fetchActiveSuppliers = useCallback(async () => {
    const res = await requestPharmacistApi(
      ['/api/suppliers/active'],
      (url) => axios.get(url, getAuthHeaders())
    );
    return Array.isArray(res.data) ? res.data : [];
  }, []);

  const updateSupplier = useCallback(async (id, payload) => {
    const res = await requestPharmacistApi(
      ['/api/suppliers'].map((path) => `${path}/${id}`),
      (url) => axios.put(url, payload, getAuthHeaders())
    );
    setSuppliers((prev) => prev.map((s) => (s.id === id ? res.data : s)));
    return res.data;
  }, []);

  const deleteSupplier = useCallback(async (id) => {
    await requestPharmacistApi(
      ['/api/suppliers'].map((path) => `${path}/${id}`),
      (url) => axios.delete(url, getAuthHeaders())
    );
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const fetchSupplierRequests = useCallback(async () => {
    const res = await requestPharmacistApi(
      ['/api/supplier-requests'],
      (url) => axios.get(url, getAuthHeaders())
    );
    const nextRequests = Array.isArray(res.data) ? res.data : [];
    setSupplierRequests(nextRequests);
    return nextRequests;
  }, []);

  const createSupplierRequest = useCallback(async (payload) => {
    const res = await requestPharmacistApi(
      ['/api/supplier-requests'],
      (url) => axios.post(url, payload, getAuthHeaders())
    );
    setSupplierRequests((prev) => [res.data, ...prev]);
    return res.data;
  }, []);

  const approveSupplierRequest = useCallback(async (id) => {
    const res = await requestPharmacistApi(
      [`/api/supplier-requests/${id}/approve`],
      (url) => axios.post(url, {}, getAuthHeaders())
    );
    setSupplierRequests((prev) => prev.filter((r) => r.id !== id));
    setSuppliers((prev) => [res.data, ...prev]);
    return res.data;
  }, []);

  const rejectSupplierRequest = useCallback(async (id) => {
    await requestPharmacistApi(
      [`/api/supplier-requests/${id}/reject`],
      (url) => axios.post(url, {}, getAuthHeaders())
    );
    setSupplierRequests((prev) => prev.filter((r) => r.id !== id));
  }, []);

  // prev - current medicine list
  const updateMedicine = useCallback(async (id, payload) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}`),
      (url) => axios.put(url, payload, getAuthHeaders())
    );
    setMedicines((prev) => prev.map((m) => (m.id === id ? res.data : m)));
    return res.data;
  }, []);


  const deleteMedicine = useCallback(async (id, reason) => {
    await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}`),
      (url) => axios.delete(url, {
        ...getAuthHeaders(),
        params: reason ? { reason } : {}
      })
    );
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  }, []);


  const addStock = useCallback(async (id, payload) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}/stock`),
      (url) => axios.post(url, payload, getAuthHeaders())
    );
    setMedicines((prev) => prev.map((m) => (m.id === id ? res.data : m)));
    return res.data;
  }, []);


  const updateStock = useCallback(async (medicineId, stockId, payload) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${medicineId}/stock/${stockId}`),
      (url) => axios.put(url, payload, getAuthHeaders())
    );
    setMedicines((prev) => prev.map((m) => (m.id === medicineId ? res.data : m)));
    return res.data;
  }, []);


  const deleteStock = useCallback(async (medicineId, stockId, reason) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${medicineId}/stock/${stockId}`),
      (url) => axios.delete(url, {
        ...getAuthHeaders(),
        params: reason ? { reason } : {}
      })
    );
    setMedicines((prev) => prev.map((m) => (m.id === medicineId ? res.data : m)));
    return res.data;
  }, []);


  const getMedicine = useCallback(async (id) => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}`),
      (url) => axios.get(url, getAuthHeaders())
    );
    return res.data;
  }, []);

  const getMedicineUsage = useCallback(async (id, timeframe = "DAILY") => {
    const res = await requestPharmacistApi(
      MEDICINES_PATH_CANDIDATES.map((path) => `${path}/${id}/usage`),
      (url) => axios.get(url, { ...getAuthHeaders(), params: { timeframe } })
    );
    return res.data;
  }, []);

  const value = useMemo(
      () => ({ 
        medicines, 
        groups, 
        suppliers, 
        supplierRequests,
        createMedicine, 
        fetchMedicines,
        fetchGroups,
        updateMedicine, 
        deleteMedicine, 
        addStock, 
        updateStock,
        deleteStock, 
        getMedicine,
        getMedicineUsage,
        createSupplier,
        fetchSuppliers,
        fetchActiveSuppliers,
        updateSupplier,
        deleteSupplier,
        fetchSupplierRequests,
        createSupplierRequest,
        approveSupplierRequest,
        rejectSupplierRequest
      }),
      [
        medicines, 
        groups, 
        suppliers, 
        supplierRequests,
        createMedicine, 
        fetchMedicines,
        fetchGroups,
        updateMedicine, 
        deleteMedicine, 
        addStock, 
        updateStock,
        deleteStock, 
        getMedicine,
        getMedicineUsage,
        createSupplier,
        fetchSuppliers,
        fetchActiveSuppliers,
        updateSupplier,
        deleteSupplier,
        fetchSupplierRequests,
        createSupplierRequest,
        approveSupplierRequest,
        rejectSupplierRequest
      ]
  );

  return (
      <MedicineContext.Provider value={value}>
        {children}
      </MedicineContext.Provider>
  );
}

// Hook consumer check to ensure components only use the context inside a provider.
export function useMedicines() {
  const ctx = useContext(MedicineContext);
  if (!ctx) {
    throw new Error("useMedicines must be used inside MedicineProvider");
  }
  return ctx;
}
