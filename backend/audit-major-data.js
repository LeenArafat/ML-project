const fs = require("fs");
const path = require("path");
const db = require("./models");

function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++) {
        const c = text[i];

        if (quoted) {
            if (c === '"' && text[i + 1] === '"') {
                cell += '"';
                i++;
            } else if (c === '"') {
                quoted = false;
            } else {
                cell += c;
            }
        } else if (c === '"' && cell === "") {
            quoted = true;
        } else if (c === ",") {
            row.push(cell);
            cell = "";
        } else if (c === "\n") {
            row.push(cell);
            rows.push(row);
            row = [];
            cell = "";
        } else if (c !== "\r") {
            cell += c;
        }
    }

    if (cell || row.length) {
        row.push(cell);
        rows.push(row);
    }

    const headers = rows.shift().map(h => {
        if (h.charCodeAt(0) === 65279) h = h.slice(1);
        return h.trim();
    });

    return rows.filter(r => r.some(v => v.trim())).map(r => {
        const obj = {};
        headers.forEach((h, i) => obj[h] = (r[i] || "").trim());
        return obj;
    });
}

function normalize(value) {
    let s = String(value || "").normalize("NFKC").trim();

    s = s.replaceAll("أ", "ا")
         .replaceAll("إ", "ا")
         .replaceAll("آ", "ا")
         .replaceAll("ى", "ي");

    s = [...s].filter(ch => {
        const n = ch.codePointAt(0);
        return !(n >= 1611 && n <= 1631) &&
               n !== 1648 && n !== 1600;
    }).join("");

    while (s.includes("  ")) {
        s = s.replaceAll("  ", " ");
    }

    return s;
}

async function run() {
    await db.sequelize.authenticate();

    const majors = await db.major.findAll({
        attributes: [
            "majorID",
            "majorName",
            "facultyID",
            "acceptanceGrade",
            "creditHours",
            "costPerHour",
            "studyPlanURL"
        ],
        raw: true
    });

    const faculties = await db.faculty.findAll({
        attributes: ["facultyID", "facultyName"],
        raw: true
    });

    const csvPath = path.join(
        __dirname,
        "..",
        "ml_service",
        "data",
        "admission_catalog.csv"
    );

    const catalog = parseCSV(fs.readFileSync(csvPath, "utf8"));

    const valid = catalog.filter(r => {
        const grade = Number(r.acceptance_grade);
        return r.university_major &&
            r.source &&
            r.source.startsWith("https://") &&
            r.year &&
            Number.isFinite(grade) &&
            grade >= 0 && grade <= 100;
    });

    const names = new Set(
        valid.map(r => normalize(r.university_major))
    );

    console.log("\n===== FINAL DATABASE AUDIT =====");
    console.log("Total majors:", majors.length);
    console.log("Faculties:", faculties.length);

    const fields = [
        "acceptanceGrade",
        "creditHours",
        "costPerHour",
        "studyPlanURL"
    ];

    for (const field of fields) {
        const count = majors.filter(m =>
            m[field] !== null &&
            m[field] !== undefined &&
            String(m[field]).trim() !== ""
        ).length;

        console.log(field + ": " + count + "/" + majors.length);
    }

    const matched = majors.filter(m =>
        names.has(normalize(m.majorName))
    );

    console.log("\n===== ADMISSION CATALOG =====");
    console.log("Catalog rows:", catalog.length);
    console.log("Valid sourced records:", valid.length);
    console.log("Matched majors:", matched.length);
    console.log("Unmatched majors:", majors.length - matched.length);

    console.log("\n===== MISSING MAJORS =====");

    for (const m of majors) {
        if (!names.has(normalize(m.majorName))) {
            console.log(m.majorID + " | " + m.majorName);
        }
    }

    console.log("\n===== AUDIT COMPLETED =====");
    console.log("READ ONLY: No database changes.");

}

run()
    .catch(e => {
        console.error("AUDIT ERROR:", e.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await db.sequelize.close();
    });
