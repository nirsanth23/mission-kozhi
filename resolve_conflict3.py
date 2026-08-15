import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = """<<<<<<< HEAD
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("CONSULTATION_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "CONSULTATION_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Consultation Rooms
=======
>>>>>>> origin/Test
          </button>"""

replacement = """          </button>
          <button
            onClick={() => setActiveServiceRoomTab("CONSULTATION_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "CONSULTATION_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Consultation Rooms
          </button>"""

if target in content:
    content = content.replace(target, replacement)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Successfully replaced.")
else:
    print("Target not found. Doing a naive replace.")
    content = content.replace("<<<<<<< HEAD\n", "")
    content = content.replace("=======\n", "")
    content = content.replace(">>>>>>> origin/Test\n", "")
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Naive replace done.")
