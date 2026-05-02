const { Client } = require('pg');
const client = new Client({
    user: 'infera',
    host: 'localhost',
    database: 'hms_db',
    password: '12345678',
    port: 5432
});
client.connect().then(() => 
    client.query(`SELECT nurse_id, name, ward_number FROM nurses`)
).then(res => {
    console.log(JSON.stringify(res.rows, null, 2));
    client.end();
}).catch(err => {
    console.error(err);
    client.end();
});
