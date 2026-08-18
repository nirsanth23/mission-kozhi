import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove state showPdf
old_state = """  const [showPdf, setShowPdf] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);"""

new_state = """  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);"""

content = content.replace(old_state, new_state)

# 2. Replace handleViewPDF with a useEffect hook
old_handle = """  const handleViewPDF = async () => {
    if (item.pdfUrl) {
      if (!showPdf) {
        try {
          const response = await fetch(getCorrectPdfUrl(item.pdfUrl));
          if (response.ok) {
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setPdfBlobUrl(url);
            setShowPdf(true);
          } else {
            Swal.fire('Error', 'Failed to load PDF from server.', 'error');
          }
        } catch (error) {
          console.error(error);
          Swal.fire('Error', 'Could not load the PDF document.', 'error');
        }
      } else {
        setShowPdf(false);
      }
    } else {
      Swal.fire({
        title: 'PDF Not Found',
        text: 'The PDF report is not available for this test yet.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
    }
  };"""

new_handle = """  useEffect(() => {
    if (item && item.pdfUrl) {
      const fetchPdf = async () => {
        try {
          const response = await fetch(getCorrectPdfUrl(item.pdfUrl));
          if (response.ok) {
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setPdfBlobUrl(url);
          } else {
            console.error('Failed to load PDF');
          }
        } catch (error) {
          console.error('Could not load the PDF document:', error);
        }
      };
      fetchPdf();
    }
  }, [item]);"""

content = content.replace(old_handle, new_handle)

# 3. Remove the button from the UI
old_button = """          <div className="flex items-center gap-2.5 shrink-0 self-stretch md:self-auto justify-end">
            <button 
              onClick={handleViewPDF}
              className="flex items-center gap-1.5 px-4.5 py-2.5 rounded-lg text-[13px] font-bold transition-all shadow-md cursor-pointer outline-none bg-[#061E8A] hover:bg-[#0A2BA8] text-white"
            >
              <FileText size={15} />
              {showPdf ? 'Hide Result' : 'View Result'}
            </button>
          </div>"""

new_button = """          <div className="flex items-center gap-2.5 shrink-0 self-stretch md:self-auto justify-end">
            {/* Action buttons can go here if needed in future */}
          </div>"""

content = content.replace(old_button, new_button)

# 4. Remove showPdf from the condition rendering the Document
old_render = """      {showPdf && item.pdfUrl && pdfBlobUrl && ("""
new_render = """      {item.pdfUrl && pdfBlobUrl && ("""
content = content.replace(old_render, new_render)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
