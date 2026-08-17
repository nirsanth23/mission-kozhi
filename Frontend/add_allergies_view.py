import os
import re

filepath = 'Frontend/src/features/doctor/pages/PatientNotesView.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

allergy_block = """
        <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
          <h2 className="text-[18px] font-bold text-gray-900 mb-3 text-red-600 flex items-center gap-2">
            Patient Allergies
          </h2>
          <p className="text-[14px] font-medium text-red-500 whitespace-pre-wrap">{visitDetails.allergies || 'No known allergies'}</p>
        </div>
"""

content = content.replace(
    '<h2 className="text-[18px] font-bold text-gray-900 mb-3">Diagnosis</h2>\n          <p className="text-[14px] text-gray-700 whitespace-pre-wrap">{visitDetails.diagnosis || \'-\'}</p>\n        </div>',
    '<h2 className="text-[18px] font-bold text-gray-900 mb-3">Diagnosis</h2>\n          <p className="text-[14px] text-gray-700 whitespace-pre-wrap">{visitDetails.diagnosis || \'-\'}</p>\n        </div>\n' + allergy_block
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
