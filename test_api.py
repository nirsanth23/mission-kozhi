import urllib.request
import json
import ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

try:
    req = urllib.request.Request('http://localhost:8081/api/appointment-management/dashboard?date=2026-06-28', method='GET')
    with urllib.request.urlopen(req, context=ctx) as response:
        data = json.loads(response.read().decode())
        if 'todayAppointments' in data:
            print("todayAppointments length:", len(data['todayAppointments']))
            if len(data['todayAppointments']) > 0:
                print("Sample appointment:", data['todayAppointments'][0])
        else:
            print("No todayAppointments in response")
except Exception as e:
    print(f"Error: {e}")
