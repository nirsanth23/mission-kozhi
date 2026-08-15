import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('<h2 className="text-2xl font-black text-gray-900 mb-8">Create {roomEntityName}</h2>')
end_idx = content.find('<div className="flex gap-4 pt-4">', idx)

old_block = content[idx:end_idx]

new_block = """<h2 className="text-2xl font-black text-gray-900 mb-8">Create {roomEntityName}</h2>
            <form onSubmit={handleCreateBed} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Floor</label>
                  <input 
                    type="number" min="1"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newBedForm.floor}
                    onChange={e => handleBedFloorChange(e.target.value)}
                    placeholder="1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">{roomEntityName} Number</label>
                  <input 
                    type="number"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newBedForm.bedNumber}
                    onChange={e => setNewBedForm({...newBedForm, bedNumber: e.target.value})}
                    placeholder="101"
                  />
                </div>
              </div>
              """

content = content.replace(old_block, new_block)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Successfully updated the JSX modal")
