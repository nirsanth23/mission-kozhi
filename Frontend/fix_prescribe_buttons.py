import os
import re

filepath = 'Frontend/src/features/doctor/pages/Prescribe.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace confirmButtonColor with confirmColor tailwind classes
# And change confirmButtonText to 'Try Again' for errors
content = content.replace(
    "confirmButtonColor: '#D84B4B'", 
    "confirmColor: 'bg-[#D84B4B] hover:bg-red-700', confirmButtonText: 'Try Again'"
)

content = content.replace(
    "confirmButtonColor: '#F59E0B'", 
    "confirmColor: 'bg-[#F59E0B] hover:bg-yellow-600', confirmButtonText: 'Try Again'"
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
