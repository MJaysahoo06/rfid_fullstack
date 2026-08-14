const express = require('express');
const router = express.Router();

const {registerDevice} = require('../controllers/deviceController');
const deviceAuth = require('../middleware/deviceAuthMiddleware');

const { requestSync, checkSync, clearSync ,pushSelectedStudents, getPendingStudents, getPendingBlocks } = require('../controllers/deviceSyncController');

router.post('/register', registerDevice);
router.post( '/request-sync', requestSync );
router.get( '/check-sync', deviceAuth, checkSync );
router.post( '/clear-sync', deviceAuth, clearSync );
router.post( '/push-selected-students', pushSelectedStudents );
router.get( '/pending-students', deviceAuth, getPendingStudents );
router.get( '/pending-blocks', deviceAuth, getPendingBlocks );

module.exports = router;