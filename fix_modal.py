import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = """                <div className="grid grid-cols-2 gap-6">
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

                </div>"""

replacement = """                <div className="grid grid-cols-2 gap-6">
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
                </div>"""

if target in content:
    content = content.replace(target, replacement)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Replaced successfully")
else:
    print("Target not found. Let me look closely.")
