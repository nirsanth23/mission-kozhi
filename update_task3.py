import sys

file_path = 'C:/Users/gvibh/.gemini/antigravity-ide/brain/a7e6f0ea-4967-47bb-ba12-e7324145701d/task.md'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("- `[/]` Task 3: Restrict Patient & Ward Access", "- `[x]` Task 3: Restrict Patient & Ward Access")
content = content.replace("- `[ ]` Task 4: Test and Verify changes", "- `[/]` Task 4: Test and Verify changes")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
