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
        
        console.log('--- SCHEMA: admin_duty_lab_tech ---');
        const res = await client.query(`
            SELECT column_name, data_type, character_maximum_length 
            FROM information_schema.columns 
            WHERE table_name = 'admin_duty_lab_tech'
            ORDER BY ordinal_position
        `);
        console.table(res.rows);
        
        await client.end();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

check();
