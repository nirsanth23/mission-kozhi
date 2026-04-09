import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";

const MedicineContext = createContext(null);
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const API_URL = `${API_BASE_URL}/medicines`;

export function MedicineProvider({ children }) {
  const [medicines, setMedicines] = useState([]);
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        const res = await axios.get(API_URL);
        setMedicines(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Failed to fetch medicines", error);
      }
    };
    const fetchGroups = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/medicine-groups`);
        setGroups(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Failed to fetch groups", error);
      }
    };
    fetchMedicines();
    fetchGroups();
  }, []);

  const addMedicine = useCallback(async (m) => {
    const payload = {
      name: m.name,
      group: m.group,
      manufacturer: m.manufacturer,
      dosageForm: m.dosageForm,
      strength: m.strength,
      stock: m.stock,
      price: m.price,
      manufacturingDate: m.manufacturingDate,
      expiryDate: m.expiryDate,
      howToUse: m.howToUse,
      sideEffects: m.sideEffects,
      lastUpdated: m.lastUpdated,
    };
    const res = await axios.post(API_URL, payload);
    setMedicines((prev) => [res.data, ...prev]);
    return res.data;
  }, []);

  const addStock = useCallback(async (medicineId, batch) => {
    const res = await axios.post(`${API_URL}/${medicineId}/stock`, batch);
    setMedicines((prev) =>
        prev.map((m) => (String(m.id) === String(medicineId) ? res.data : m))
    );
    return res.data;
  }, []);

  // Delete a single stock batch — backend returns updated medicine with recalculated totals
  const deleteStock = useCallback(async (medicineId, stockId) => {
    const res = await axios.delete(`${API_URL}/${medicineId}/stock/${stockId}`);
    setMedicines((prev) =>
        prev.map((m) => (String(m.id) === String(medicineId) ? res.data : m))
    );
    return res.data;
  }, []);

  const updateMedicine = useCallback(async (updated) => {
    const id = updated.id;
    const payload = {
      name: updated.name,
      group: updated.group,
      manufacturer: updated.manufacturer,
      dosageForm: updated.dosageForm,
      strength: updated.strength,
      price: updated.price,
      howToUse: updated.howToUse,
      sideEffects: updated.sideEffects,
      lastUpdated: updated.lastUpdated,
    };
    const res = await axios.put(`${API_URL}/${id}`, payload);
    setMedicines((prev) => prev.map((m) => (m.id === id ? res.data : m)));
    return res.data;
  }, []);

  const deleteMedicine = useCallback(async (id) => {
    await axios.delete(`${API_URL}/${id}`);
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const value = useMemo(
      () => ({ medicines, groups, addMedicine, addStock, deleteStock, updateMedicine, deleteMedicine }),
      [medicines, groups, addMedicine, addStock, deleteStock, updateMedicine, deleteMedicine]
  );

  return (
      <MedicineContext.Provider value={value}>
        {children}
      </MedicineContext.Provider>
  );
}

export function useMedicines() {
  const ctx = useContext(MedicineContext);
  if (!ctx) throw new Error("useMedicines must be used inside MedicineProvider");
  return ctx;
}