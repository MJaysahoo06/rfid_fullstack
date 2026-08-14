const axios = require('axios');

const { pool } =
require('../config/db');

// ======================================
// GET ESP32 STUDENT DATA
// ======================================
async function getESP32Students(
    req,
    res
) {

    try {

        const {
            hostel_block
        } = req.params;

        // Find device IP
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

        // Call ESP8266
        const response =
        await axios.get(

            `http://${device_ip}/students`
        );

        // Convert text → array
        const raw =
            response.data.trim();

        const students =
            raw
                .split('\n')
                .filter(Boolean);

        res.json({
            students
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({

            message:
            'ESP32 connection failed'
        });
    }
}

// ======================================
// GET ESP32 ATTENDANCE DATA
// ======================================
async function getESP32Attendance(
    req,
    res
) {

    try {

        const {
            hostel_block
        } = req.params;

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

        // Fetch ESP8266 data
        const response =
        await axios.get(

            `http://${device_ip}/live-data`
        );

        // Raw text
        const raw =
            response.data.trim();

        // Split lines
        const lines =
            raw.split('\n');

        const records = [];

        for (const line of lines) {

            if (!line.trim()) {
                continue;
            }

            const parts =
                line.split('|');

            records.push({

                reg_no:
                    parts[0],

                meal_type:
                    parts[1],

                timestamp:
                    Number(parts[2]),

                day:
                    parts[3]
            });
        }

        res.json({
            records
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({

            message:
            'ESP32 connection failed'
        });
    }
}
async function startEnrollment(
    req,
    res
) {

    try {

        const { hostel_block } =
            req.params;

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

            `http://${device_ip}/start-enrollment`
        );

        res.json({

            message:
            response.data
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({

            message:
            'Failed'
        });
    }
}

module.exports = {

    getESP32Students,

    getESP32Attendance, startEnrollment
};