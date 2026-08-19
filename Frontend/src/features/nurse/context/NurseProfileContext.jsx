import React, { createContext, useContext, useState, useEffect } from 'react';
import { getNurseProfile } from '../api/nurseProfileApi';

// Provide nurse profile data so nurse UI components can render user-specific details consistently.
const NurseProfileContext = createContext();

const defaultProfileContext = {
  profile: {
    name: 'Nurse',
    role: 'Nurse',
    imageUrl: null,
    wardNumber: 'N/A'
  },
  loading: false,
  nurseContext: null,
  assignmentType: 'GENERAL_NURSE',
  permissions: [],
  features: [],
  contextLoading: false,
  contextError: null,
  hasReliableContext: false,
  updateProfile: () => {},
};

// Consumer hook ensures components access the provider safely.
export const useNurseProfile = () => {
  const context = useContext(NurseProfileContext);
  return context || defaultProfileContext;
};

export const NurseProfileProvider = ({ children }) => {
  const [profile, setProfile] = useState({
    name: 'Loading...',
    role: 'Nurse',
    imageUrl: null,
    wardNumber: 'N/A'
  });
  const [loading, setLoading] = useState(true);
  
  // Phase 3 Context State
  const [nurseContext, setNurseContext] = useState(null);
  const [assignmentType, setAssignmentType] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [features, setFeatures] = useState([]);
  const [contextLoading, setContextLoading] = useState(true);
  const [contextError, setContextError] = useState(null);
  const [hasReliableContext, setHasReliableContext] = useState(false);
  const lastFetchTimeRef = React.useRef(0);

  // Load profile from backend and fall back to session data so the UI remains useful offline.
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getNurseProfile();
        setProfile({
          id: data.id,
          nurseId: data.nurseId,
          name: data.name,
          role: data.nurseCategory || data.nurseType || 'Nurse',
          imageUrl: data.profilePic 
            ? (data.profilePic.startsWith('http') || data.profilePic.startsWith('/') || data.profilePic.startsWith('data:')
                ? data.profilePic 
                : `/uploads/profiles/${data.profilePic}`) 
            : null,
          wardNumber: data.wardNumber || 'N/A',
          email: data.email,
          status: data.status,
          nic: data.nic || '',
          phone: data.phone || '',
          dob: data.dob || '',
          nurseType: data.nurseType || '',
          nurseCategory: data.nurseCategory || '',
          departmentName: data.departmentName || ''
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

    const fetchContext = async () => {
      try {
        const { getNurseContext } = await import('../../../services/nurseService');
        const res = await getNurseContext();
        if (res.data) {
          setNurseContext(res.data);
          setAssignmentType(res.data.assignmentType || 'GENERAL_NURSE');
          setPermissions(res.data.permissions || []);
          setFeatures(res.data.features || []);
          setHasReliableContext(true);
          lastFetchTimeRef.current = Date.now();
        }
      } catch (error) {
        console.warn('Failed to fetch backend nurse context. Using fallback mode.', error);
        setContextError(error);
        setHasReliableContext(false);
      } finally {
        setContextLoading(false);
      }
    };

    fetchProfile();
    fetchContext();

    // Event listeners for window focus and visibility change
    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchTimeRef.current > 5000) {
        fetchContext();
      }
    };

    const handleProfileUpdated = () => {
      fetchProfile();
    };

    window.addEventListener('nurseProfileUpdated', handleProfileUpdated);
    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    return () => {
      window.removeEventListener('nurseProfileUpdated', handleProfileUpdated);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
    };
  }, []);

  // Handle duty timers
  useEffect(() => {
    let timerId = null;

    if (nurseContext) {
      const now = new Date().getTime();
      let targetTime = null;

      if (nurseContext.dutyContextStatus === 'ACTIVE' && nurseContext.activeShiftEnd) {
        targetTime = new Date(nurseContext.activeShiftEnd).getTime();
      } else if (nurseContext.dutyContextStatus === 'NO_ACTIVE_DUTY' && nurseContext.nextShiftStart) {
        targetTime = new Date(nurseContext.nextShiftStart).getTime();
      }

      if (targetTime && targetTime > now) {
        // Refresh 1 second after the boundary
        const delay = (targetTime - now) + 1000;
        // Cap the delay to maximum safe 32-bit integer for setTimeout to avoid overflow.
        // If the true delay is longer, it will just re-fetch at max timeout and recalculate the remainder.
        const safeDelay = Math.min(delay, 2147483647);
        timerId = setTimeout(() => {
            const fetchContext = async () => {
              try {
                const { getNurseContext } = await import('../../../services/nurseService');
                const res = await getNurseContext();
                if (res.data) {
                  setNurseContext(res.data);
                  setAssignmentType(res.data.assignmentType || 'GENERAL_NURSE');
                  setPermissions(res.data.permissions || []);
                  setFeatures(res.data.features || []);
                  setHasReliableContext(true);
                  lastFetchTimeRef.current = Date.now();
                }
              } catch (error) {}
            };
            fetchContext();
          }, safeDelay);
      }
    }

    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [nurseContext]);

  // Allow local profile updates so UI can reflect edits before persisting externally.
  const updateProfile = (newProfile) => {
    setProfile(prev => ({ ...prev, ...newProfile }));
  };

  return (
    <NurseProfileContext.Provider value={{ 
      profile, 
      updateProfile, 
      loading,
      nurseContext,
      assignmentType,
      permissions,
      features,
      contextLoading,
      contextError,
      hasReliableContext,
      nurseCategory: nurseContext?.nurseCategory,
      departmentType: nurseContext?.departmentType,
      departmentId: nurseContext?.departmentId,
      departmentName: nurseContext?.departmentName,
      clinicalAreaType: nurseContext?.clinicalAreaType,
      targetType: nurseContext?.targetType,
      targetId: nurseContext?.targetId,
      targetName: nurseContext?.targetName,
      wardCode: nurseContext?.wardCode,
      assignedWardId: nurseContext?.assignedWardId,
      assignedWardCode: nurseContext?.assignedWardCode,
      isIncharge: nurseContext?.isIncharge,
      workType: nurseContext?.workType,
      shiftId: nurseContext?.shiftId,
      shiftLabel: nurseContext?.shiftLabel,
      shiftStart: nurseContext?.shiftStart,
      shiftEnd: nurseContext?.shiftEnd,
      shiftDate: nurseContext?.shiftDate,
      dutyContextStatus: nurseContext?.dutyContextStatus,
      activeShiftStart: nurseContext?.activeShiftStart,
      activeShiftEnd: nurseContext?.activeShiftEnd,
      nextShiftStart: nurseContext?.nextShiftStart
    }}>
      {children}
    </NurseProfileContext.Provider>
  );
};

