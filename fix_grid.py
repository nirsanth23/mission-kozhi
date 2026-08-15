file_path = "Frontend/src/features/nurse/pages/NurseDailyNotes.jsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace('grid-cols-[160px_160px_100px_100px_1fr]', 'grid-cols-[160px_160px_100px_100px_120px_1fr]')

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Fixed grid column CSS")
