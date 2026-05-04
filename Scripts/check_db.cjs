const { Client } = require('pg');
const client = new Client({
    user: 'infera',
    host: 'localhost',
    database: 'hms_db',
    password: '12345678',
    port: 5432
});
client.connect().then(() => 
    client.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public'`)
).then(res => {
    console.log(res.rows.map(r => r.table_name).sort());
    client.end();
}).catch(console.error);
