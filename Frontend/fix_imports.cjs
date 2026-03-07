const fs = require('fs');
const path = require('path');

const dirPath = path.join(__dirname, 'src', 'features', 'nurse', 'pages');

fs.readdirSync(dirPath).forEach(file => {
  if (file.endsWith('.jsx')) {
    const filePath = path.join(dirPath, file);
    let content = fs.readFileSync(filePath, 'utf8');

    // Replace the exact strings. Note that the original imports used "../../" which goes up to "src/features"
    content = content.replace(/\.\.\/\.\.\/components\/layout\/NurseLayout/g, '../component/layout/NurseLayout');
    content = content.replace(/\.\.\/\.\.\/components\/common\/Modal/g, '../component/common/Modal');
    content = content.replace(/\.\.\/\.\.\/context\/NurseProfileContext/g, '../context/NurseProfileContext');

    // Also fixing any potential Single dot issues just in case
    // Though usually it's EXACTLY what we grep searched for. Let's see.
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
