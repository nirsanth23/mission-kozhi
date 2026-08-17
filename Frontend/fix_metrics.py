import re

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add missing derived state variables for metrics
metrics_logic = """  const filteredReports = labItems.filter(item => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Emergency') return item.emergency === true;
    return item.status === activeTab;
  });

  const totalReports = filteredReports.length;
  const recentRequests = filteredReports.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(totalReports / itemsPerPage) || 1;

  const urgentReviewsCount = labItems.filter(item => item.emergency === true).length;
  const pendingRequestsCount = labItems.filter(item => item.status && item.status.toLowerCase() !== 'completed').length;
  
  let avgProcessTime = '0d:0h:0m';
  const completedItems = labItems.filter(item => item.status && item.status.toLowerCase() === 'completed' && item.completedAt && item.startedAt);
  if (completedItems.length > 0) {
    const totalMs = completedItems.reduce((acc, curr) => {
      return acc + (new Date(curr.completedAt).getTime() - new Date(curr.startedAt).getTime());
    }, 0);
    const avgMs = totalMs / completedItems.length;
    const days = Math.floor(avgMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((avgMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((avgMs % (1000 * 60 * 60)) / (1000 * 60));
    avgProcessTime = `${days}d:${hours}h:${minutes}m`;
  }"""

content = re.sub(
    r"  const filteredReports = labItems\.filter\(item => \{.*?\};\s*const totalReports = filteredReports\.length;\s*const recentRequests = filteredReports\.slice.*?;\s*const totalPages = Math\.ceil\(totalReports / itemsPerPage\) \|\| 1;",
    metrics_logic,
    content,
    flags=re.DOTALL
)

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
