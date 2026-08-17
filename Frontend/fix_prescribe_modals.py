import os
import re

filepath = 'Frontend/src/features/doctor/pages/Prescribe.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace plain string Swal.fire with object configurations
replacements = {
    "Swal.fire('Please search and select a valid medicine from the list.');": 
    "Swal.fire({ title: 'Invalid Medicine', text: 'Please search and select a valid medicine from the list.', icon: 'error', confirmButtonColor: '#D84B4B' });",
    
    "Swal.fire('Please enter a duration (days).');": 
    "Swal.fire({ title: 'Missing Duration', text: 'Please enter a valid duration in days.', icon: 'error', confirmButtonColor: '#D84B4B' });",
    
    "Swal.fire('Doctor profile not loaded. Please refresh.');": 
    "Swal.fire({ title: 'Error', text: 'Doctor profile not loaded. Please refresh the page.', icon: 'error', confirmButtonColor: '#D84B4B' });",
    
    "Swal.fire('Patient not loaded. Please refresh.');": 
    "Swal.fire({ title: 'Error', text: 'Patient details not loaded. Please refresh the page.', icon: 'error', confirmButtonColor: '#D84B4B' });",
    
    "Swal.fire('Please add at least one medication to the list before confirming.');": 
    "Swal.fire({ title: 'Empty Prescription', text: 'Please add at least one medication to the list before confirming.', icon: 'warning', confirmButtonColor: '#F59E0B' });",
    
    "Swal.fire(msg);": 
    "Swal.fire({ title: 'Submission Failed', text: msg, icon: 'error', confirmButtonColor: '#D84B4B' });",
    
    "Swal.fire('Draft saved locally. Connect a draft endpoint to persist it.');": 
    "Swal.fire({ title: 'Draft Saved', text: 'Your prescription draft has been saved locally.', icon: 'info', confirmButtonColor: '#061E8A' });"
}

for old, new_val in replacements.items():
    content = content.replace(old, new_val)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
