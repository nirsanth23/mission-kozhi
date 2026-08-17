import os

with open('Frontend/src/features/doctor/pages/ReportDetails.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add FileText and File to lucide-react import
if 'FileText' not in content:
    content = content.replace('Download, ', 'Download, FileText, ')

# 1. Update state
state_old = "const [signedOff, setSignedOff] = useState(false);"
state_new = "const [showPdf, setShowPdf] = useState(false);"
content = content.replace(state_old, state_new)

# 2. Update handlers
handlers_old = """  const handleSignOff = () => {
    Swal.fire({
      title: 'Confirm Sign-off',
      text: 'Are you sure you want to digitally sign off this report?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Yes, Sign-off',
      cancelButtonText: 'Cancel'
    }).then((result) => {
      if (result.isConfirmed) {
        setSignedOff(true);
        Swal.fire({
          title: 'Success',
          text: 'Report signed off successfully.',
          icon: 'success',
          confirmButtonColor: '#061E8A'
        });
      }
    });
  };

  const handleDownloadPDF = () => {
    if (item.pdfUrl) {
      window.open(item.pdfUrl, '_blank');
    } else {
      Swal.fire({
        title: 'PDF Not Found',
        text: 'The PDF report is not available for this test yet.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
    }
  };

  const handleShare = () => {
    Swal.fire({
      title: 'Share Report',
      text: 'Secure sharing link has been copied to your clipboard.',
      icon: 'success',
      confirmButtonColor: '#061E8A'
    });
  };"""

handlers_new = """  const handleViewPDF = () => {
    if (item.pdfUrl) {
      setShowPdf(!showPdf);
    } else {
      Swal.fire({
        title: 'PDF Not Found',
        text: 'The PDF report is not available for this test yet.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
    }
  };"""
content = content.replace(handlers_old, handlers_new)

# 3. Update buttons
buttons_old = """          <button 
            onClick={handleDownloadPDF}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-55 transition-colors cursor-pointer outline-none"
          >
            <Download size={15} className="text-gray-500" />
            Download PDF
          </button>
          
          <button 
            onClick={handleShare}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-55 transition-colors cursor-pointer outline-none"
          >
            <Share2 size={15} className="text-gray-500" />
            Share
          </button>

          <button 
            onClick={handleSignOff}
            className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-lg text-[13px] font-bold transition-all shadow-md cursor-pointer outline-none
              ${signedOff 
                ? 'bg-green-600 hover:bg-green-700 text-white' 
                : 'bg-[#061E8A] hover:bg-[#0A2BA8] text-white'}`}
          >
            {signedOff ? (
              <>
                <CheckCircle2 size={15} />
                Signed-off
              </>
            ) : (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-white flex items-center justify-center">
                  <Check size={10} className="stroke-[3]" />
                </div>
                Sign-off Report
              </>
            )}
          </button>"""

buttons_new = """          <button 
            onClick={handleViewPDF}
            className="flex items-center gap-1.5 px-4.5 py-2.5 rounded-lg text-[13px] font-bold transition-all shadow-md cursor-pointer outline-none bg-[#061E8A] hover:bg-[#0A2BA8] text-white"
          >
            <FileText size={15} />
            {showPdf ? 'Hide Result' : 'View Result'}
          </button>"""
content = content.replace(buttons_old, buttons_new)

# 4. Insert iframe after diagnostic findings div
# We will just append it right before the last </div></div> (closing for main col and main wrapper)

iframe_code = """
          {showPdf && item.pdfUrl && (
            <div className="bg-white rounded-[1.25rem] border border-gray-200 p-6 shadow-sm mt-6">
              <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight mb-4 flex items-center gap-2">
                <FileText size={18} className="text-blue-600" />
                Laboratory PDF Report
              </h3>
              <div className="w-full h-[800px] border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                <iframe src={item.pdfUrl} className="w-full h-full" title="Lab Report PDF" />
              </div>
            </div>
          )}
"""

content = content.replace('          <div className="bg-white rounded-[1.25rem] border border-gray-200 p-6 shadow-sm relative overflow-hidden">', iframe_code + '          <div className="bg-white rounded-[1.25rem] border border-gray-200 p-6 shadow-sm relative overflow-hidden">')

with open('Frontend/src/features/doctor/pages/ReportDetails.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
