import re

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace(
    '        </div>\n\n      </div>\n\n      </div>\n\n      {/* ================= BOTTOM SECTION',
    '        </div>\n\n      </div>\n\n      {/* ================= BOTTOM SECTION'
)

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
