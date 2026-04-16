const API_URL = "http://localhost:8080/api/doctors";

const getAuthHeader = () => {
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
      return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    } catch (e) {
      return {};
    }
  };

// Fetch all doctors, with an optional search term
export async function getDoctors(search = "") {
  const url = search ? `${API_URL}?search=${encodeURIComponent(search)}` : API_URL;
  const res = await fetch(url, {
    headers: getAuthHeader()
  });
  if (!res.ok) throw new Error("Failed to fetch doctors");
  return res.json();
}

// Add a new doctor
export async function addDoctor(data) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { ...getAuthHeader(), "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to add doctor");
  return res.json();
}

// Update an existing doctor by ID
export async function updateDoctor(id, data) {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { ...getAuthHeader(), "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update doctor");
  return res.json();
}

// Delete a doctor by ID
export async function deleteDoctor(id) {
  const res = await fetch(`${API_URL}/${id}`, { 
    method: "DELETE",
    headers: getAuthHeader()
  });
  if (!res.ok) throw new Error("Failed to delete doctor");
  return res.json();
}
