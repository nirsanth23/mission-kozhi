import sys
file_path = 'Backend/src/main/java/com/hms/Backend/admin/service/SurgeryService.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('public OTDashboardStats getDashboardStats')
end = content.find('}', content.find('return stats;', idx)) + 1
print(content[idx:end])
