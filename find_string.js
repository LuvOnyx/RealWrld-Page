import fs from 'fs';
import path from 'path';

const assetsDir = 'f:/Real-Wrld-Page/dist/assets';
const searchTerms = ['hero-banner', 'logo-icon'];

try {
  if (!fs.existsSync(assetsDir)) {
    console.error(`Directory not found: ${assetsDir}`);
    process.exit(1);
  }

  const files = fs.readdirSync(assetsDir);
  const jsFile = files.find(f => f.endsWith('.js'));

  if (!jsFile) {
    console.error('No JS file found in assets directory');
    process.exit(1);
  }

// ... inside try block
  let output = '';
  const log = (msg) => { console.log(msg); output += msg + '\n'; };

  const filePath = path.join(assetsDir, jsFile);
  log(`Reading file: ${filePath}`);
  
  const content = fs.readFileSync(filePath, 'utf8');
  log(`File size: ${content.length} characters`);

  searchTerms.forEach(term => {
    const index = content.indexOf(term);
    if (index !== -1) {
      log(`Found "${term}" at index ${index}`);
      const start = Math.max(0, index - 50);
      const end = Math.min(content.length, index + 50 + term.length);
      log(`Context: ...${content.slice(start, end)}...`);
    } else {
      log(`"${term}" NOT FOUND`);
    }
  });

  fs.writeFileSync('f:/Real-Wrld-Page/find_string_output.txt', output, 'utf8');

} catch (err) {
  console.error('Error:', err);
  fs.writeFileSync('f:/Real-Wrld-Page/find_string_output.txt', 'Error: ' + err, 'utf8');
}
