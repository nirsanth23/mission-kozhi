import urllib.request
import json
import ssl
import time

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

for i in range(15):
    try:
        req = urllib.request.Request('http://localhost:8081/api/appointments/remaining-slots?doctorName=Jathuja&date=2026-06-28&time=09.00', method='GET')
        with urllib.request.urlopen(req, context=ctx) as response:
            data = response.read().decode()
            print("Success! Slots:", data)
            break
    except Exception as e:
        print(f"Waiting for backend: {e}")
        time.sleep(1)
