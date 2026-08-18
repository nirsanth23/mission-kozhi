import os

filepath = 'Frontend/src/features/doctor/pages/PatientDailyHistory.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add X import
content = content.replace("Activity, Clipboard } from 'lucide-react';", "Activity, Clipboard, X } from 'lucide-react';")

# Add state
state_logic = """  const [detailedEvents, setDetailedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);"""
content = content.replace("  const [detailedEvents, setDetailedEvents] = useState([]);\n  const [loading, setLoading] = useState(true);", state_logic)

# Update overviewItems
overview_logic = """  if (isAdmitted) overviewItems.push({ label: 'Admitted to ward', icon: Bed, color: 'text-indigo-600' });
  if (isMoved) overviewItems.push({ label: 'Moved ward', icon: Bed, color: 'text-indigo-600' });
  if (isDischarged) overviewItems.push({ label: 'Discharged', icon: Bed, color: 'text-indigo-600' });
  if (medicalNotes.length > 0) overviewItems.push({ label: 'Clinical note entered', icon: ClipboardList, color: 'text-blue-600' });
  if (allergies.length > 0) overviewItems.push({ label: 'Allergy Warning', icon: AlertTriangle, color: 'text-red-500' });"""
content = content.replace("  if (isAdmitted) overviewItems.push({ label: 'Admitted to ward', icon: Bed, color: 'text-indigo-600' });\n  if (isMoved) overviewItems.push({ label: 'Moved ward', icon: Bed, color: 'text-indigo-600' });\n  if (isDischarged) overviewItems.push({ label: 'Discharged', icon: Bed, color: 'text-indigo-600' });", overview_logic)

# Replace <a href=...><img .../></a> with <div><img /></div>
img_a_tag = """                                <a href={att.fileData} target="_blank" rel="noopener noreferrer">
                                  <img src={att.fileData} alt="attachment" className="w-full h-24 object-cover" />
                                </a>"""
img_div_tag = """                                <div 
                                  onClick={() => setSelectedImage(att.fileData)}
                                  className="cursor-pointer"
                                >
                                  <img src={att.fileData} alt="attachment" className="w-full h-24 object-cover hover:opacity-90 transition-opacity" />
                                </div>"""
content = content.replace(img_a_tag, img_div_tag)

# Inject Image Modal at the end, right before final closing div
modal_logic = """
      {/* Full-screen Image Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-[90vw] max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setSelectedImage(null)}
              className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white transition-colors bg-black/20 hover:bg-black/40 rounded-full"
            >
              <X size={24} />
            </button>
            <img 
              src={selectedImage} 
              alt="Expanded view" 
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};"""
content = content.replace("    </div>\n  );\n};", modal_logic)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
