# Bousalaty — Major Data Import Package

## Contents
- `najah_majors_2026_2027.json` — source data for 129 majors.
- `najah_majors_2026_2027.csv` — spreadsheet copy of the same source data.
- `backend/scripts/importNajahMajors.cjs` — safe preview/import script.

## Install into the local project
1. Extract the ZIP into the Bousalaty project root (the folder containing `backend` and `frontend`).
2. If Windows asks whether to merge folders, allow it. The package only adds the script under `backend/scripts`.
3. Open PowerShell in the project root.

## Step 1 — preview only (no database changes)
```powershell
cd backend
node .\scripts\importNajahMajors.cjs
```
The script writes `najah_import_preview.csv` in the project root and reports matched/unmatched majors.

## Step 2 — apply after checking preview
Only if it reports exactly 129 matched and 0 unmatched:
```powershell
node .\scripts\importNajahMajors.cjs --apply
```
The script creates a `majors_backup_YYYYMMDDHHMMSS` table before updating, and uses a transaction.

## Data rules
- Admission grade: imports only the value listed in the 2026/2027 source file. If no published value exists, it remains NULL.
- Credit hours: uses the 2026/2027 guide value when present; for the few plan-only entries, falls back to the value in the supplied catalog. Conflicts are listed in the audit CSV.
- Study plan: imports the official university study-plan URL.
- Tuition: remains NULL because the supplied source does not contain verified current official tuition prices. Unofficial figures are not written into a field that appears authoritative.

The script does not change `majorID`, `majorName`, `facultyID`, `acceptedBranches`, `adminID`, student records, or relationships.
