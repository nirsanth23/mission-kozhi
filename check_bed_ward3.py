import sys

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    
# Find where the transfer modal starts
modal_idx = -1
for i, line in enumerate(lines):
    if "{/* --- Bed Transfer Modal --- */}" in line:
        modal_idx = i
        break

# The main div is closed on `modal_idx - 2` or similar. Let's find the closing `</div>` before the modal.
div_idx = -1
for i in range(modal_idx - 1, 0, -1):
    if "</div>" in lines[i]:
        div_idx = i
        break

# We need to insert `</>` and `)}` AFTER the main div closes, so the modal is outside the fragment?
# Wait!
# The structure is:
# return (
#   <NurseLayout>
#     <div className="flex flex-col gap-6 px-2 py-4">
#       ...
#       {!assignedWardCode ? (
#          ...
#       ) : (
#          <>
#             ... EVERYTHING ELSE ...
#          </>
#       )}
#     </div>
#     {/* MODALS */}
#   </NurseLayout>
# );

# Where are the modals in NurseBedWard.jsx?
# Let's read lines 620 to 650 using base64 so we don't have encoding issues.
import base64
print(base64.b64encode("".join(lines[620:645]).encode('utf-8')).decode('utf-8'))

