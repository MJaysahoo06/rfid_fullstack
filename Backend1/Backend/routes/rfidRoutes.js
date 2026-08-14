const express = require('express');
const router = express.Router();
const { receiveScannedCard, getScannedCard, writeRFIDCard } = require( '../controllers/rfidController' );

router.post( '/receive-scan', receiveScannedCard );
router.get( '/get-scan', getScannedCard );
router.post( '/write-card', writeRFIDCard );

module.exports = router;