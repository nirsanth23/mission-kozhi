import sys

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    
target = """          </>
        )}
      </div>
    </NurseLayout>
  );
}"""

target_replacement = """      </div>
    </NurseLayout>
  );
}"""

content = "".join(lines)
content = content.replace(target, target_replacement)

lines = content.split("\n")
for i, line in enumerate(lines):
    if "{/* --- Bed Transfer Modal --- */}" in line:
        lines.insert(i, "          </>")
        lines.insert(i+1, "        )}")
        break

with open(file_path, 'w', encoding='utf-8') as f:
    f.write("\n".join(lines))
