import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("const { assignmentType, hasReliableContext, departmentName, clinicalAreaType, wardCode } = useNurseProfile();", "const { assignmentType, hasReliableContext, assignedWardCode, departmentName, clinicalAreaType, wardCode } = useNurseProfile();")

ui_target = """  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {hasReliableContext && ("""

ui_replacement = """  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">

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
          <>
        {hasReliableContext && ("""

content = content.replace(ui_target, ui_replacement)
content = content.replace("""      </div>
    </NurseLayout>
  );
}""", """          </>
        )}
      </div>
    </NurseLayout>
  );
}""")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated NurseDashboard.jsx")
