import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/model/ClinicalNoteAttachment.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('columnDefinition = "LONGTEXT"', 'columnDefinition = "TEXT"')

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
