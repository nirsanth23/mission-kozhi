file_path = "Frontend/src/features/nurse/pages/NurseDailyNotes.jsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace('md:grid-cols-4', 'md:grid-cols-3')

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Fixed layout grid to 3 columns")
