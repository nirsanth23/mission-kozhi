import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

old_get_url = """  const getCorrectPdfUrl = (url) => {
    if (!url) return '';
    // If it's already an API route, use it
    if (url.includes('/api/lab/reports/file')) return url;
    // Map standard /uploads/lab-reports/... path to backend API
    const filename = url.split('/').pop();
    return `/api/lab/reports/file/${filename}`;
  };"""

new_get_url = """  const getCorrectPdfUrl = (url) => {
    if (!url) return '';
    if (url.includes('/api/lab/reports/file')) return url;
    const cleanPath = url.replace('/lab-reports/', '').replace('/uploads/', '');
    return `/api/lab/reports/file/${cleanPath}`;
  };"""

content = content.replace(old_get_url, new_get_url)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
