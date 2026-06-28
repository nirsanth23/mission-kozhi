import urllib.request
import json
import ssl
from datetime import datetime, timedelta

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

req = urllib.request.Request('http://localhost:8081/api/auth/login', 
    data=json.dumps({"username":"admin","password":"password"}).encode('utf-8'), 
    headers={'Content-Type': 'application/json'})

try:
    response = urllib.request.urlopen(req, context=ctx)
    data = json.loads(response.read().decode())
    token = data.get('token')
    
    # We want Monday 22 June 2026
    config_req = urllib.request.Request('http://localhost:8081/api/doctor-schedules?date=2026-06-22',
        headers={'Authorization': f'Bearer {token}'})
    
    config_resp = urllib.request.urlopen(config_req, context=ctx)
    result = json.loads(config_resp.read().decode())
    
    for doc in result.get('doctors', []):
        if doc.get('name') == 'Thuvarahan':
            print(json.dumps(doc, indent=2))
except Exception as e:
    print(f"Error: {e}")
