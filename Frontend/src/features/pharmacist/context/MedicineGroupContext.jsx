import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const MedicineGroupContext = createContext(null);

const STORAGE_KEY = "pharmacy_medicine_groups_v1";

const seedGroups = [
  {
    name: "Generic Medicine",
    id: "1001",
    description: "Default group",
  },
];

export function MedicineGroupProvider({ children }) {
  const [groups, setGroups] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : seedGroups;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
  }, [groups]);

  const addGroup = (group) => {
    setGroups((prev) => [group, ...prev]);
  };

  const value = useMemo(
    () => ({
      groups,
      addGroup,
    }),
    [groups]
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