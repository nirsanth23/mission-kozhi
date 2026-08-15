import sys

file_path = 'Frontend/src/features/nurse/component/Sidebar.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[25:50]):
        if "getSidebarItemsForAssignment" in line or "import" in line:
            print(f"Line {i+26}: {line.strip()}")
