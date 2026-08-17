import re

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace ALL_TEST_REQUESTS.slice with correct labItems filter logic
filter_logic = """  const filteredReports = labItems.filter(item => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Emergency') return item.emergency === true;
    return item.status === activeTab;
  });

  const totalReports = filteredReports.length;
  const recentRequests = filteredReports.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(totalReports / itemsPerPage) || 1;

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };"""

content = re.sub(
    r"const recentRequests = ALL_TEST_REQUESTS\.slice\(.*?;\s*const handlePrevPage = \(\) => \{\s*if \(currentPage > 1\) setCurrentPage\(currentPage - 1\);\s*\};\s*const handleNextPage = \(\) => \{\s*if \(currentPage < totalPages\) setCurrentPage\(currentPage \+ 1\);\s*\};",
    filter_logic,
    content,
    flags=re.DOTALL
)

# Also remove pageIndex if it exists
content = re.sub(r"const pageIndex = \(currentPage - 1\) % 3;\s*", "", content)

# Remove mockTotalReports and mockItemsPerPage and totalPages from initial definitions
content = re.sub(r"const mockTotalReports = 142;\s*const mockItemsPerPage = 10;\s*const totalPages = 15;\s*", "", content)

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
