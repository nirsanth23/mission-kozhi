import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Update handleViewPDF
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

new_handle = """  const getCorrectPdfUrl = (url) => {
    if (!url) return '';
    // If it's already an API route, use it
    if (url.includes('/api/lab/reports/file')) return url;
    // Map standard /uploads/lab-reports/... path to backend API
    const filename = url.split('/').pop();
    return `/api/lab/reports/file/${filename}`;
  };

  const handleViewPDF = () => {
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

content = content.replace(old_handle, new_handle)

# Update the iframe src
old_iframe = """<iframe src={item.pdfUrl} className="w-full h-full" title="Lab Report PDF" />"""
new_iframe = """<iframe src={getCorrectPdfUrl(item.pdfUrl)} className="w-full h-full" title="Lab Report PDF" />"""

content = content.replace(old_iframe, new_iframe)

# Clean up unused imports
old_imports = """import { 
  ChevronLeft, 
  Download, FileText, 
  Share2, 
  CheckCircle2, 
  AlertCircle, 
  Calendar, 
  Droplet, 
  Sparkles, 
  TrendingDown, 
  TrendingUp, 
  Check 
} from 'lucide-react';"""

new_imports = """import { 
  ChevronLeft, 
  FileText, 
  AlertCircle, 
  Sparkles
} from 'lucide-react';"""

content = content.replace(old_imports, new_imports)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
