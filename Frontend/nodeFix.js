const fs = require('fs');
const file = 'Frontend/src/features/doctor/pages/MedicalReports.jsx';
let data = fs.readFileSync(file, 'utf8');

data = data.replace(/key=\{dots-\}/g, 'key={`dots-${idx}`}');
data = data.replace(/key=\{page-\}/g, 'key={`page-${page}`}');

fs.writeFileSync(file, data);
