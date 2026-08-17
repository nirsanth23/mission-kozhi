import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ChevronLeft, 
  FileText, 
  AlertCircle, 
  Sparkles
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';
import { pdfjs, Document, Page } from 'react-pdf';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;


const ReportDetails = () => {
  const navigate = useNavigate();
  const { reportId } = useParams();
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  function onDocumentLoadSuccess({ numPages }) {
    setNumPages(numPages);
  }

  
  const getCorrectPdfUrl = (url) => {
    if (!url) return '';
    if (url.includes('/api/lab/reports/file')) return url;
    const cleanPath = url.replace('/lab-reports/', '').replace('/uploads/', '');
    return `/api/lab/reports/file/${cleanPath}`;
  };

  useEffect(() => {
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
  }, [item]);

  useEffect(() => {
    const fetchItem = async () => {
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const response = await fetch(`/api/doctor/lab-requests/items/${reportId}`, { headers });
        if (response.ok) {
          const data = await response.json();
          setItem(data);
        }
      } catch (err) {
        console.error('Failed to fetch item', err);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [reportId]);

  if (loading) {
    return <div className="p-10 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#061E8A]"></div></div>;
  }

  if (!item) {
    return <div className="p-10 text-center text-gray-500 font-bold">Report not found.</div>;
  }

  const patientName = item.patientName || 'Unknown Patient';
  const testName = item.testName || 'Unknown Test';
  const status = item.status || 'PENDING';
  const isCompleted = status.toLowerCase() === 'completed';
  const isUrgent = status.toLowerCase() === 'urgent';

  
  


  return (
    <div className="flex flex-col gap-6 pb-10">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/doctor/reports')}
          className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-555 hover:text-[#061E8A] hover:bg-gray-50 cursor-pointer outline-none shrink-0"
        >
          <ChevronLeft size={16} />
        </button>
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
          Report Details
        </h1>
      </div>

      <div className="bg-white rounded-[1.25rem] border border-gray-200 p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full flex items-center justify-center font-bold text-[22px] border border-gray-150 bg-[#EAF6FF] text-[#061E8A]">
              {patientName.split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase()}
            </div>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-[20px] font-extrabold text-gray-900 tracking-tight leading-none">
                {patientName}
              </h2>
              <span className="bg-[#EFF6FF] text-[#061E8A] border border-[#DBEAFE] text-[10px] font-bold px-2 py-0.5 rounded">
                #{item.patientCode || 'PAT-UNK'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-500 text-[13px] font-semibold mt-2.5">
              <span>{item.patientCode || '--'}</span>
            </div>
          </div>
        </div>

        
      </div>

      <div className="flex flex-col xl:flex-row gap-6">
        <div className="flex-1 flex flex-col gap-6">
          <div className="bg-white rounded-[1.25rem] border border-gray-200 p-6 shadow-sm">
            <div className="flex justify-between items-start mb-6">
              <div className="flex flex-col">
                <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight">
                  {testName}
                </h3>
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase border mt-2
                  ${isUrgent 
                    ? 'bg-red-50 text-red-600 border-red-100' 
                    : isCompleted
                      ? 'bg-green-50 text-green-600 border-green-150'
                      : 'bg-blue-50 text-blue-600 border-blue-150'}`}
                >
                  {status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-1">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Request Date</span>
                <span className="text-[13.5px] font-bold text-gray-800 mt-1 block">{item.startedAt ? new Date(item.startedAt).toLocaleString() : '--'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Laboratory ID</span>
                <span className="text-[13.5px] font-bold text-gray-800 mt-1 block">{item.testCode || '--'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Completed Date</span>
                <span className="text-[13.5px] font-bold text-gray-800 mt-1 block">{item.completedAt ? new Date(item.completedAt).toLocaleString() : '--'}</span>
              </div>
            </div>
          </div>




        </div>
      </div>

      {item.pdfUrl && pdfBlobUrl && (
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
      )}
    </div>
  );
};

export default ReportDetails;
