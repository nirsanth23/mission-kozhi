import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";

const MedicineContext = createContext(null);

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL)
    ? import.meta.env.VITE_API_BASE_URL
    : 'http://localhost:8081';

const MEDICINES_API_URL = `${API_BASE.replace(/\/$/, '')}/medicines`;
const GROUPS_API_URL    = `${API_BASE.replace(/\/$/, '')}/medicine-groups`;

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
          axios.get(MEDICINES_API_URL, getAuthHeaders()),
          axios.get(GROUPS_API_URL,    getAuthHeaders()),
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
    const res = await axios.post(MEDICINES_API_URL, payload, getAuthHeaders());
    setMedicines((prev) => [res.data, ...prev]);
    return res.data;
  }, []);

  // PUT /medicines/:id — update medicine details
  const updateMedicine = useCallback(async (id, payload) => {
    const res = await axios.put(`${MEDICINES_API_URL}/${id}`, payload, getAuthHeaders());
    setMedicines((prev) => prev.map((m) => (m.id === id ? res.data : m)));
    return res.data;
  }, []);

  // DELETE /medicines/:id — delete medicine
  const deleteMedicine = useCallback(async (id) => {
    await axios.delete(`${MEDICINES_API_URL}/${id}`, getAuthHeaders());
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  }, []);

  // POST /medicines/:id/stock — add a new stock batch to existing medicine
  const addStock = useCallback(async (id, payload) => {
    const res = await axios.post(`${MEDICINES_API_URL}/${id}/stock`, payload, getAuthHeaders());
    setMedicines((prev) => prev.map((m) => (m.id === id ? res.data : m)));
    return res.data;
  }, []);

  // DELETE /medicines/:id/stock/:stockId — delete a single stock batch
  const deleteStock = useCallback(async (medicineId, stockId) => {
    const res = await axios.delete(
        `${MEDICINES_API_URL}/${medicineId}/stock/${stockId}`,
        getAuthHeaders()
    );
    setMedicines((prev) => prev.map((m) => (m.id === medicineId ? res.data : m)));
    return res.data;
  }, []);

  // GET /medicines/:id — fetch a single medicine (for detail page)
  const getMedicine = useCallback(async (id) => {
    const res = await axios.get(`${MEDICINES_API_URL}/${id}`, getAuthHeaders());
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