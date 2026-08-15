import sys

file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

bad_imports = """import {
  Users, User, AlertTriangle, Bell, Wifi,
  CheckSquare, Square, Plus, ChevronRight
} from "lucide-react";"""

if content.count(bad_imports) > 0:
    content = content.replace(bad_imports, "", 1) # remove the first one only, if there are multiple

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Removed duplicate imports in OTSchedule.jsx")
