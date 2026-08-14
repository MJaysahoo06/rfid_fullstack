const { pool } = require('../config/db');

async function runCleanup() {
    try {
        console.log('Running cleanup job...');

        await pool.query(`
            DELETE FROM attendance 
            WHERE date < CURDATE() - INTERVAL 45 DAY
        `);

        await pool.query(`
            DELETE FROM meal_block 
            WHERE end_date < CURDATE() - INTERVAL 45 DAY
        `);

        console.log('Cleanup completed');
    } catch (error) {
        console.error('Cleanup error:', error.message);
    }
}
setTimeout(() => { runCleanup(); }, 5000);

setInterval(runCleanup, 24 * 60 * 60 * 1000);

module.exports = {};