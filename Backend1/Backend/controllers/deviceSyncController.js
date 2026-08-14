const { pool } = require('../config/db');
const axios = require('axios');

const pendingStudents = {};
const pendingBlocks = {};

async function requestSync(req, res) {

    try {

        const { hostel_block } = req.body;

        if (!hostel_block) {

            return res
                .status(400)
                .send('Hostel required');
        }

        await pool.query(

            `UPDATE devices
             SET sync_pending = TRUE
             WHERE hostel_block = ?`,

            [hostel_block]
        );

        res.send('Sync requested');

    } catch (error) {

        console.error(error);

        res
            .status(500)
            .send('Server error');
    }
}

async function checkSync(req, res) {

    try {

        const device_id =
            req.device.device_id;

        const [rows] =
        await pool.query(

            `SELECT sync_pending
             FROM devices
             WHERE device_id = ?`,

            [device_id]
        );

        res.send(
            rows[0]?.sync_pending
                ? '1'
                : '0'
        );

    } catch (error) {

        console.error(error);

        res
            .status(500)
            .send('0');
    }
}

async function clearSync(req, res) {

    try {

        const device_id =
            req.device.device_id;

        await pool.query(

            `UPDATE devices
             SET sync_pending = FALSE
             WHERE device_id = ?`,

            [device_id]
        );

        res.send('OK');

    } catch (error) {

        console.error(error);

        res
            .status(500)
            .send('ERROR');
    }
}

async function pushSelectedStudents(req, res) {

    try {

        const {
            hostel_block,
            students
        } = req.body;

        if (
            !hostel_block ||
            !students ||
            !Array.isArray(students)
        ) {

            return res.status(400).json({

                success: false,

                message:
                'Invalid request'
            });
        }

        const [devices] =
        await pool.query(

            `SELECT device_ip
             FROM devices
             WHERE hostel_block = ?`,

            [hostel_block]
        );

        if (devices.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                'ESP8266 device not found'
            });
        }

        const device_ip =
            devices[0].device_ip;

        console.log(
            'ESP IP:',
            device_ip
        );

        const results = [];

        for (const reg_no of students) {

            try {

                const url =

                    `http://${device_ip}` +

                    `/add-student?reg_no=${reg_no}`;

                console.log(
                    'Sending:',
                    url
                );

                const response =
                await axios.get(

                    url,

                    {
                        timeout: 10000
                    }
                );

                console.log(
                    'ESP Response:',
                    response.data
                );

                results.push({

                    reg_no,

                    success: true,

                    message:
                    response.data
                });

            } catch (espError) {

                console.error(
                    'ESP ERROR:',
                    espError.message
                );

                let errorMessage =
                    'Unknown error';

                if (
                    espError.response
                ) {

                    errorMessage =
                        espError.response.data;
                }
                else {

                    errorMessage =
                        espError.message;
                }

                results.push({

                    reg_no,

                    success: false,

                    message:
                    errorMessage
                });
            }
        }

        const added =
            results.filter(
                r =>
                r.success &&
                r.message ===
                'Student Added'
            ).length;

        const alreadyExists =
            results.filter(
                r =>
                r.message ===
                'Student Already Exists'
            ).length;

        const failed =
            results.filter(
                r => !r.success
            ).length;

        return res.json({

            success: true,

            message:
                `${added} added, ` +
                `${alreadyExists} already exists, ` +
                `${failed} failed`,

            results
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({

            success: false,

            message:
            'Push failed'
        });
    }
}

async function getPendingStudents(req, res) {

    try {

        const hostel_block =
            req.device.hostel_block;

        const students =
            pendingStudents[hostel_block] || [];

        pendingStudents[hostel_block] = [];

        let response = '';

        for (const reg_no of students) {

            response +=
                reg_no + '\n';
        }

        res.setHeader(
            'Content-Type',
            'text/plain'
        );

        res.send(response);

    } catch (error) {

        console.error(error);

        res
            .status(500)
            .send('Server error');
    }
}

async function pushBlockedMeal(
    hostel_block,
    reg_no,
    meal_type
) {

    try {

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
            return;
        }

        const device_ip =
            devices[0].device_ip;

        await axios.get( `http://${device_ip}/add-block?reg_no=${reg_no}&meal_type=${meal_type}` );

    } catch (error) {

        console.error(error);
    }
}

async function getPendingBlocks(req, res) {

    try {

        const hostel_block =
            req.device.hostel_block;

        const blocks =
            pendingBlocks[hostel_block] || [];

        pendingBlocks[hostel_block] = [];

        let response = '';

        for (const block of blocks) {

            response +=

                block.reg_no +

                '|' +

                block.meal_type +

                '\n';
        }

        res.setHeader(
            'Content-Type',
            'text/plain'
        );

        res.send(response);

    } catch (error) {

        console.error(error);

        res
            .status(500)
            .send('Server error');
    }
}

module.exports = { requestSync, checkSync, clearSync, pushSelectedStudents, getPendingStudents, pushBlockedMeal, getPendingBlocks };