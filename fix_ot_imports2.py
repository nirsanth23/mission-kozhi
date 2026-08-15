import sys

file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip = False
for line in lines:
    if "lucide-react" in line and not skip:
        # Keep the first lucide-react block, but actually the new one we inserted is at the top
        pass
        
# Actually, it's easier to just read the whole file, find all `import { ... } from "lucide-react"` and keep only one that has all the icons.
import re

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Find all lucide-react imports
imports = re.findall(r'import\s+\{([^}]+)\}\s+from\s+["\']lucide-react["\'];', content)

if len(imports) > 1:
    # Combine all imports
    all_icons = set()
    for imp in imports:
        for icon in imp.split(','):
            icon = icon.strip()
            if icon:
                all_icons.add(icon)
    
    # Remove all old imports
    content = re.sub(r'import\s+\{[^}]+\}\s+from\s+["\']lucide-react["\'];', '', content)
    
    # Add the combined import back at the top
    combined_import = "import {\n  " + ", ".join(all_icons) + "\n} from \"lucide-react\";\n"
    
    # Find the first import statement and insert after it
    first_import_idx = content.find("import ")
    if first_import_idx != -1:
        end_of_line = content.find("\n", first_import_idx)
        content = content[:end_of_line+1] + combined_import + content[end_of_line+1:]
    else:
        content = combined_import + content
        
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Fixed lucide-react imports")
else:
    print("No multiple imports found")

