import urllib.request
import json
import ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

try:
    login_req = urllib.request.Request('http://localhost:8081/api/auth/login', 
        data=json.dumps({"username": "HMS-REC-001", "password": "password"}).encode('utf-8'),
        headers={'Content-Type': 'application/json'})
    login_res = urllib.request.urlopen(login_req, context=ctx)
    token = json.loads(login_res.read().decode('utf-8'))['token']
    
    dash_req = urllib.request.Request('http://localhost:8081/api/appointment-management/dashboard?date=2026-06-28',
        headers={'Authorization': f'Bearer {token}'})
    dash_res = urllib.request.urlopen(dash_req, context=ctx)
    data = json.loads(dash_res.read().decode('utf-8'))
    print("Today's Appts count:", len(data.get("todayAppointments", [])))
    print("All Appts count:", len(data.get("allAppointments", [])))
except Exception as e:
    print("Error:", e)
    if hasattr(e, 'read'):
        print(e.read().decode('utf-8'))
