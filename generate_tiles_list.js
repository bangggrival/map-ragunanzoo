const fs = require('fs');
const path = require('path');

const publicTilesDir = path.join(__dirname, 'public', 'tiles');
const fileList = [];

function walk(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      walk(filePath);
    } else if (filePath.endsWith('.jpg')) {
      // get relative path for web
      const relative = filePath.replace(__dirname + path.sep + 'public', '').replace(/\\/g, '/');
      fileList.push(relative);
    }
  }
}

if (fs.existsSync(publicTilesDir)) {
  walk(publicTilesDir);
}

fs.writeFileSync(path.join(__dirname, 'public', 'tiles_list.json'), JSON.stringify(fileList));
console.log(`Generated tiles_list.json with ${fileList.length} tiles.`);
