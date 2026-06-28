const http = require('http');

const options = {
  hostname: 'localhost',
  port: 8081,
  path: '/api/appointment-management/dashboard?date=2026-06-28',
  method: 'GET',
};

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  let body = '';
  res.on('data', (chunk) => {
    body += chunk;
  });
  res.on('end', () => {
    console.log(`BODY: ${body.substring(0, 500)}`);
  });
});

req.on('error', (e) => {
  console.error(`Problem: ${e.message}`);
});

req.end();
