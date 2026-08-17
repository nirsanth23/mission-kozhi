import os

filepath = 'Frontend/src/features/doctor/component/DoctorConfirmModal.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add width to props
content = content.replace("  onCancel,\n}) {", "  onCancel,\n  width = '400px',\n}) {")

# 2. Update styling to use width and shift up
old_div = """      <div
        className="bg-white rounded-3xl shadow-2xl flex flex-col items-center justify-center w-[400px] py-10 px-8 transform transition-all animate-in fade-in zoom-in duration-200 relative"
        onClick={(e) => e.stopPropagation()}
      >"""

new_div = """      <div
        className="bg-white rounded-3xl shadow-2xl flex flex-col items-center justify-center py-10 px-8 transform transition-all animate-in fade-in zoom-in duration-200 relative mt-[-10vh]"
        style={{ width: width, maxWidth: '95vw' }}
        onClick={(e) => e.stopPropagation()}
      >"""

content = content.replace(old_div, new_div)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
