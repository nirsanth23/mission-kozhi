import os

filepath = 'Frontend/src/features/doctor/component/DoctorConfirmModal.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

old_p = """        <p className="text-gray-400 text-[13.5px] mb-8 text-center leading-relaxed font-semibold px-2">
          {message}
        </p>"""

new_p = """        <div 
          className="text-gray-400 text-[13.5px] mb-8 text-center leading-relaxed font-semibold px-2 w-full"
          dangerouslySetInnerHTML={{ __html: message }}
        />"""

content = content.replace(old_p, new_p)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
