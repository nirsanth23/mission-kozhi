import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Hook to automatically log out a user after a period of inactivity.
 * @param {number} timeoutSeconds - The number of seconds before timeout.
 */
export default function useInactivityTimer(timeoutSeconds = 20) {
  const navigate = useNavigate();
  const timeoutRef = useRef(null);

  const logout = async () => {
    // Attempt to notify backend to clear active token
    try {
      const sessionRaw = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        await fetch("/api/patient-portal/logout", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${session.token}`
          }
        });
      }
    } catch (e) {
      console.error("Logout API failed", e);
    }

    // Clear local storage
    localStorage.removeItem("hms_session");
    sessionStorage.removeItem("hms_session");
    
    // Redirect with message
    navigate("/patient/login", { 
      state: { sessionExpired: true, message: "You have been logged out due to inactivity." },
      replace: true 
    });
  };

  const resetTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    // Set timeout in milliseconds
    timeoutRef.current = setTimeout(logout, timeoutSeconds * 1000);
  };

  useEffect(() => {
    const sessionRaw = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
    if (!sessionRaw) return; // Only run if actually logged in

    // Events that count as "activity"
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];

    // Initialize timer
    resetTimer();

    // Attach listeners
    events.forEach(event => window.addEventListener(event, resetTimer));

    return () => {
      // Cleanup
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      events.forEach(event => window.removeEventListener(event, resetTimer));
    };
  }, []);
}
