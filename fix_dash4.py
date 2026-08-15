import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# First, remove the badly placed `</>` and `)}`
bad_block = """      </div>

          </>
        )}
      {/* Add Custom Task Modal */}"""

good_block = """          </>
        )}
      </div>

      {/* Add Custom Task Modal */}"""

if bad_block in content:
    content = content.replace(bad_block, good_block)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Fixed Dashboard syntax")
else:
    print("Bad block not found")
