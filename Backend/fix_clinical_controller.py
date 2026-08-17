import os

filepath = 'Backend/src/main/java/com/hms/Backend/doctor/controller/ClinicalNoteObservationController.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("@PostMapping(\"/{visitId}\")", "@PostMapping(\"/patient/{patientCode}\")")
content = content.replace("@PathVariable Long visitId,", "@PathVariable String patientCode,")
content = content.replace("addClinicalNote(visitId, requestDto);", "addClinicalNote(patientCode, requestDto);")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
