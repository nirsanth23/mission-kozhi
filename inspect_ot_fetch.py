import sys
file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('const fetchData = async () => {')
end = content.find('useEffect(() => {', idx)
print(content[idx:end])
