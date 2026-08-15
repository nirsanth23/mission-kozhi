import sys
import re

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# First remove the bad tags at the end of the file
bad_end = """          </>
        )}
      </div>
    </NurseLayout>
  );
}"""

good_end = """      </div>
    </NurseLayout>
  );
}"""

content = content.replace(bad_end, good_end)

# Find the end of the main div to close the fragment
# The main div is closed by `</div>` just before `{/* --- Bed Transfer Modal --- */}`
target_modal = "        {/* --- Bed Transfer Modal --- */}"
replacement_modal = "        </>\n        )}\n      </div>\n\n" + target_modal

content = content.replace("      </div>\n\n" + target_modal, replacement_modal)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
