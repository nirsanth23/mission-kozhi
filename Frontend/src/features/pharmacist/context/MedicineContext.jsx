import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const MedicineContext = createContext(null);

const STORAGE_KEY = "pharmacy_medicines_v1";

const seedMedicines = [
  {
    name: "Augmentin 625 Duo Tablet",
    id: "M001",
    group: "Generic Medicine",
    stock: 350,
    price: "Rs 228.00",
    howToUse: "",
    sideEffects: "",
  },
];

export function MedicineProvider({ children }) {
  const [medicines, setMedicines] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : seedMedicines;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(medicines));
  }, [medicines]);

  // ✅ ADD medicine
  
  // const addMedicine = (m) => {
  //   setMedicines((prev) => [m, ...prev]);
  // };

  const addMedicine = (m) => {
  const formattedId = String(m.id).replace(/\D/g, "").padStart(4, "0");

  setMedicines((prev) => [
    { ...m, id: formattedId },
    ...prev,
  ]);
};

  // ✅ UPDATE medicine (MUST be inside component)
  const updateMedicine = (updated) => {
    setMedicines((prev) =>
      prev.map((m) =>
        String(m.id) === String(updated.id)
          ? { ...m, ...updated }
          : m
      )
    );
  };

  // ✅ DELETE medicine
    const deleteMedicine = (id) => {
    setMedicines((prev) =>
        prev.filter((m) => String(m.id) !== String(id))
    );
    };


  // ✅ value must include BOTH functions
  const value = useMemo(
    () => ({
      medicines,
      addMedicine,
      updateMedicine,
      deleteMedicine,
    }),
    [medicines]
  );

  return (
    <MedicineContext.Provider value={value}>
      {children}
    </MedicineContext.Provider>
  );
}

export function useMedicines() {
  const ctx = useContext(MedicineContext);
  if (!ctx)
    throw new Error(
      "useMedicines must be used inside MedicineProvider"
    );
  return ctx;
}
