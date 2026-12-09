const fs = require('fs');
const path = require('path');
const db = './server/data.json';
const raw = JSON.parse(fs.readFileSync(db));
const store = Array.isArray(raw) ? { users: [], families: raw } : raw;
const data = store.families;

const newFam = {
  id: 'test-id',
  child: 'Test Child',
  age: 5,
  parent: "Жаңа отбасы",
  role: "ата-ана",
  doctorId: '2948f096-bffb-4b80-a767-361c595add4c',
  lessons: [],
  messages: [{ from: "doctor", body: "Қош келдіңіз!", at: new Date().toISOString() }],
  reports: [],
  voice: ""
};

data.push(newFam);
fs.writeFileSync(db + '.test', JSON.stringify(store, null, 2));
console.log("Success! Family added to store.families and saved.");
const reloaded = JSON.parse(fs.readFileSync(db + '.test'));
const found = reloaded.families.find(f => f.id === 'test-id');
if (found) console.log("Verified: Family exists in saved file.");
else console.log("Error: Family NOT found in saved file.");
fs.unlinkSync(db + '.test');
