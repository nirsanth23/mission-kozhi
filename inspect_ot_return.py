import sys
file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('return (')
if idx != -1:
    idx2 = content.find('return (', idx + 1)
    if idx2 != -1:
        print(content[idx2:idx2+500])
    else:
        print(content[idx:idx+500])
else:
    print("Not found")
