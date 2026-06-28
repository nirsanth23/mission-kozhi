import { useState, useEffect } from 'react';
import defaultLogo from '../assets/healing_nest_logo.png';

export function useHospitalLogo() {
  const [logo, setLogo] = useState(() => window.__hospital_logo_cache?.logo || defaultLogo);
  const [name, setName] = useState(() => window.__hospital_logo_cache?.name || "HealingNestCare");

  const loadLogo = async () => {
    try {
      const res = await fetch('/api/auth/hospital-logo');
      if (res.ok) {
        const data = await res.json();
        const loadedLogo = data.logoUrl || defaultLogo;
        const loadedName = data.hospitalName || "HealingNestCare";
        
        window.__hospital_logo_cache = { logo: loadedLogo, name: loadedName };
        setLogo(loadedLogo);
        setName(loadedName);
      }
    } catch (e) {
      console.error("Failed to load hospital logo dynamically", e);
    }
  };

  useEffect(() => {
    if (!window.__hospital_logo_cache) {
      loadLogo();
    }

    const handleUpdate = () => {
      if (window.__hospital_logo_cache) {
        setLogo(window.__hospital_logo_cache.logo || defaultLogo);
        setName(window.__hospital_logo_cache.name || "HealingNestCare");
      } else {
        loadLogo();
      }
    };

    window.addEventListener('hospitalLogoChanged', handleUpdate);
    return () => window.removeEventListener('hospitalLogoChanged', handleUpdate);
  }, []);

  return { logo, name };
}
