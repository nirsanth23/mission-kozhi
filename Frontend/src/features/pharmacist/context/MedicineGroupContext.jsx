import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";

const MedicineGroupContext = createContext(null);
// Use Vite environment variable if provided, otherwise fall back to localhost:8080
const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL)
  ? import.meta.env.VITE_API_BASE_URL
  : 'http://localhost:8080';
const GROUPS_API_URL = `${API_BASE.replace(/\/$/, '')}/medicine-groups`;

export function MedicineGroupProvider({ children }) {
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await axios.get(GROUPS_API_URL);
        setGroups(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Failed to fetch medicine groups", error);
        setGroups([]);
      }
    };

    fetchGroups();
  }, []);

  const createGroup = useCallback(async (groupPayload) => {
    const res = await axios.post(GROUPS_API_URL, groupPayload);
    setGroups((prev) => [res.data, ...prev]);
    return res.data;
  }, []);

  const updateGroup = useCallback(async (id, groupPayload) => {
    const res = await axios.put(`${GROUPS_API_URL}/${id}`, groupPayload);
    setGroups((prev) => prev.map((g) => (g.id === id ? res.data : g)));
    return res.data;
  }, []);

  const deleteGroup = useCallback(async (id) => {
    await axios.delete(`${GROUPS_API_URL}/${id}`);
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

