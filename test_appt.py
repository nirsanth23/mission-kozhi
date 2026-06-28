import urllib.request
import json
import ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

try:
    req = urllib.request.Request('http://localhost:8081/api/auth/login', 
        data=json.dumps({"username":"HMS-REC-001","password":"password"}).encode('utf-8'), 
        headers={'Content-Type': 'application/json'})
    response = urllib.request.urlopen(req, context=ctx)
    token = json.loads(response.read().decode()).get('token')
    
    url = 'http://localhost:8081/api/appointments/API3'
    conf_req = urllib.request.Request(url, headers={'Authorization': f'Bearer {token}'})
    conf_resp = urllib.request.urlopen(conf_req, context=ctx)
    result = json.loads(conf_resp.read().decode())
    
    print(json.dumps(result, indent=2))
            
except Exception as e:
    print(f"Error: {e}")
