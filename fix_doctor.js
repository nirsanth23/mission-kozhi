const fs = require('fs');
const filepath = 'Frontend/src/features/admin/pages/DoctorList.jsx';
let content = fs.readFileSync(filepath, 'utf8');

// Add useNavigate
content = content.replace(
  'import { Link } from "react-router-dom";',
  'import { Link, useNavigate } from "react-router-dom";'
);

// Add navigate hook to component
content = content.replace(
  'const DoctorList = () => {\n  const [doctors, setDoctors] = useState([]);',
  'const DoctorList = () => {\n  const navigate = useNavigate();\n  const [doctors, setDoctors] = useState([]);'
);

// Change Add Doctor button
content = content.replace(
  'onClick={() => setModal("add")}',
  'onClick={() => navigate("/admin/add-user?role=Doctor")}'
);

// Change Edit button
content = content.replace(
  'onClick={() => setModal(doc)}\n                          className="text-yellow-500 hover:text-yellow-600 transition-colors"',
  'onClick={() => navigate(`/admin/add-user?edit=${doc.id}&role=Doctor`)}\n                          className="text-yellow-500 hover:text-yellow-600 transition-colors"'
);

// Remove DoctorModal component definition (from Line 33 to 106)
// We'll regex it out
content = content.replace(/\/\/ ── Add \/ Edit Modal ──[\s\S]*?\/\/ ── Main DoctorList page ──/, '// ── Main DoctorList page ──');

// Remove modal state
content = content.replace(
  'const [modal, setModal] = useState(null); // null | "add" | { ...doctor }\n',
  ''
);

// Remove the modal renderer block
content = content.replace(/\{\/\* ── Add \/ Edit Modal ──[\s\S]*?\{\/\* ── Delete Confirmation ──/, '{/* ── Delete Confirmation ──');

// Update handleSaved to not try setting modal to null
content = content.replace(
  `  function handleSaved(saved, isEdit) {\n    setDoctors((prev) =>\n      isEdit ? prev.map((d) => (d.id === saved.id ? saved : d)) : [...prev, saved]\n    );\n    setModal(null);\n  }`,
  `  function handleSaved(saved, isEdit) {\n    setDoctors((prev) =>\n      isEdit ? prev.map((d) => (d.id === saved.id ? saved : d)) : [...prev, saved]\n    );\n  }`
);

fs.writeFileSync(filepath, content);
console.log("Fix applied!");
