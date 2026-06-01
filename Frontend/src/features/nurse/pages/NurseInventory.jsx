import React, { useState, useEffect } from "react";
import NurseLayout from "../component/layout/NurseLayout";
import axios from "axios";

export default function NurseInventory() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
        const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/service-types`);
        setItems(response.data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchInventory();
  }, []);

  return (
    <NurseLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Status</h1>
          <p className="text-sm text-gray-500 mt-1">Track clinic consumables, surgical packs, and medical equipment status.</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-blue-900/5 text-blue-950 font-bold uppercase text-[11px] tracking-wider border-b border-gray-100">
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4">Service Category</th>
                  <th className="py-3 px-4">Charge (LKR)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-gray-700 font-semibold">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400 italic">
                      No inventory items loaded.
                    </td>
                  </tr>
                ) : (
                  items.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50/50">
                      <td className="py-4 px-4 text-gray-900">{item.name}</td>
                      <td className="py-4 px-4 text-gray-500">{item.sectionKey || "Consumable"}</td>
                      <td className="py-4 px-4">Rs. {(item.charge || 0).toLocaleString()}</td>
                      <td className="py-4 px-4 text-center">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-green-50 text-green-700">
                          In Stock
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
