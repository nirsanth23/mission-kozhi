import os

filepath = 'Frontend/src/features/doctor/context/DoctorModalContext.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add width to modalState
content = content.replace("iconType: 'info',", "iconType: 'info',\n      width: '400px',")
content = content.replace("iconType: options.iconType || 'info',", "iconType: options.iconType || 'info',\n          width: options.width || '400px',")

# Pass width to DoctorConfirmModal
content = content.replace("iconType={modalState.iconType}", "iconType={modalState.iconType}\n        width={modalState.width}")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
