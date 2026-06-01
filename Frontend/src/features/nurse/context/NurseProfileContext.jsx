import React, { createContext, useContext, useState, useEffect } from 'react';
import { getNurseProfile } from '../api/nurseProfileApi';

// Provide nurse profile data so nurse UI components can render user-specific details consistently.
const NurseProfileContext = createContext();

// Consumer hook ensures components access the provider safely.
export const useNurseProfile = () => {
  const context = useContext(NurseProfileContext);
  if (!context) {
    throw new Error('useNurseProfile must be used within a NurseProfileProvider');
  }
  return context;
};

export const NurseProfileProvider = ({ children }) => {
  const [profile, setProfile] = useState({
    name: 'Loading...',
    role: 'Nurse',
    imageUrl: null,
    wardNumber: 'N/A'
  });
  const [loading, setLoading] = useState(true);

  // Load profile from backend and fall back to session data so the UI remains useful offline.
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getNurseProfile();
        setProfile({
          id: data.id,
          nurseId: data.nurseId,
          name: data.name,
          role: 'Nurse',
          imageUrl: data.profilePic 
            ? (data.profilePic.startsWith('http') ? data.profilePic : `/uploads/profiles/${data.profilePic}`) 
            : null,
          wardNumber: data.wardNumber || 'N/A',
          email: data.email,
          status: data.status
        });
      } catch (error) {
        console.error('Failed to fetch nurse profile:', error);
        // --- FALLBACK TO SESSION DATA ---
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
        if (session.fullName) {
          setProfile(prev => ({
            ...prev,
            name: session.fullName,
            nurseId: session.username || 'NEW_USER'
          }));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Allow local profile updates so UI can reflect edits before persisting externally.
  const updateProfile = (newProfile) => {
    setProfile(prev => ({ ...prev, ...newProfile }));
  };

  return (
    <NurseProfileContext.Provider value={{ profile, updateProfile, loading }}>
      {children}
    </NurseProfileContext.Provider>
  );
};

