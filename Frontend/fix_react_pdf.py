import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Imports
old_imports = """import { 
  ChevronLeft, 
  FileText, 
  AlertCircle, 
  Sparkles
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';"""

new_imports = """import { 
  ChevronLeft, 
  FileText, 
  AlertCircle, 
  Sparkles
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';
import { pdfjs, Document, Page } from 'react-pdf';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
"""

content = content.replace(old_imports, new_imports)

# 2. Add numPages state
old_state = """  const [showPdf, setShowPdf] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);"""

new_state = """  const [showPdf, setShowPdf] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  function onDocumentLoadSuccess({ numPages }) {
    setNumPages(numPages);
  }"""

content = content.replace(old_state, new_state)

# 3. Replace iframe with Document
old_iframe = """      {showPdf && item.pdfUrl && (
        <div className="w-full h-[800px] xl:h-[1000px] rounded-[1.25rem] overflow-hidden shadow-sm border border-gray-200 bg-gray-50">
          <iframe src={pdfBlobUrl ? `${pdfBlobUrl}#toolbar=0&navpanes=0&scrollbar=0` : ''} className="w-full h-full" title="Lab Report PDF" />
        </div>
      )}"""

new_iframe = """      {showPdf && item.pdfUrl && pdfBlobUrl && (
        <div className="w-full rounded-[1.25rem] overflow-hidden shadow-sm border border-gray-200 bg-white flex flex-col items-center py-6">
          <Document
            file={pdfBlobUrl}
            onLoadSuccess={onDocumentLoadSuccess}
            loading={<div className="p-10 font-bold text-gray-400">Loading PDF document...</div>}
            error={<div className="p-10 font-bold text-red-500">Failed to load PDF document.</div>}
          >
            {Array.from(new Array(numPages), (el, index) => (
              <div key={`page_${index + 1}`} className="mb-6 shadow-md border border-gray-200 last:mb-0">
                <Page
                  pageNumber={index + 1}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
              </div>
            ))}
          </Document>
        </div>
      )}"""

content = content.replace(old_iframe, new_iframe)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
