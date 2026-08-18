import os
import re

filepath = 'Frontend/src/features/doctor/pages/PatientNotesView.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add Lucide react icons for files
if "Paperclip" not in content:
    content = content.replace("import { Link, useLocation, useParams } from 'react-router-dom';", "import { Link, useLocation, useParams } from 'react-router-dom';\nimport { Paperclip, Image as ImageIcon } from 'lucide-react';")

# Update the note rendering block
old_note_block = """                <div key={note.id} className="rounded-xl border border-gray-100 bg-[#FCFCFD] p-4">
                  <p className="text-[12px] text-gray-500 mb-2">{formatDateTime(note.createdAt)}</p>
                  {note.noteText ? (
                    <p className="text-[14px] text-gray-800 whitespace-pre-wrap mb-3">{note.noteText}</p>
                  ) : (
                    <p className="text-[13px] text-gray-500 italic mb-3">No text note</p>
                  )}
                </div>"""

new_note_block = """                <div key={note.id} className="rounded-xl border border-gray-100 bg-[#FCFCFD] p-4">
                  <p className="text-[12px] text-gray-500 mb-2">{formatDateTime(note.createdAt)}</p>
                  {note.noteText ? (
                    <p className="text-[14px] text-gray-800 whitespace-pre-wrap mb-3">{note.noteText}</p>
                  ) : (
                    <p className="text-[13px] text-gray-500 italic mb-3">No text note</p>
                  )}
                  
                  {Array.isArray(note.attachments) && note.attachments.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {note.attachments.map((att, idx) => (
                        <div key={idx} className="border border-gray-200 rounded-lg overflow-hidden group">
                          {isImage(att.fileType) ? (
                            <a href={att.fileData} target="_blank" rel="noopener noreferrer" className="block relative aspect-square bg-gray-50">
                              <img src={att.fileData} alt={att.fileName} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                            </a>
                          ) : (
                            <a href={att.fileData} download={att.fileName} className="flex flex-col items-center justify-center aspect-square bg-gray-50 p-2 hover:bg-gray-100 transition-colors">
                              <Paperclip size={24} className="text-gray-400 mb-2" />
                              <span className="text-[11px] text-gray-600 text-center font-medium line-clamp-2 w-full px-1">{att.fileName}</span>
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>"""

content = content.replace(old_note_block, new_note_block)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
