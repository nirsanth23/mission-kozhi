import React, { createContext, useContext, useState } from 'react';

const NurseProfileContext = createContext();

export const useNurseProfile = () => {
  const context = useContext(NurseProfileContext);
  if (!context) {
    throw new Error('useNurseProfile must be used within a NurseProfileProvider');
  }
  return context;
};

export const NurseProfileProvider = ({ children }) => {
  const [profile, setProfile] = useState({
    name: 'Harikeshan',
    role: 'Nurse',
    imageUrl: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop'
  });

  const updateProfile = (newProfile) => {
    setProfile(prev => ({ ...prev, ...newProfile }));
  };

  return (
    <NurseProfileContext.Provider value={{ profile, updateProfile }}>
      {children}
    </NurseProfileContext.Provider>
  );
};
