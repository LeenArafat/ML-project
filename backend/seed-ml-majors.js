const fs = require('fs');
const path = require('path');
const db = require('./models');
async function run(){
  const names = JSON.parse(fs.readFileSync(path.join(__dirname,'ml-major-names.json'),'utf8'));
  await db.sequelize.authenticate();
  await db.sequelize.transaction(async transaction=>{
    const existing = await db.major.findAll({attributes:['majorName'],transaction});
    const known = new Set(existing.map(x=>x.majorName));
    const missing = names.filter(x=>!known.has(x));
    if(!missing.length){console.log('All catalog names already exist.');return;}
    const [faculty] = await db.faculty.findOrCreate({where:{facultyName:'دليل التخصصات - الكلية غير موثقة'},transaction});
    for(const majorName of missing){
      await db.major.findOrCreate({where:{majorName},defaults:{facultyID:faculty.facultyID,acceptedBranches:[],acceptanceGrade:null,creditHours:null,costPerHour:null,studyPlanURL:null},transaction});
    }
    console.log('Catalog entries added:',missing.length);
  });
  console.log('Total majors:',await db.major.count());
}
run().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>db.sequelize.close());
