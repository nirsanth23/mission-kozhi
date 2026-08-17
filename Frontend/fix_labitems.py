import re

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update imports
content = content.replace("import React, { useState } from 'react';", "import React, { useState, useEffect } from 'react';")

# 2. Remove ALL_TEST_REQUESTS mock array
content = re.sub(
    r"// .*?Complete Mock Data Registry.*?\nconst ALL_TEST_REQUESTS = \[\s*.*?\n\];\s*",
    "",
    content,
    flags=re.DOTALL
)

# 3. Add labItems state and fetch logic inside MedicalReports component
fetch_logic = """  const [labItems, setLabItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLabRequests = async () => {
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const response = await fetch('/api/doctor/lab-requests/items', { headers });
        if (response.ok) {
          const data = await response.json();
          // Transform items for the table
          const items = data.map(item => {
            const req = item.request || {};
            const patient = req.patient || {};
            let initials = '??';
            if (patient.fullName) {
              const parts = patient.fullName.split(' ');
              if (parts.length > 1) {
                initials = (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
              } else {
                initials = parts[0].substring(0, 2).toUpperCase();
              }
            }
            return {
              id: item.id,
              name: patient.fullName || 'Unknown Patient',
              initials: initials,
              testName: item.testName || 'Lab Test',
              dept: 'Laboratory',
              ref: item.internalTestCode || 'HMS-00',
              date: new Date(item.startedAt || req.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              time: new Date(item.startedAt || req.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
              status: item.status,
              emergency: item.emergency,
              startedAt: item.startedAt || req.createdAt,
              completedAt: item.completedAt,
              rawDate: new Date(item.startedAt || req.createdAt).getTime()
            };
          });
          items.sort((a, b) => b.rawDate - a.rawDate);
          setLabItems(items);
        }
      } catch (err) {
        console.error('Failed to fetch lab requests', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLabRequests();
  }, []);"""

content = re.sub(
    r"const MedicalReports = \(\) => \{\s*const navigate = useNavigate\(\);\s*const \[currentPage, setCurrentPage\] = useState\(1\);\s*const \[activeTab, setActiveTab\] = useState\('All'\);\s*const itemsPerPage = 5;\s*const mockTotalReports = 142;\s*const mockItemsPerPage = 10;\s*const totalPages = 15;\s*const pageIndex = \(currentPage - 1\) % 3;\s*",
    "const MedicalReports = () => {\n  const navigate = useNavigate();\n  const [currentPage, setCurrentPage] = useState(1);\n  const [activeTab, setActiveTab] = useState('All');\n  const itemsPerPage = 5;\n\n" + fetch_logic + "\n\n",
    content
)

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
