import { useState } from "react";
import { Eye, Edit, Trash2 } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";

export default function NurseInventory() {
  const [inventory, setInventory] = useState([
    { id: 1, name: "Augmentin 625 Duo Tablet", mid: "D06ID232435454", qty: "50", status: "Rejected" },
    { id: 2, name: "Azithral 500 Tablet", mid: "D06ID232435454", qty: "100", status: "Approved" },
    { id: 3, name: "Amoxyclav 625 Tablet", mid: "D06ID232435454", qty: "200", status: "Pending" },
    { id: 4, name: "Allegra 120mg Tablet", mid: "D06ID232435454", qty: "30", status: "Pending" },
    { id: 5, name: "Azee 500 Tablet", mid: "D06ID232435454", qty: "1000", status: "Approved" },
  ]);

  const [form, setForm] = useState({ name: "", id: "", qty: "" });
  const [modal, setModal] = useState({ open: false, type: "view", item: null });

  const statusOptions = ["Pending", "Approved", "Rejected"];

  const getStatusStyle = (status) => {
    switch (status) {
      case "Approved": return "bg-[#2EB67D] text-white border-none";
      case "Rejected": return "bg-[#D73F3F] text-white border-none";
      case "Pending": return "bg-[#E4A812] text-white border-none";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  // --- Logic Handlers ---

  const handleStatusChange = (id, nextStatus) => {
    setInventory(prev => prev.map(item =>
      item.id === id ? { ...item, status: nextStatus } : item
    ));
  };

  const handleSubmit = () => {
    if (!form.name || !form.qty) return alert("Please fill details");
    const newItem = {
      id: Date.now(),
      name: form.name,
      mid: form.id || "N/A",
      qty: form.qty,
      status: "Pending"
    };
    setInventory([newItem, ...inventory]);
    setForm({ name: "", id: "", qty: "" });
  };

  const openModal = (type, item) => {
    setModal({ open: true, type, item });
  };

  const saveEdit = () => {
    setInventory(prev => prev.map(i => i.id === modal.item.id ? modal.item : i));
    setModal({ open: false, type: "view", item: null });
  };

  return (
    <NurseLayout title="Inventory Requests">
      {/* Table Section */}
      <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4 mb-8">
        <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-4 py-3">
          <div className="grid grid-cols-[1fr_150px_100px_180px_150px] gap-6 text-base font-semibold text-gray-800">
            <div>Medicine Name</div>
            <div>Medicine ID</div>
            <div>Quantity</div>
            <div className="text-center">Status</div>
            <div className="text-center">Action</div>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="mt-2 space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar">
            {inventory.map((item) => (
              <div key={item.id} className="grid grid-cols-[1fr_150px_100px_180px_150px] gap-6 items-center rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 relative">
                <div>{item.name}</div>
                <div>{item.mid}</div>
                <div>{item.qty}</div>

                {/* CHANGEABLE STATUS */}
                <div className="flex justify-center">
                  <select
                    value={item.status}
                    onChange={(e) => handleStatusChange(item.id, e.target.value)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase cursor-pointer outline-none ${getStatusStyle(item.status)} focus:ring-2 focus:ring-offset-1 focus:ring-gray-200`}
                  >
                    {statusOptions.map(opt => <option key={opt} value={opt} className="text-black bg-white">{opt}</option>)}
                  </select>
                </div>

                {/* ACTION BUTTONS */}
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => openModal("view", item)}
                    className="p-1.5 text-[#53B4E4] hover:bg-blue-50 rounded-md transition-colors"
                    title="View"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => openModal("edit", item)}
                    className="p-1.5 text-[#E4A812] hover:bg-yellow-50 rounded-md transition-colors"
                    title="Edit"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => setInventory(inventory.filter(i => i.id !== item.id))}
                    className="p-1.5 text-[#C40E0E] hover:bg-red-50 rounded-md transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* New Request Form */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
        <h3 className="text-lg font-bold mb-6 text-gray-800">New Request</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Medicine Name</label>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm" placeholder="Enter Name" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Medicine ID</label>
            <input value={form.id} onChange={e => setForm({ ...form, id: e.target.value })} className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm" placeholder="Enter ID" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Quantity</label>
            <input type="number" value={form.qty} onChange={e => setForm({ ...form, qty: e.target.value })} className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm" placeholder="Qty" />
          </div>
        </div>
        <div className="flex justify-end mt-8 gap-4">
          <button onClick={() => setForm({ name: "", id: "", qty: "" })} className="px-8 py-2.5 rounded-xl border border-gray-300 font-semibold text-gray-600 hover:bg-gray-50 transition">Cancel</button>
          <button onClick={handleSubmit} className="px-8 py-2.5 rounded-xl bg-labBlue text-white font-bold shadow-md hover:bg-labBlueHover active:scale-95 transition">Submit Request</button>
        </div>
      </div>

      {/* Interaction Modal */}
      <Modal open={modal.open} title={modal.type === "edit" ? "Edit Request" : "Medicine Details"} onClose={() => setModal({ open: false, type: "view", item: null })}>
        {modal.item && (
          <div className="space-y-6 pt-2">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide block mb-1">MEDICINE NAME</label>
              {modal.type === "edit" ?
                <input value={modal.item.name} onChange={e => setModal({ ...modal, item: { ...modal.item, name: e.target.value } })} className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-labBlue" />
                : <p className="text-lg font-semibold text-gray-800">{modal.item.name}</p>}
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wide block mb-1">QUANTITY</label>
              {modal.type === "edit" ?
                <input type="number" value={modal.item.qty} onChange={e => setModal({ ...modal, item: { ...modal.item, qty: e.target.value } })} className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-labBlue" />
                : <p className="text-lg font-semibold text-gray-800">{modal.item.qty}</p>}
            </div>
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
              <button onClick={() => setModal({ open: false, type: "view", item: null })} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition">Close</button>
              {modal.type === "edit" && <button onClick={saveEdit} className="px-6 py-2 bg-labBlue text-white rounded-lg font-bold hover:bg-labBlueHover shadow-sm transition">Save Changes</button>}
            </div>
          </div>
        )}
      </Modal>
    </NurseLayout>
  );
}