const { Client } = require('pg');
const client = new Client({
    user: 'infera',
    host: 'localhost',
    database: 'hms_db',
    password: '12345678',
    port: 5432
});

async function check() {
    try {
        await client.connect();
        
        console.log('\n--- ASSIGNMENTS (Last 10) ---');
        const query = `
            SELECT a.id, a.staff_id, a.duty_date, a.created_at, w.staff_type
            FROM admin_duty_shift_assignment a 
            JOIN admin_duty_schedule_shift s ON a.shift_id = s.id 
            JOIN admin_duty_schedule_unit u ON s.unit_id = u.id 
            JOIN admin_duty_schedule_week w ON u.schedule_week_id = w.id 
            ORDER BY a.created_at DESC 
            LIMIT 10
        `;
        const assignments = await client.query(query);
        console.table(assignments.rows);
        
        await client.end();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

check();
