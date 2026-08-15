import sys
import codecs

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if "Bed Transfer Modal" in line:
        # We found the modal. The </div> is right before it.
        # Let's verify:
        if "</div>" in lines[i-2]:
            lines.insert(i-2, "          </>\n")
            lines.insert(i-1, "        )}\n")
            print("Fixed at line", i-2)
            with codecs.open(file_path, 'w', 'utf-8') as f:
                f.write("".join(lines))
        break
