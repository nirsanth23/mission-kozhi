import sys

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Modify the destructuring
content = content.replace("const { assignmentType, hasReliableContext } = useNurseProfile();", "const { assignmentType, hasReliableContext, assignedWardCode } = useNurseProfile();")

# Modify fetchData
fetch_target = """  const fetchData = async () => {
    setLoading(true);
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      
      let bedsPromise;
      if (hasReliableContext && (assignmentType === 'WARD_NURSE' || assignmentType === 'STAFF_NURSE' || assignmentType === 'WARD_INCHARGE_NURSE')) {
        bedsPromise = getWardContextRooms();
      } else {
        bedsPromise = getNurseBeds();
      }"""

fetch_replacement = """  const fetchData = async () => {
    if (!assignedWardCode) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      
      let bedsPromise;
      if (hasReliableContext && (assignmentType === 'WARD_NURSE' || assignmentType === 'STAFF_NURSE' || assignmentType === 'WARD_INCHARGE_NURSE')) {
        bedsPromise = getWardContextRooms();
      } else {
        bedsPromise = getNurseBeds();
      }"""

content = content.replace(fetch_target, fetch_replacement)

# Modify the return UI
ui_target = """  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* Title */}
        <h1 className="text-2xl font-black text-[#061E8A] mb-2">Ward & Beds Hub</h1>"""

ui_replacement = """  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* Title */}
        <h1 className="text-2xl font-black text-[#061E8A] mb-2">Ward & Beds Hub</h1>

        {!assignedWardCode ? (
          <div className="bg-white rounded-2xl p-16 text-center border-2 border-dashed border-gray-200 mt-10">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={32} className="text-gray-300" />
            </div>
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">No Active Duty Assigned</h3>
            <p className="text-gray-400 mt-3 max-w-sm mx-auto text-xs leading-relaxed">
              You are not assigned any work today. Please contact the Ward In-Charge if this is an error.
            </p>
          </div>
        ) : (
          <>"""

content = content.replace(ui_target, ui_replacement)

# End the React fragment at the very end of the component
content = content.replace("""    </NurseLayout>
  );
}""", """          </>
        )}
      </div>
    </NurseLayout>
  );
}""")

content = content.replace("""      <div className="flex flex-col gap-6 px-2 py-4">
        {/* Title */}
        <h1 className="text-2xl font-black text-[#061E8A] mb-2">Ward & Beds Hub</h1>

        {!assignedWardCode ? (""", """      <div className="flex flex-col gap-6 px-2 py-4">
        {/* Title */}
        <h1 className="text-2xl font-black text-[#061E8A] mb-2">Ward & Beds Hub</h1>

        {!assignedWardCode ? (""")

# Wait, if we added a `<>` block inside the return, we need to make sure we close it properly.
# The end of the component is:
#       {/* Modals ... */}
#       </div>
#     </NurseLayout>
#   );
# }
# So we need to put `</>` before `</div>`
# I'll just find the exact end block.

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated NurseBedWard.jsx")
