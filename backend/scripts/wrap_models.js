const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, '..', 'models');
const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));

const collectionMap = {
  AIPrediction: 'aipredictions',
  Application: 'applications',
  Attendance: 'attendances',
  ChatMessage: 'chatmessages',
  Company: 'companies',
  Course: 'courses',
  Department: 'departments',
  Faculty: 'faculties',
  Fee: 'fees',
  Mark: 'marks',
  Notification: 'notifications',
  Payment: 'payments',
  PlacementDrive: 'placementdrives',
  Student: 'students',
  Subject: 'subjects',
  Timetable: 'timetables',
  User: 'users'
};

for (const file of files) {
  const filePath = path.join(modelsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Find module.exports = mongoose.model('Name', schema);
  const regex = /module\.exports\s*=\s*mongoose\.model\(['"]([a-zA-Z0-9_]+)['"],\s*([a-zA-Z0-9_]+)\);?/;
  const match = content.match(regex);

  if (match) {
    const modelName = match[1];
    const schemaVar = match[2];
    const colName = collectionMap[modelName] || (modelName.toLowerCase() + 's');

    const replacement = `const { createModelProxy } = require('../config/modelsRegistry');\nmodule.exports = createModelProxy('${modelName}', '${colName}', mongoose.model('${modelName}', ${schemaVar}));`;
    content = content.replace(match[0], replacement);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`[WRAPPED] ${file} -> createModelProxy('${modelName}', '${colName}')`);
  } else {
    console.log(`[ALREADY WRAPPED OR NO MATCH] ${file}`);
  }
}
