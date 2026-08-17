import os

filepath = 'C:\\Users\\sshar\\.gemini\\antigravity-ide\\brain\\ccf4834a-11d8-427a-b459-b1f178f3206d\\task.md'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("- [ ]", "- [x]")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
