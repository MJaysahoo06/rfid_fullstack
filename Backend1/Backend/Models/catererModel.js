const { pool } = require('../config/db');

async function createCaterer(name, reg_no, password, hostel_block) {
    await pool.query(
        `INSERT INTO students (name, reg_no, password, role, hostel_block)
         VALUES (?, ?, ?, 'caterer', ?)`,
        [name, reg_no, password, hostel_block]
    );
}

async function deleteCatererByRegNo(reg_no) {
    await pool.query(
        "DELETE FROM students WHERE reg_no = ? AND role = 'caterer'",
        [reg_no]
    );
}

async function findCatererByRegNo(reg_no){

const cleanRegNo=reg_no.trim().toLowerCase()

const [rows]=await pool.query(
`SELECT * FROM students 
WHERE LOWER(TRIM(reg_no))=? 
AND role='caterer'`,
[cleanRegNo]
)

return rows[0]
}

module.exports = { createCaterer, deleteCatererByRegNo, findCatererByRegNo };