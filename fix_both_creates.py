import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix handleCreateWard
idx1 = content.find('const handleCreateWard =')
idx2 = content.find('const handleCreateBed =', idx1)
old_ward = content[idx1:idx2]
new_ward = """const handleCreateWard = async (e) => {
    e.preventDefault();
    if (!newWardForm.departmentId) {
       alert("Please select a department");
       return;
    }
    try {
      const payload = {
        ...newWardForm,
        clinicalAreaType: currentClinicalAreaType
      };
      await axios.post(`${API_BASE_URL}/api/admin/wards`, payload, { headers });
      await fetchInitialData();
      setShowAddWardModal(false);
      setNewWardForm({
        name: "", 
        departmentId: "",
        category: "General",
        floor: "",
        capacity: 5,
        description: "",
        clinicalAreaType: ""
      });
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || "Unknown error";
      alert(`Failed to create ${entityName}: ${errorMsg}`);
    }
  };

  """
content = content.replace(old_ward, new_ward)

# Fix handleCreateBed
idx3 = content.find('const handleCreateBed =')
idx4 = content.find('const handleDeleteWard =', idx3)
old_bed = content[idx3:idx4]
new_bed = """const handleCreateBed = async (e) => {
    e.preventDefault();
    const roomNum = parseInt(newBedForm.bedNumber);
    if (!roomNum || roomNum <= 0) {
      alert(`Please enter a valid ${roomEntityName} number`);
      return;
    }
    try {
      const payload = {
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
      
      await fetchInitialData();
      setShowAddBedModal(false);
      setNewBedForm({ bedNumber: "", roomCategory: "Inpatient" });
    } catch (error) {
      alert(`Failed to create ${roomEntityName}`);
    }
  };

  """
content = content.replace(old_bed, new_bed)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Successfully fixed both handleCreateWard and handleCreateBed")
