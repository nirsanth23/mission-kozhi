import sys
file_path = 'Backend/src/main/java/com/hms/Backend/admin/service/SurgeryService.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('private void validateOTAvailability')
end = content.find('public OTDashboardStats', idx)
print(content[idx:end])
