const express = require('express');

const router = express.Router();

const { markAttendanceController, adminMarkAttendance } = require( '../controllers/attendanceController' );

const authMiddleware = require( '../middleware/authMiddleware' );

const roleMiddleware = require( '../middleware/roleMiddleware' );

router.post( '/mark', authMiddleware, roleMiddleware('student'), markAttendanceController );

router.post( '/admin-mark', authMiddleware, roleMiddleware('admin'), adminMarkAttendance );

module.exports = router;