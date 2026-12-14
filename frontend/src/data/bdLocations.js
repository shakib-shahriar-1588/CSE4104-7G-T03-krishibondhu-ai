const fs = require('fs');
const path = require('path');

const BASE = 'https://raw.githubusercontent.com/ProgrammerHasan/bangladesh-geocode/main';

async function fetchJson(file) {
  const res = await fetch(`${BASE}/${file}`);
  return res.json();
}

(async () => {
  const [districts, upazilas, unions] = await Promise.all([
    fetchJson('districts.json'),
    fetchJson('upazilas.json'),
    fetchJson('unions.json'),
  ]);

  const districtMap = new Map(districts.map(d => [d.id, d.name]));

  // Build "Upazila, District" entries
  const upazilaEntries = upazilas.map(u => {
    const districtName = districtMap.get(u.district_id) || '';
    return districtName ? `${u.name}, ${districtName}` : u.name;
  });

  // Build "Union, Upazila, District" entries (unions often cover village names)
  const upazilaMap = new Map(upazilas.map(u => [u.id, u.name]));
  const unionEntries = unions.map(un => {
    const upazilaName = upazilaMap.get(un.upazila_id) || '';
    return upazilaName ? `${un.name}, ${upazilaName}` : un.name;
  });

  const allLocations = [...new Set([...upazilaEntries, ...unionEntries])];

  const outPath = path.join(__dirname, '..', 'frontend', 'src', 'data', 'bdLocations.js');
  const content = `// Auto-generated on ${new Date().toISOString()}\nexport const bdLocations = ${JSON.stringify(allLocations, null, 2)};\n`;

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content);
  console.log(`Generated ${allLocations.length} locations → ${outPath}`);
})();