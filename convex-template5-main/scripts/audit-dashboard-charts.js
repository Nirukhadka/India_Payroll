const fs = require('fs');

const path = 'C:/Users/nirma/Downloads/Indian_payroll_system/convex-template5-main/apps/app/src/app/[locale]/(admin)/admin/admin-dashboard-view.tsx';
const content = fs.readFileSync(path, 'utf8');

const regex = /<div className="[^"]*text-\[#0d6efd\][^"]*">\s*([^<]+)\s*<\/div>/g;
let match;
const titles = [];
while ((match = regex.exec(content)) !== null) {
  titles.push(match[1].trim());
}

console.log('Total dashlets found:', titles.length);
titles.forEach((t, i) => console.log(`${i + 1}. ${t}`));
