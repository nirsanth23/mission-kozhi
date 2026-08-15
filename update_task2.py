import sys

file_path = 'C:/Users/gvibh/.gemini/antigravity-ide/brain/a7e6f0ea-4967-47bb-ba12-e7324145701d/task.md'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("- `[/]` Task 2: Fix Backend Duty Fetching Logic", "- `[x]` Task 2: Fix Backend Duty Fetching Logic")
content = content.replace("- `[ ]` Task 3: Restrict Patient & Ward Access", "- `[/]` Task 3: Restrict Patient & Ward Access")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
