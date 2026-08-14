const express = require('express');
const router = express.Router();
const { getESP32Students, getESP32Attendance, startEnrollment } = require('../controllers/deviceDataController');

router.get( '/students/:hostel_block', getESP32Students );
router.get( '/live/:hostel_block', getESP32Attendance );
router.get( '/start-enrollment/:hostel_block', startEnrollment )

module.exports = router;