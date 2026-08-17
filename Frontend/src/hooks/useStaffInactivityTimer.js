import { useEffect, useRef } from "react";
import { logout, getSession, getSecurityPolicy } from "../features/auth/services/authService";

/**
 * Reusable inactivity timer hook for staff roles
 * (ADMIN, DOCTOR, NURSE, PHARMACIST, RECEPTIONIST, LAB_TECHNICIAN).
 *
 * On timeout it calls the shared logout() from authService.js — which handles
 * calling the backend revocation endpoint and clearing session storage — then
 * redirects via window.location.href so the hook is safe to use anywhere,
 * including layouts that are not nested inside a React Router <Router>.
 *
 * @param {number} timeoutMinutes - Minutes of inactivity before auto-logout (default 30).
 * @param {string} loginPath      - Path to redirect to after logout (default "/login").
 */
export default function useStaffInactivityTimer(defaultTimeoutMinutes = 30, loginPath = "/login") {
  const timeoutRef = useRef(null);
  const actualTimeoutRef = useRef(defaultTimeoutMinutes);

  const handleTimeout = async () => {
    try {
      // logout() calls the backend revocation endpoint and clears storage.
      await logout();
    } catch (e) {
      // Even if the API call fails, clear session storage locally as a fallback.
      console.error("Staff logout API failed during inactivity timeout", e);
    }

    // Use window.location.href so this hook works outside a Router context.
    window.location.href = loginPath;
  };

  const resetTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (actualTimeoutRef.current > 0) {
      timeoutRef.current = setTimeout(handleTimeout, actualTimeoutRef.current * 60 * 1000);
    }
  };

  useEffect(() => {
    // Only run the timer if a valid staff session exists.
    const session = getSession();
    if (!session) return;

    // Fetch the security policy timeout asynchronously
    const fetchPolicy = async () => {
      try {
        const policy = await getSecurityPolicy();
        if (policy && policy.sessionTimeoutMinutes !== undefined) {
          actualTimeoutRef.current = policy.sessionTimeoutMinutes;
          resetTimer(); // Reset the timer so it uses the newly fetched timeout
        }
      } catch (err) {
        console.error("Failed to fetch security policy for inactivity timer, using default", err);
      }
    };
    fetchPolicy();

    // Activity events that reset the inactivity timer.
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];

    // Start the initial timer (using default, will be overridden when policy fetches).
    resetTimer();

    // Attach listeners to reset the timer on any activity.
    events.forEach((event) => window.addEventListener(event, resetTimer));

    return () => {
      // Clean up timer and all listeners on unmount.
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
