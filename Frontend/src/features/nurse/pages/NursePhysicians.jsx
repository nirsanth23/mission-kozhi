import React, { useState, useEffect } from "react";
import NurseLayout from "../component/layout/NurseLayout";
import axios from "axios";

export default function NursePhysicians() {
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
        const response = await axios.get(`${API_BASE_URL}/api/doctors`);
        setDoctors(response.data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchDoctors();
  }, []);

  const filtered = doctors.filter(d => 
    d.name.toLowerCase().includes(search.toLowerCase()) || 
    (d.specialization || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <NurseLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Physicians Directory</h1>
          <p className="text-sm text-gray-500 mt-1">Search and view details of consulting doctors and specialists.</p>
        </div>

        <input 
          placeholder="Search by name or specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none shadow-sm"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filtered.map(doc => (
            <div key={doc.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-3">
              <div className="w-12 h-12 bg-blue-50 text-blue-800 rounded-full flex items-center justify-center font-black text-lg">
                {doc.name?.charAt(0) || "D"}
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{doc.name}</h3>
                <p className="text-xs text-gray-400 mt-0.5">{doc.specialization || "General Medicine"}</p>
              </div>
              <div className="text-xs text-gray-500">
                <span className="font-semibold text-gray-700">Email: </span>
                {doc.email || "N/A"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </NurseLayout>
  );
}
