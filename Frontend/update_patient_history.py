import os

filepath = 'Frontend/src/features/doctor/pages/PatientDailyHistory.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Filter events by activity type
inject_filters = """  const referrals = detailedEvents.filter(e => (e.eventType || '').toLowerCase().includes('referral'));
  const medicalNotes = detailedEvents.filter(e => (e.eventType || '').toLowerCase() === 'medical note');
  const allergies = detailedEvents.filter(e => (e.eventType || '').toLowerCase() === 'allergy');"""

content = content.replace("  const referrals = detailedEvents.filter(e => (e.eventType || '').toLowerCase().includes('referral'));", inject_filters)

# Now, add the UI cards
inject_ui = """            {/* MEDICAL NOTES */}
            {medicalNotes.length > 0 && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
                <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                  <ClipboardList size={18} className="text-blue-600" />
                  Medical Notes
                </h3>
                <div className="flex flex-col gap-4">
                  {medicalNotes.map((note, idx) => (
                    <div key={idx} className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100 flex gap-4">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                        <Clipboard size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-[14px] font-bold text-gray-900">Clinical Note</h4>
                          <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded-full border border-gray-200">
                            {new Date(note.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[13px] font-medium text-gray-700 mt-1 whitespace-pre-wrap">{note.medicalNoteText}</p>
                        
                        {/* Attachments Grid */}
                        {note.medicalNoteAttachments && note.medicalNoteAttachments.length > 0 && (
                          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {note.medicalNoteAttachments.map((att, attIdx) => (
                              <div key={attIdx} className="bg-white rounded-xl overflow-hidden border border-blue-200 shadow-sm">
                                {att.fileType && att.fileType.startsWith('image/') ? (
                                  <a href={att.fileData} target="_blank" rel="noopener noreferrer">
                                    <img src={att.fileData} alt="attachment" className="w-full h-24 object-cover" />
                                  </a>
                                ) : (
                                  <a href={att.fileData} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center h-24 bg-gray-50 p-2 text-center hover:bg-gray-100 transition-colors">
                                    <FileText size={24} className="text-blue-500 mb-1" />
                                    <span className="text-[10px] font-bold text-gray-600 truncate w-full">{att.fileName}</span>
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        
                        <div className="mt-3 flex items-center gap-2">
                          <Stethoscope size={14} className="text-gray-400" />
                          <span className="text-[12px] font-semibold text-gray-600">{note.medicalNoteDoctorName}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ALLERGIES */}
            {allergies.length > 0 && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
                <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                  <AlertTriangle size={18} className="text-red-500" />
                  Recorded Allergies
                </h3>
                <div className="flex flex-col gap-4">
                  {allergies.map((allergy, idx) => (
                    <div key={idx} className="bg-red-50/50 rounded-2xl p-4 border border-red-100 flex gap-4">
                      <div className="w-10 h-10 rounded-full bg-red-100 text-red-500 flex items-center justify-center shrink-0">
                        <AlertTriangle size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-[14px] font-bold text-gray-900">Allergy Warning</h4>
                          <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded-full border border-gray-200">
                            {new Date(allergy.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[13px] font-bold text-red-600 mt-1">{allergy.allergyDetails}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <Stethoscope size={14} className="text-gray-400" />
                          <span className="text-[12px] font-semibold text-gray-600">{allergy.allergyDoctorName}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SURGERY ACTIVITIES */}"""

content = content.replace("            {/* SURGERY ACTIVITIES */}", inject_ui)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
