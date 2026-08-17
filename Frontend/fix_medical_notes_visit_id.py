import os

filepath = 'Frontend/src/features/doctor/pages/MedicalNotes.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Remove visitId check
old_check = """        if (!visitId) {
          Swal.fire({ title: 'Missing Visit', text: 'No active visit found to attach notes.', icon: 'error', confirmColor: 'bg-red-600 hover:bg-red-700', confirmButtonText: 'Try Again' });
          setIsSubmittingNote(false);
          return;
        }

        const base64Attachments = await Promise.all("""

new_check = """        const base64Attachments = await Promise.all("""

content = content.replace(old_check, new_check)

# Update addClinicalNote call
content = content.replace("await addClinicalNote(visitId, {", "await addClinicalNote(id, {")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
