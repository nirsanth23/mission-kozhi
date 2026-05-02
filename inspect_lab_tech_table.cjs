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
        
        console.log('--- ADMIN_DUTY_LAB_TECH ---');
        const res = await client.query('SELECT * FROM admin_duty_lab_tech LIMIT 10');
        console.table(res.rows);
        
        await client.end();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

check();
