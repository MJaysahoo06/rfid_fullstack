const bcrypt = require('bcrypt');
const {createStudent} = require('../Models/studentModel');
const { pool } = require('../config/db');


async function addStudent(req, res) {

    try {
        const { name, reg_no, password, hostel_block, rfid_uid } = req.body;
        if ( !name || !reg_no || !password || !hostel_block || !rfid_uid ) {
            return res.status(400).json({ message: "All fields (name, reg_no, password, hostel_block, rfid_uid) are required" });
        }
        const [existingReg] = await pool.query( 'SELECT id FROM students WHERE reg_no = ?', [reg_no] );
        if (existingReg.length > 0) {
            return res.status(400).json({ message: "Registration number already exists" });
        }
        const [existingRFID] = await pool.query( 'SELECT id FROM students WHERE rfid_uid = ?', [rfid_uid] );

        if (existingRFID.length > 0) {

            return res.status(400).json({ message: "RFID already assigned to another student" });
        }

        const hashedpassword = await bcrypt.hash(password, 10);

        await createStudent( name, reg_no, hashedpassword, hostel_block, rfid_uid );

        return res.json({ message: 'Student added successfully' });

    } catch (error) {

        console.error(error);

        res.status(500).json({ message: 'Server error' });
    }
}

async function studentReportSelfController(req, res) {
    try {
        const { month, year } = req.body;
        const student_id = req.user.id;

        if (!month || !year) {
            return res.status(400).json({ message: "Month and year required" });
        }

        const [meals] = await pool.query(
            `SELECT a.meal_type, COUNT(*) AS count, p.price, COUNT(*) * p.price AS subtotal
            FROM attendance a JOIN pricing p ON a.meal_type = p.meal_type
            WHERE a.student_id = ?
            AND MONTH(a.date) = ?
            AND YEAR(a.date) = ?
            GROUP BY a.meal_type, p.price`,
            [student_id, month, year]
            );
        let total_amount = 0;
        meals.forEach(m => { total_amount += Number(m.subtotal); });

        const [blocks] = await pool.query(
            `SELECT meal_type, start_date, end_date
             FROM meal_block
             WHERE student_id = ?
             AND ( MONTH(start_date) = ? OR MONTH(end_date) = ? )
             AND ( YEAR(start_date) = ? OR YEAR(end_date) = ? )`,
            [student_id, month, month, year, year]
        );

        return res.json({
            month,
            year,
            consumed_meals: meals,
            blocked_meals: blocks,
            total_amount: total_amount.toFixed(2)
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
}
module.exports = {addStudent, studentReportSelfController};