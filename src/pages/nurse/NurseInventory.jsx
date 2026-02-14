import { useState } from "react";
import NurseLayout from "../../components/layout/NurseLayout";
import Modal from "../../components/common/Modal";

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
      case "Approved": return "bg-[#27AE60] text-white";
      case "Rejected": return "bg-[#EB3B3B] text-white";
      case "Pending": return "bg-[#E89C1D] text-white";
      default: return "bg-gray-200 text-gray-700";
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
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden mb-8">
        <div className="bg-[#F1F1F1] px-6 py-4 font-semibold grid grid-cols-12 gap-4 text-sm">
          <div className="col-span-3">Medicine Name</div>
          <div className="col-span-3">Medicine ID</div>
          <div className="col-span-2">Quantity</div>
          <div className="col-span-2 text-center">Status (Click to change)</div>
          <div className="col-span-2 text-center">Action</div>
        </div>

        <div className="max-h-[400px] overflow-y-auto">
          {inventory.map((item) => (
            <div key={item.id} className="px-6 py-4 grid grid-cols-12 gap-4 items-center border-t text-sm">
              <div className="col-span-3 font-medium">{item.name}</div>
              <div className="col-span-3 text-gray-400">{item.mid}</div>
              <div className="col-span-2 font-semibold">{item.qty}</div>
              
              {/* CHANGEABLE STATUS */}
              <div className="col-span-2 flex justify-center">
                <select 
                  value={item.status}
                  onChange={(e) => handleStatusChange(item.id, e.target.value)}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase cursor-pointer outline-none border-none ${getStatusStyle(item.status)}`}
                >
                  {statusOptions.map(opt => <option key={opt} value={opt} className="text-black bg-white">{opt}</option>)}
                </select>
              </div>

              {/* ACTION BUTTONS */}
              <div className="col-span-2 flex justify-center gap-5 text-xl">
                <button onClick={() => openModal("view", item)} className="text-blue-500 hover:scale-110 transition">👁️</button>
                <button onClick={() => openModal("edit", item)} className="text-yellow-500 hover:scale-110 transition">✎</button>
                <button onClick={() => setInventory(inventory.filter(i => i.id !== item.id))} className="text-red-500 hover:scale-110 transition">🗑</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* New Request Form */}
      <div className="bg-white rounded-2xl border shadow-sm p-8">
        <h3 className="text-lg font-bold mb-6">New Request</h3>
        <div className="grid grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold">Medicine Name</label>
            <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full rounded-xl border bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4]" placeholder="Enter Name"/>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold">Medicine ID</label>
            <input value={form.id} onChange={e => setForm({...form, id: e.target.value})} className="w-full rounded-xl border bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4]" placeholder="Enter ID"/>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold">Quantity</label>
            <input type="number" value={form.qty} onChange={e => setForm({...form, qty: e.target.value})} className="w-full rounded-xl border bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4]" placeholder="Qty"/>
          </div>
        </div>
        <div className="flex justify-end mt-8 gap-4">
          <button onClick={() => setForm({name:"", id:"", qty:""})} className="px-8 py-3 rounded-xl border border-gray-300 font-semibold">Cancel</button>
          <button onClick={handleSubmit} className="px-8 py-3 rounded-xl bg-[#53B4E4] text-white font-bold shadow-md active:scale-95 transition">Submit Request</button>
        </div>
      </div>

      {/* Interaction Modal */}
      <Modal open={modal.open} title={modal.type === "edit" ? "Edit Request" : "Medicine Details"} onClose={() => setModal({open:false, type:"view", item:null})}>
        {modal.item && (
          <div className="space-y-4 p-2">
            <div>
              <label className="text-xs font-bold text-gray-400">MEDICINE NAME</label>
              {modal.type === "edit" ? 
                <input value={modal.item.name} onChange={e => setModal({...modal, item: {...modal.item, name: e.target.value}})} className="w-full p-2 border rounded mt-1"/> 
                : <p className="text-lg font-semibold">{modal.item.name}</p>}
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400">QUANTITY</label>
              {modal.type === "edit" ? 
                <input type="number" value={modal.item.qty} onChange={e => setModal({...modal, item: {...modal.item, qty: e.target.value}})} className="w-full p-2 border rounded mt-1"/> 
                : <p className="text-lg font-semibold">{modal.item.qty}</p>}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setModal({open:false, type:"view", item:null})} className="px-4 py-2 border rounded-lg">Close</button>
              {modal.type === "edit" && <button onClick={saveEdit} className="px-6 py-2 bg-[#53B4E4] text-white rounded-lg font-bold">Save Changes</button>}
            </div>
          </div>
        )}
      </Modal>
    </NurseLayout>
  );
}