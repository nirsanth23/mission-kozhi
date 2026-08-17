const { Client } = require('pg');
const client = new Client({
  connectionString: 'postgres://postgres:postgres@localhost:5432/hms_db'
});
async function run() {
  await client.connect();
  const res1 = await client.query('SELECT * FROM password_policies');
  console.log('Password Policies:', res1.rows);
  const res2 = await client.query('SELECT id, username, role, mfa_enabled, mfa_exempt FROM users WHERE role = \'DOCTOR\'');
  console.log('Doctors:', res2.rows);
  await client.end();
}
run();
