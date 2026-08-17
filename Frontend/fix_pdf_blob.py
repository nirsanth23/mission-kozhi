import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add state for pdfBlobUrl
old_state = """  const [showPdf, setShowPdf] = useState(false);
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);"""

new_state = """  const [showPdf, setShowPdf] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);"""

content = content.replace(old_state, new_state)

# 2. Update handleViewPDF
old_handle = """  const handleViewPDF = () => {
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

new_handle = """  const handleViewPDF = async () => {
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

content = content.replace(old_handle, new_handle)

# 3. Update the iframe src
old_iframe = """<iframe src={getCorrectPdfUrl(item.pdfUrl)} className="w-full h-full" title="Lab Report PDF" />"""
new_iframe = """<iframe src={pdfBlobUrl || ''} className="w-full h-full" title="Lab Report PDF" />"""

content = content.replace(old_iframe, new_iframe)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
