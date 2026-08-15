import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = '        setPatients(inpatientsRes.data || []);\n      } catch (error) {'
replacement = '        setPatients(inpatientsRes.data || []);\n        setConsultationRooms((consultRes.data || []).map(r => ({ id: `consult_${r.id}`, bedNumber: r.roomNumber, status: "Available", roomCategory: "CONSULTATION_ROOM", departmentId: r.departmentId, wardUnit: "Consultation" })));\n      } catch (error) {'

if 'setPatients(inpatientsRes.data' in content:
    content = content.replace('setPatients(inpatientsRes.data || []);', 'setPatients(inpatientsRes.data || []);\n        setConsultationRooms((consultRes.data || []).map(r => ({ id: `consult_${r.id}`, bedNumber: r.roomNumber, status: "Available", roomCategory: "CONSULTATION_ROOM", departmentId: r.departmentId, wardUnit: "Consultation" })));')
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Fixed setConsultationRooms")
else:
    print("Target not found")
