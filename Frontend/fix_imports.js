const fs = require('fs');
const path = require('path');

const dirPath = path.join(__dirname, 'src', 'features', 'nurse', 'pages');

fs.readdirSync(dirPath).forEach(file => {
  if (file.endsWith('.jsx')) {
    const filePath = path.join(dirPath, file);
    let content = fs.readFileSync(filePath, 'utf8');

    // Replace the exact strings
    content = content.replace(/..\/..\/components\/layout\/NurseLayout/g, '../../component/layout/NurseLayout');
    content = content.replace(/..\/..\/components\/common\/Modal/g, '../../component/common/Modal');
    // For context, I created it at src/features/nurse/context, which is ../../context/NurseProfileContext.
    // The previous imports were likely ../../context/NurseProfileContext. No change needed for this one if they match.
    // But I'll just be explicit.
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
