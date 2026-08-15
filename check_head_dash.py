import sys
file_path = 'Frontend/src/features/nurse/pages/HeadNurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()
    if "No Active Duty Assigned" in content:
        print("Restriction found in HeadNurseDashboard")
    else:
        print("Restriction NOT found in HeadNurseDashboard")
