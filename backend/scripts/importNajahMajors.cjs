'use strict';

const fs = require('fs');
const path = require('path');
const db = require('../models');

function normalizeArabic(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[ـ]/g, '')
    .replace(/[ًٌٍَُِّْ]/g, '')
    .replace(/[،,:؛\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

function writeCsv(filePath, rows) {
  const headers = [
    'majorID', 'database_major_name', 'source_major_name', 'faculty',
    'admission_min_percent', 'admission_status',
    'credit_hours_to_import', 'credit_hours_status',
    'guide_2026_27_credit_hours', 'online_study_plan_credit_hours',
    'study_plan_url', 'tuition_per_credit', 'tuition_currency',
    'tuition_status', 'unverified_fee_reference', 'notes', 'match_status'
  ];
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map(h => csvEscape(row[h])).join(','));
  }
  fs.writeFileSync(filePath, '\uFEFF' + lines.join('\r\n'), 'utf8');
}

async function main() {
  const root = path.resolve(__dirname, '..', '..');
  const jsonPath = path.join(root, 'najah_majors_2026_2027.json');
  const previewPath = path.join(root, 'najah_import_preview.csv');
  const apply = process.argv.includes('--apply');

  if (!fs.existsSync(jsonPath)) {
    throw new Error(
      `Missing ${jsonPath}. Copy najah_majors_2026_2027.json into the project root.`
    );
  }

  const source = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  if (!Array.isArray(source) || source.length !== 129) {
    throw new Error(`Expected 129 source majors; found ${Array.isArray(source) ? source.length : 'invalid JSON'}.`);
  }

  await db.sequelize.authenticate();

  const [dbMajors] = await db.sequelize.query(`
    SELECT majorID, majorName, facultyID, acceptanceGrade, creditHours, costPerHour, studyPlanURL
    FROM majors
    ORDER BY majorID
  `);

  const sourceNames = new Set();
  for (const item of source) {
    const key = normalizeArabic(item.university_major);
    if (!key || sourceNames.has(key)) {
      throw new Error(`Duplicate or empty source major name: ${item.university_major}`);
    }
    sourceNames.add(key);
  }

  const dbByName = new Map();
  for (const item of dbMajors) {
    const key = normalizeArabic(item.majorName);
    if (dbByName.has(key)) {
      throw new Error(`Duplicate normalized database major name: ${item.majorName}`);
    }
    dbByName.set(key, item);
  }

  const audit = [];
  const updates = [];
  const usedIds = new Set();

  for (const item of source) {
    const dbRow = dbByName.get(normalizeArabic(item.university_major));
    const hours = item.guide_2026_27_credit_hours ?? item.credit_hours ?? null;
    const grade = item.admission_min_percent ?? null;
    const plan = item.study_plan_url ?? null;

    const row = {
      majorID: dbRow?.majorID ?? '',
      database_major_name: dbRow?.majorName ?? '',
      source_major_name: item.university_major,
      faculty: item.faculty,
      admission_min_percent: grade,
      admission_status: item.admission_status,
      credit_hours_to_import: hours,
      credit_hours_status: item.credit_hours_status,
      guide_2026_27_credit_hours: item.guide_2026_27_credit_hours,
      online_study_plan_credit_hours: item.online_study_plan_credit_hours,
      study_plan_url: plan,
      tuition_per_credit: item.tuition_per_credit,
      tuition_currency: item.tuition_currency,
      tuition_status: item.tuition_status,
      unverified_fee_reference: item.unverified_fee_reference,
      notes: item.notes,
      match_status: dbRow ? 'MATCHED' : 'UNMATCHED'
    };
    audit.push(row);

    if (!dbRow) continue;
    if (usedIds.has(dbRow.majorID)) {
      throw new Error(`Multiple source records matched majorID ${dbRow.majorID}.`);
    }
    usedIds.add(dbRow.majorID);

    if (!Number.isInteger(hours) || hours <= 0) {
      throw new Error(`Invalid credit hours for ${item.university_major}: ${hours}`);
    }
    if (!plan || !/^https?:\/\//i.test(plan)) {
      throw new Error(`Invalid study plan URL for ${item.university_major}`);
    }
    if (grade !== null && (typeof grade !== 'number' || grade < 0 || grade > 100)) {
      throw new Error(`Invalid admission grade for ${item.university_major}: ${grade}`);
    }

    updates.push({
      majorID: dbRow.majorID,
      majorName: dbRow.majorName,
      acceptanceGrade: grade,
      creditHours: hours,
      studyPlanURL: plan
    });
  }

  writeCsv(previewPath, audit);

  const unmatched = audit.filter(x => x.match_status === 'UNMATCHED');
  const conflicts = source.filter(x => String(x.credit_hours_status || '').includes('conflict')).length;
  const missingAdmission = source.filter(x => x.admission_min_percent == null).length;
  const missingOfficialFees = source.filter(x => x.tuition_per_credit == null).length;
  const guideFallbacks = source.filter(x => x.guide_2026_27_credit_hours == null && x.credit_hours != null).length;

  console.log('\n========== BOUSALATY MAJOR IMPORT PREVIEW ==========');
  console.log(`Database majors: ${dbMajors.length}`);
  console.log(`Source majors: ${source.length}`);
  console.log(`Matched: ${updates.length}`);
  console.log(`Unmatched: ${unmatched.length}`);
  console.log(`Admission grade not published: ${missingAdmission}`);
  console.log(`Credit-hour guide/plan conflicts flagged in source: ${conflicts}`);
  console.log(`Rows using plan-only hours because guide hours are absent: ${guideFallbacks}`);
  console.log(`Official tuition values available: ${source.length - missingOfficialFees}`);
  console.log(`Official tuition values missing: ${missingOfficialFees}`);
  console.log(`Preview report: ${previewPath}`);

  if (unmatched.length) {
    console.log('\nUNMATCHED MAJORS:');
    for (const x of unmatched) console.log(` - ${x.source_major_name}`);
  }

  if (!apply) {
    console.log('\nDRY RUN ONLY: no database rows were changed.');
    console.log('After reviewing the report, run with --apply to update.');
    return;
  }

  if (dbMajors.length !== 129 || updates.length !== 129 || unmatched.length !== 0) {
    throw new Error('Safety stop: expected exactly 129 database matches. No changes were made.');
  }

  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const backupTable = `majors_backup_${stamp}`;

  await db.sequelize.query(`CREATE TABLE \`${backupTable}\` LIKE \`majors\``);
  await db.sequelize.query(`INSERT INTO \`${backupTable}\` SELECT * FROM \`majors\``);
  console.log(`\nBackup created: ${backupTable}`);

  const transaction = await db.sequelize.transaction();
  try {
    for (const row of updates) {
      await db.sequelize.query(`
        UPDATE majors
        SET acceptanceGrade = :acceptanceGrade,
            creditHours = :creditHours,
            studyPlanURL = :studyPlanURL,
            updatedAt = NOW()
        WHERE majorID = :majorID
      `, {
        replacements: row,
        transaction
      });
    }

    const [check] = await db.sequelize.query(`
      SELECT
        COUNT(*) AS total,
        SUM(creditHours IS NULL) AS missing_hours,
        SUM(studyPlanURL IS NULL OR studyPlanURL = '') AS missing_plans
      FROM majors
    `, { transaction });

    if (Number(check[0].total) !== 129 ||
        Number(check[0].missing_hours) !== 0 ||
        Number(check[0].missing_plans) !== 0) {
      throw new Error('Post-update validation failed.');
    }

    await transaction.commit();
    console.log('\nIMPORT SUCCESSFUL: 129 majors updated.');
    console.log('Acceptance grades without an official published value remain NULL.');
    console.log('Tuition remains NULL because no current official fee was verified; do not treat unofficial web figures as university fees.');
    console.log('Existing IDs, faculty links, accepted branches, admin links and student-major relations were preserved.');
  } catch (error) {
    await transaction.rollback();
    console.error('\nIMPORT FAILED. Transaction rolled back.', error.message);
    throw error;
  }
}

main()
  .catch(error => {
    console.error('\nERROR:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try { await db.sequelize.close(); } catch (_) {}
  });
