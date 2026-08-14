const { findStudentByRegno } = require('../Models/studentModel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

async function login(req, res) {
    
    try {
        const { reg_no, password } = req.body;
        if (!reg_no || !password) {
            return res.status(400).json({ message: "All fields required" });
        }

        const user = await findStudentByRegno(reg_no);

        if (!user) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const token = jwt.sign(
            {
                id: user.id,
                reg_no: user.reg_no,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return res.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                reg_no: user.reg_no,
                role: user.role,
                hostel_block: user.hostel_block
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
}

async function changePassword(req, res) {
    try {
        const user_id = req.user.id;
        const { currentPassword, newPassword, confirmPassword } = req.body;
        if ( !currentPassword || !newPassword || !confirmPassword ) {
            return res.status(400).json({ message: 'All fields required' });
        }
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: 'Passwords do not match'
            });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({
                message: 'Password must be at least 6 characters'
            });
        }

        const [users] = await pool.query(

            `SELECT password
             FROM students
             WHERE id = ?`,

            [user_id]
        );

        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const user = users[0];
        const isMatch = await bcrypt.compare( currentPassword, user.password );

        if (!isMatch) {
            return res.status(400).json({ message: 'Current password incorrect' });
        }
        const samePassword = await bcrypt.compare( newPassword, user.password );
        if (samePassword) {
            return res.status(400).json({
                message: 'New password cannot be same as current password'
            });
        }
        const hashedPassword = await bcrypt.hash( newPassword, 10 );
        await pool.query(

            `UPDATE students
             SET password = ?
             WHERE id = ?`,

            [hashedPassword, user_id]
        );
        res.json({ message: 'Password changed successfully' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
}
module.exports = { login, changePassword };