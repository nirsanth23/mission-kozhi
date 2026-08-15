import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('const payload = {')
end_idx = content.find('await fetchInitialData();', start_idx)

old_block = content[start_idx:end_idx]

new_block = """const payload = {
          ...newBedForm,
          bedNumber: roomNum,
          wardId: selectedArea.isDepartment ? null : selectedArea.realId,
          wardUnit: selectedArea.name,
          status: "Available",
          roomCategory: isRoomBased ? activeServiceRoomTab : "Inpatient",
        };
        
        if (activeServiceRoomTab === "CONSULTATION_ROOM") {
          await axios.post(`${API_BASE_URL}/api/admin/consultation-rooms`, { roomNumber: roomNum, departmentId: selectedArea.realId }, { headers });
        } else if (selectedArea.isDepartment) {
          // Direct room in department
          const { createDepartmentRoom } = await import('../../../services/adminService');
          await createDepartmentRoom(selectedArea.realId, payload);
        } else {
          // Room in ward
          await axios.post(`${API_BASE_URL}/api/admin/wards/${selectedArea.realId}/rooms`, payload, { headers });
        }
        
        """

if old_block and old_block != new_block:
    content = content.replace(old_block, new_block)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("handleCreateBed fixed perfectly.")
else:
    print("Could not find block or already replaced.")
