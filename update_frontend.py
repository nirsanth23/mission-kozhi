import sys
import re
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update initial state
content = content.replace(
    'const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient" });',
    'const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient", floor: "1" });'
)
content = content.replace(
    'setNewBedForm({ bedNumber: "", roomCategory: "Inpatient" });',
    'setNewBedForm({ bedNumber: "", roomCategory: "Inpatient", floor: "1" });'
)

# 2. Update handleOpenAddRoomModal
old_modal = """  const handleOpenAddRoomModal = async () => {
    if (!selectedArea) return alert(`Select a ${entityName} first`);
    try {
      if (selectedArea.isDepartment) {
        const { getNextRoomNumberForDepartment } = await import('../../../services/adminService');
        const res = await getNextRoomNumberForDepartment(selectedArea.realId);
        setNewBedForm({ ...newBedForm, bedNumber: res.data.nextNumber || res.data });
      } else {
        const res = await getNextRoomNumber(selectedArea.name);
        setNewBedForm({ ...newBedForm, bedNumber: res.data });
      }
      setShowAddBedModal(true);
    } catch (error) {
      setShowAddBedModal(true);
    }
  };"""

new_modal = """  const handleOpenAddRoomModal = async () => {
    if (!selectedArea) return alert(`Select a ${entityName} first`);
    try {
      const defaultFloor = selectedArea.floor || "1";
      const res = await axios.get(`${API_BASE_URL}/api/admin/settings/next-room-number?floor=${defaultFloor}`, { headers });
      setNewBedForm({ ...newBedForm, bedNumber: res.data, floor: defaultFloor });
      setShowAddBedModal(true);
    } catch (error) {
      setShowAddBedModal(true);
    }
  };
  
  const handleBedFloorChange = async (floorVal) => {
    setNewBedForm({ ...newBedForm, floor: floorVal });
    if (floorVal) {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/admin/settings/next-room-number?floor=${floorVal}`, { headers });
        setNewBedForm(prev => ({ ...prev, bedNumber: res.data }));
      } catch (e) {}
    }
  };"""
content = content.replace(old_modal, new_modal)

# 3. Update AddBedModal JSX
old_jsx = """                <div className="mb-6">
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">{roomEntityName} Number</label>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <FaBed />
                    </div>
                    <input 
                      type="number"
                      className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                      value={newBedForm.bedNumber}
                      onChange={e => setNewBedForm({...newBedForm, bedNumber: e.target.value})}
                      placeholder="101"
                    />
                  </div>
                </div>"""

new_jsx = """                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Floor</label>
                    <input 
                      type="number" min="1"
                      className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                      value={newBedForm.floor}
                      onChange={e => handleBedFloorChange(e.target.value)}
                      placeholder="1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">{roomEntityName} No</label>
                    <input 
                      type="number"
                      className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                      value={newBedForm.bedNumber}
                      onChange={e => setNewBedForm({...newBedForm, bedNumber: e.target.value})}
                      placeholder="101"
                    />
                  </div>
                </div>"""
content = content.replace(old_jsx, new_jsx)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated AdminWard.jsx for global unique room numbering")
