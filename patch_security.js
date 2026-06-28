const fs = require('fs');
const file = 'Backend/src/main/java/com/hms/Backend/config/SecurityConfig.java';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /\/api\/patient-portal\/\*\*",/,
  '/api/patient-portal/**",\n                            "/api/appointment-management/**",'
);

fs.writeFileSync(file, content);
console.log("Patched SecurityConfig.java");
