import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

old_iframe = """<iframe src={pdfBlobUrl || ''} className="w-full h-full" title="Lab Report PDF" />"""
new_iframe = """<iframe src={pdfBlobUrl ? `${pdfBlobUrl}#toolbar=0&navpanes=0&scrollbar=0` : ''} className="w-full h-full" title="Lab Report PDF" />"""

content = content.replace(old_iframe, new_iframe)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
