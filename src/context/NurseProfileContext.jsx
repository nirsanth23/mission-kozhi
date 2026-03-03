import { createContext, useContext, useState } from "react";

const NurseProfileContext = createContext();

const defaultProfile = {
    name: "Ganeshan Vibhushan",
    id: "NRS-1024",
    age: "28",
    phone: "+94 123 456 789",
    email: "vibhushan@hospital.com",
    department: "General Ward",
    address: "Molpe Road, Moratuwa, Colombo",
    description:
        "Registered Nurse with 5+ years of experience in General Ward and ICU care. Specialized in post-operative patient monitoring, medication administration, and emergency response.",
    profileImage: null,
};

export function NurseProfileProvider({ children }) {
    const [profile, setProfile] = useState(defaultProfile);

    const updateProfile = (newData) => {
        setProfile((prev) => ({ ...prev, ...newData }));
    };

    return (
        <NurseProfileContext.Provider value={{ profile, updateProfile }}>
            {children}
        </NurseProfileContext.Provider>
    );
}

export function useNurseProfile() {
    const ctx = useContext(NurseProfileContext);
    if (!ctx) throw new Error("useNurseProfile must be used within NurseProfileProvider");
    return ctx;
}
