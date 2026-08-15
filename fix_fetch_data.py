import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('const [wardsRes, deptsRes, inpatientsRes]')
end_idx = content.find(']);', start_idx) + 3

old_fetch = content[start_idx:end_idx]
new_fetch = """const [wardsRes, deptsRes, inpatientsRes, consultRes] = await Promise.all([
          getAllWards(), 
          axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/admin/consultation-rooms`, { headers }).catch(() => ({ data: [] }))
        ]);"""

if old_fetch and old_fetch != new_fetch:
    content = content.replace(old_fetch, new_fetch)
    print("Replaced fetch promise")

set_idx = content.find('setPatients(inpatientsRes.data || []);')
set_end = set_idx + len('setPatients(inpatientsRes.data || []);')

if set_idx != -1 and "setConsultationRooms(" not in content:
    content = content[:set_end] + '\n        setConsultationRooms((consultRes.data || []).map(r => ({ id: `consult_${r.id}`, bedNumber: r.roomNumber, status: "Available", roomCategory: "CONSULTATION_ROOM", departmentId: r.departmentId, wardUnit: "Consultation" })));' + content[set_end:]
    print("Replaced setConsultationRooms")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("fetchInitialData fixed completely.")
