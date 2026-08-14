const { isBlocked } = require('../Models/blockModel');
const { pool } = require('../config/db');
const axios = require('axios');

function getCurrentMealSession() {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    if ( minutes >= 7 * 60 && minutes <= 9 * 60 + 15 ) {
        return 'breakfast';
    }
    if ( minutes >= 9 * 60 + 30 && minutes <= 14 * 60 +30 ) {
        return 'lunch';
    }
    if ( minutes >= 17 * 60 && minutes <= 19 * 60 ) {
        return 'snacks';
    }
    if ( minutes >= 20 * 60 + 30 && minutes <= 23 * 60 ) {
        return 'dinner';
    }
    return null;
}

async function markAttendanceController( req, res ) {
    try {
        const { rfid_uid } = req.body;
        if (!rfid_uid) {
            return res.status(400).json({ message: 'RFID required' });
        }
        const today = new Date() .toISOString() .split('T')[0];
        const meal_type = getCurrentMealSession();
        if (!meal_type) {
            return res.status(400).json({ message: 'Not within meal time' });
        }
        const [students] = await pool.query(
            `SELECT
                id,
                name,
                reg_no,
                hostel_block
             FROM students
             WHERE reg_no = ?
             AND role = 'student'`,
            [rfid_uid]
        );
        const student = students[0];
        if (!student) {
            return res.status(404).json({ message: 'Invalid RFID' });
        }
        const student_id = student.id;
        const blocked = await isBlocked( student_id, today, meal_type );
        if (blocked) {
            return res.status(403).json({ message: `Meal is blocked for ${meal_type}` });
        }
        try {
            await pool.query(
                `INSERT INTO attendance
                (
                    student_id,
                    meal_type,
                    date
                )
                VALUES (?, ?, ?)`,
                [ student_id, meal_type, today ]
            );
        } catch (err) {
            if ( err.code === 'ER_DUP_ENTRY' ) {
                return res.status(400).json({ message: 'Meal already taken' });
            }
            throw err;
        }
        try {
            const [devices] = await pool.query(
                `SELECT device_ip
                 FROM devices
                 WHERE hostel_block = ?`,
                [student.hostel_block]
            );
            if ( devices.length > 0 ) {
                const device_ip = devices[0].device_ip;
                const url = `http://${device_ip}/add-attendance` + `?reg_no=${student.reg_no}` + `&meal_type=${meal_type}`;
                console.log(url);
                await axios.get(url);
                console.log( 'Attendance pushed to ESP8266' );
            }
        } catch (espError) {
            console.error( 'ESP8266 push failed:', espError.message );
        }
        return res.json({ message: `${meal_type} marked successfully`, student });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
}
async function adminMarkAttendance( req, res ) {
    try {
        const { hostel_block, reg_no, meal_type } = req.body;
        if ( !hostel_block || !reg_no || !meal_type ) {
            return res.status(400).json({ message: 'All fields required' });
        }
        const [students] = await pool.query(
            `SELECT
                id
             FROM students
             WHERE reg_no = ?`,
            [reg_no]
        );
        if (
            students.length === 0
        ) {
            return res.status(404).json({ message: 'Student not found' });
        }
        const student_id = students[0].id;
        const today = new Date() .toISOString() .split('T')[0];

        try {
            await pool.query(
                `INSERT INTO attendance
                (
                    student_id,
                    meal_type,
                    date
                )
                VALUES (?, ?, ?)`,

                [ student_id, meal_type, today ]
            );
        } catch (err) {

            if ( err.code === 'ER_DUP_ENTRY' ) {
                return res.status(400).json({ message: 'Already marked' });
            }
            throw err;
        }
        const [devices] = await pool.query(
            `SELECT device_ip
             FROM devices
             WHERE hostel_block = ?`,
            [hostel_block]
        );

        if ( devices.length === 0 ) {
            return res.status(404).json({ message: 'Device not found' });
        }
        const device_ip = devices[0].device_ip;
        try {
            await axios.get( `http://${device_ip}/add-attendance?reg_no=${reg_no}&meal_type=${meal_type}` );
        } catch (espError) {
            console.error( 'ESP sync failed:', espError.message );
        }
        res.json({ message: 'Attendance marked successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Attendance failed' });
    }
}

module.exports = { markAttendanceController, adminMarkAttendance };