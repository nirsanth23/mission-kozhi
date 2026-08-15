import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    
# Remove the bad ending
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

# Now put the `          </>        )}` at line 508.
lines = content.split("\n")
for i, line in enumerate(lines):
    if "{/* Add Custom Task Modal */}" in line:
        lines.insert(i, "          </>")
        lines.insert(i+1, "        )}")
        break

with open(file_path, 'w', encoding='utf-8') as f:
    f.write("\n".join(lines))
