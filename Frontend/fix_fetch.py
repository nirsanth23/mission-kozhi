import os

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

old_fetch = """        const response = await fetch('/api/doctor/lab-requests/items', { headers });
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
          });"""

new_fetch = """        const response = await fetch('/api/doctor/lab-requests', { headers });
        if (response.ok) {
          const data = await response.json();
          // Transform items for the table
          const items = [];
          data.forEach(req => {
            if (req.items && req.items.length > 0) {
              req.items.forEach(item => {
                let initials = '??';
                const pName = req.patientName || 'Unknown Patient';
                const parts = pName.split(' ');
                if (parts.length > 1) {
                  initials = (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
                } else if (parts[0].length > 1) {
                  initials = parts[0].substring(0, 2).toUpperCase();
                }
                items.push({
                  id: item.id,
                  name: pName,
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
                });
              });
            }
          });"""

content = content.replace(old_fetch, new_fetch)
with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
