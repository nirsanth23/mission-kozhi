import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('<h2 className="text-2xl font-black text-gray-900 mb-8">Create {roomEntityName}</h2>')
end_idx = content.find('<div className="flex gap-4 pt-4">', idx)
print(content[idx:end_idx])
