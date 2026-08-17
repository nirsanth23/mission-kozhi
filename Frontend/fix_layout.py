import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove "Diagnostic Summary & Findings" card entirely
diag_summary = """          <div className="bg-white rounded-[1.25rem] border border-gray-200 p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#EFF6FF] rounded-bl-full opacity-50 pointer-events-none" />
            <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight flex items-center gap-2 relative z-10">
              <Sparkles size={16} className="text-blue-600" />
              Diagnostic Summary & Findings
            </h3>
            
            <div className={`mt-4 p-4 rounded-xl border relative z-10 
              ${isUrgent 
                ? 'bg-[#FFF1F1]/50 border-[#EF4444]' 
                : 'bg-[#EFF6FF]/20 border-[#061E8A]'}`}
            >
              <div className="flex gap-3">
                <AlertCircle size={18} className={`shrink-0 mt-0.5 ${isUrgent ? 'text-[#EF4444]' : 'text-[#061E8A]'}`} />
                <div className="flex flex-col">
                  <span className={`text-[13.5px] font-extrabold ${isUrgent ? 'text-[#EF4444]' : 'text-[#061E8A]'}`}>
                    {isUrgent ? 'Critical Anomaly Detected' : 'Diagnostic Summary'}
                  </span>
                  <p className="text-[13px] text-gray-600 font-medium leading-relaxed mt-1">
                    {result.overallComments || 'No overall comments provided.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3 relative z-10">
              <div className="flex items-start gap-3 bg-gray-50/50 rounded-lg p-3 border border-gray-100">
                <div className="w-1.5 h-1.5 rounded-full bg-[#061E8A] mt-1.5 shrink-0" />
                <p className="text-[13px] text-gray-600 font-medium leading-relaxed">
                  <span className="font-bold text-gray-800">Observation:</span> {result.valueText || 'No text value recorded.'}
                </p>
              </div>
              <div className="flex items-start gap-3 bg-gray-50/50 rounded-lg p-3 border border-gray-100">
                <div className="w-1.5 h-1.5 rounded-full bg-[#061E8A] mt-1.5 shrink-0" />
                <p className="text-[13px] text-gray-600 font-medium leading-relaxed">
                  <span className="font-bold text-gray-800">Flags:</span> {result.referenceFlags || 'None'}
                </p>
              </div>
            </div>
          </div>"""

content = content.replace(diag_summary, "")

# 2. Extract the PDF block from inside the flex container and place it at the bottom, full width.
# Also remove the "Laboratory PDF Report" header and padding.
old_pdf_block = """          {showPdf && item.pdfUrl && (
            <div className="bg-white rounded-[1.25rem] border border-gray-200 p-6 shadow-sm mt-6">
              <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight mb-4 flex items-center gap-2">
                <FileText size={18} className="text-blue-600" />
                Laboratory PDF Report
              </h3>
              <div className="w-full h-[800px] border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                <iframe src={pdfBlobUrl || ''} className="w-full h-full" title="Lab Report PDF" />
              </div>
            </div>
          )}"""

content = content.replace(old_pdf_block, "")

# Place it after the flex-col container
end_of_flex = """        </div>
      </div>
    </div>
  );
};"""

new_end_of_flex = """        </div>
      </div>

      {showPdf && item.pdfUrl && (
        <div className="w-full h-[800px] xl:h-[1000px] rounded-[1.25rem] overflow-hidden shadow-sm border border-gray-200 bg-gray-50">
          <iframe src={pdfBlobUrl || ''} className="w-full h-full" title="Lab Report PDF" />
        </div>
      )}
    </div>
  );
};"""

content = content.replace(end_of_flex, new_end_of_flex)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
