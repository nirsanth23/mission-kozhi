import re
import sys

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Imports
content = re.sub(
    r"import Swal from '\.\./utils/DoctorSwal';",
    "import Swal from '../utils/DoctorSwal';\nimport { generatePagination } from '../../../utils/pagination';",
    content
)

# 2. State & Pagination Setup
content = re.sub(
    r"const \[currentPage, setCurrentPage\] = useState\(1\);\r?\n\s*const itemsPerPage = 4;",
    "const [currentPage, setCurrentPage] = useState(1);\n  const [activeTab, setActiveTab] = useState('All');\n  const itemsPerPage = 5;",
    content
)

# 3. Fetch Mapping Update
fetch_replacement = '''                  date: new Date(item.startedAt || req.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                  time: new Date(item.startedAt || req.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
                  status: item.status,
                  emergency: item.emergency,
                  startedAt: item.startedAt || req.createdAt,
                  completedAt: item.completedAt,
                  rawDate: new Date(item.startedAt || req.createdAt).getTime()'''
content = re.sub(
    r"date: new Date.*?rawDate: new Date.*?\.getTime\(\)\r?\n",
    fetch_replacement + "\n",
    content,
    flags=re.DOTALL
)

# 4. Computed Metrics & Derived State
metrics_replacement = '''  const filteredReports = labItems.filter(item => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Emergency') return item.emergency === true;
    if (activeTab === 'Completed') return item.status.toLowerCase() === 'completed';
    if (activeTab === 'Pending') return item.status.toLowerCase() !== 'completed';
    return true;
  });

  const totalReports = filteredReports.length;
  const totalPages = Math.ceil(totalReports / itemsPerPage) || 1;
  const recentRequests = filteredReports.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const urgentReviewsCount = labItems.filter(item => item.status.toLowerCase() === 'completed' && item.emergency).length;
  const pendingRequestsCount = labItems.filter(item => item.status.toLowerCase() !== 'completed').length;
  
  let avgProcessTime = '0d:0h:0m';
  const completedItems = labItems.filter(item => item.status.toLowerCase() === 'completed' && item.completedAt && item.startedAt);
  if (completedItems.length > 0) {
    const totalDiff = completedItems.reduce((acc, curr) => {
      return acc + (new Date(curr.completedAt).getTime() - new Date(curr.startedAt).getTime());
    }, 0);
    const avgMs = totalDiff / completedItems.length;
    const days = Math.floor(avgMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((avgMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((avgMs % (1000 * 60 * 60)) / (1000 * 60));
    avgProcessTime = ${days}d:h:m;
  }'''
content = re.sub(
    r"  const totalReports = labItems\.length;.*?const recentRequests = labItems\.slice.*?itemsPerPage\);",
    metrics_replacement,
    content,
    flags=re.DOTALL
)

# 5. Remove getPageNumbers
content = re.sub(
    r"  const getPageNumbers = \(\) => \{.*?\};\r?\n",
    "",
    content,
    flags=re.DOTALL
)

# 6. Replace Subtitle & Dashboard Cards Block
content = re.sub(
    r"Diagnostic results and AI-powered pathology screening",
    "Diagnosis and lab test results",
    content
)

cards_replacement = '''      {/* ================= METRICS ROW ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Requests */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-[13.5px] font-bold text-[#4B5563]">Total Requests</span>
            <div className="text-[#061E8A]">
              <FileText size={18} />
            </div>
          </div>
          <div className="flex items-center gap-2.5 mt-2">
            <span className="text-[28px] font-extrabold text-[#111827] leading-none">{labItems.length}</span>
          </div>
        </div>

        {/* Urgent Review Count */}
        <div className="bg-[#FFF1F1] rounded-2xl p-5 border border-[#FECACA] flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[13.5px] font-bold text-gray-700">Urgent Review Count</span>
            <div className="text-red-500">
              <AlertCircle size={18} />
            </div>
          </div>
          <div className="flex items-center gap-2.5 mt-1">
            <span className="text-[28px] font-extrabold text-red-600 leading-none">{urgentReviewsCount}</span>
            <span className="text-[9.5px] font-black text-white bg-red-650 px-2 py-0.5 rounded-sm uppercase tracking-wide">
              High Priority
            </span>
          </div>
        </div>

        {/* Pending Requests */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[13.5px] font-bold text-[#4B5563]">Pending Requests</span>
            <div className="text-blue-500">
              <Clock size={18} />
            </div>
          </div>
          <div className="flex items-center gap-2.5 mt-2">
            <span className="text-[28px] font-extrabold text-[#111827] leading-none">{pendingRequestsCount}</span>
          </div>
        </div>

        {/* Avg Process Time */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[13.5px] font-bold text-[#4B5563]">Avg Process Time</span>
            <div className="text-green-500">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-[24px] font-extrabold text-[#111827] leading-none">{avgProcessTime}</span>
          </div>
        </div>
      </div>'''

content = re.sub(
    r"\{\/\* ================= METRICS ROW ================= \*\/\}.*?\{\/\* ================= MIDDLE SECTION",
    cards_replacement + "\n\n      {/* ================= MIDDLE SECTION",
    content,
    flags=re.DOTALL
)

# 7. Replace Table Header (Filters)
header_replacement = '''          {/* Header bar */}
          <div className="p-5 px-6 flex justify-between items-center border-b border-gray-150 bg-white">
            <h3 className="text-[16px] font-extrabold text-gray-950 tracking-tight">
              Recent Test Requests
            </h3>
            
            <div className="flex items-center gap-1 bg-gray-50 border border-gray-150 rounded-xl p-1 shrink-0">
              {['All', 'Emergency', 'Completed', 'Pending'].map((tab) => {
                const isActive = activeTab === tab;
                let count = 0;
                if (tab === 'All') count = labItems.length;
                else if (tab === 'Emergency') count = labItems.filter(item => item.emergency === true).length;
                else if (tab === 'Completed') count = labItems.filter(item => item.status.toLowerCase() === 'completed').length;
                else if (tab === 'Pending') count = labItems.filter(item => item.status.toLowerCase() !== 'completed').length;
                
                return (
                  <button
                    key={tab}
                    onClick={() => { setActiveTab(tab); setCurrentPage(1); }}
                    className={px-4 py-2 rounded-lg font-bold text-[12px] transition-all cursor-pointer }
                  >
                    {tab} ({count})
                  </button>
                );
              })}
            </div>
          </div>'''

content = re.sub(
    r"\{\/\* Header bar \*\/\}.*?<\/h3>\r?\n\s*<\/div>",
    header_replacement,
    content,
    flags=re.DOTALL
)

# 8. Empty state logic in table body
body_replacement = '''              <tbody className="divide-y divide-gray-100">
                {recentRequests.length > 0 ? (
                  recentRequests.map((req) => (
                    <tr 
                      key={req.id} 
                      onClick={() => navigate(/doctor/reports/)}
                      className="text-[13px] text-gray-600 hover:bg-gray-55/50 transition-colors cursor-pointer"
                    >
                      
                      {/* Patient Identity */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {req.image ? (
                            <img src={req.image} alt={req.name} className="w-9 h-9 rounded-full object-cover shrink-0 border border-gray-100" />
                          ) : (
                            <div className={w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12.5px] shrink-0 }>
                              {req.initials}
                            </div>
                          )}
                          <div>
                            <div className="font-extrabold text-gray-900 text-[13.5px] leading-tight">{req.name}</div>
                            <div className="text-[11px] text-gray-400 font-medium mt-0.5">ID: #{req.id}</div>
                          </div>
                        </div>
                      </td>

                      {/* Test Specs */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="font-bold text-gray-900 text-[13.5px] leading-tight">{req.testName}</div>
                        <div className="text-[11px] text-[#061E8A] font-bold mt-0.5">{req.dept}</div>
                      </td>

                      {/* Request Date/Time */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="font-bold text-gray-900 text-[13px] leading-tight">{req.date}</div>
                        <div className="text-[11px] text-gray-400 font-medium mt-0.5">{req.time}</div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6 text-center whitespace-nowrap">
                        {renderStatusBadge(req.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 justify-center">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(/doctor/reports/);
                            }}
                            className="bg-[#EFF6FF] text-[#061E8A] hover:bg-blue-100 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-xs outline-none cursor-pointer border border-[#DBEAFE]/50"
                          >
                            Review
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(/doctor/reports/);
                            }}
                            className="text-gray-400 hover:text-gray-700 outline-none cursor-pointer p-1 rounded hover:bg-gray-100"
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-12 text-gray-400 italic font-medium">
                      No test requests match the selected filter.
                    </td>
                  </tr>
                )}
              </tbody>'''

content = re.sub(
    r'<tbody className="divide-y divide-gray-100">.*?<\/tbody>',
    body_replacement,
    content,
    flags=re.DOTALL
)

# 9. Fix Pagination mapping
pagination_replacement = '''          {/* Pagination Footer */}
          <div className="p-4 px-6 border-t border-gray-150 bg-[#FCFCFD] flex items-center justify-between">
            <div className="text-[12.5px] text-gray-400 font-bold">
              Showing {totalReports > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} - {Math.min(currentPage * itemsPerPage, totalReports)} of {totalReports} results
            </div>

            <div className="flex items-center gap-1.5">
              <button 
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center transition-colors outline-none cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>

              {generatePagination(currentPage, totalPages).map((page, idx) => {
                if (page === '...') {
                  return (
                    <span key={dots-} className="w-7 h-7 flex items-center justify-center text-gray-400 text-[12px] font-bold">
                      ...
                    </span>
                  );
                }
                return (
                  <button
                    key={page-}
                    onClick={() => setCurrentPage(page)}
                    className={w-7 h-7 rounded-lg text-[12px] font-bold transition-colors outline-none cursor-pointer
                      }
                  >
                    {page}
                  </button>
                );
              })}

              <button 
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center transition-colors outline-none cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>'''

content = re.sub(
    r"\{\/\* Pagination Footer \*\/\}.*?<\/div>\r?\n\s*<\/div>\r?\n\s*<\/div>",
    pagination_replacement + "\n\n        </div>\n\n      </div>",
    content,
    flags=re.DOTALL
)

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
