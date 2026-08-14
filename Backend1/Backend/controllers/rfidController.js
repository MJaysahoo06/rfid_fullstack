const axios = require('axios');

const { pool } = require('../config/db');

const scannedCards = {};

async function receiveScannedCard( req, res ) {
    try {
        const { device_id, uid } = req.body;
        if ( !device_id || !uid ) {
            return res.status(400).send(
                'Invalid data'
            );
        }
        scannedCards[device_id] = uid;
        res.send('UID received');

    } catch (error) {

        console.error(error);

        res.status(500).send(
            'Server error'
        );
    }
}

async function getScannedCard( req, res ) {

    try {

        const { device_id } = req.query;

        const uid =
            scannedCards[device_id] || '';
        if (uid) {

            delete scannedCards[device_id];
        }
        res.send(uid);

    } catch (error) {

        console.error(error);

        res.status(500).send(
            'Server error'
        );
    }
}

async function writeRFIDCard( req, res ) {
    try {

        const { hostel_block, reg_no } = req.body;

        if (
            !hostel_block ||
            !reg_no
        ) {

            return res.status(400).json({

                message:
                'All fields required'
            });
        }

        // Find device
        const [devices] =
        await pool.query(

            `SELECT device_ip
             FROM devices
             WHERE hostel_block = ?`,

            [hostel_block]
        );

        if (
            devices.length === 0
        ) {

            return res.status(404).json({

                message:
                'Device not found'
            });
        }

        const device_ip =
            devices[0].device_ip;

        const response =
        await axios.get(

            `http://${device_ip}/write-card?reg_no=${reg_no}`
        );

        res.json({

            message:
            response.data
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({

            message:
            'Write failed'
        });
    }
}

module.exports = { receiveScannedCard, getScannedCard, writeRFIDCard };