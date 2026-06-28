const fs = require('fs');
const file = 'Frontend/src/features/receiptionist/pages/RescheduleCancel.jsx';
let content = fs.readFileSync(file, 'utf8');

// Remove toggle from Cancel Card
content = content.replace(/\{?\/\*\s*Notify Patient toggle\s*\*\/\}?[\s\S]*?<\/div>\s*<\/div>/g, '');

// Remove patient will be notified text from Reschedule
content = content.replace(/<div className="flex items-center justify-center gap-\[6px\] mt-2">[\s\S]*?Patient will be notified after rescheduling.[\s\S]*?<\/div>/g, '');

// Remove patient will be notified text from Cancel
content = content.replace(/<div className="flex items-center justify-center gap-\[6px\] mt-2">[\s\S]*?Patient will be notified after cancellation.[\s\S]*?<\/div>/g, '');

// Remove footer Send Notification Row
content = content.replace(/\{?\/\*\s*Footer Send Notification Row\s*\*\/\}?[\s\S]*?\{appointment && \([\s\S]*?\}\)/, '');

fs.writeFileSync(file, content);
console.log("Replaced Notify Patient sections.");
