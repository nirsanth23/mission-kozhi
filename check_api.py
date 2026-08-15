import urllib.request
import json

url = "http://localhost:8080/api/admin/wards"
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode())
        for ward in data:
            if "Outpatient" in ward.get("name", ""):
                print(ward)
except Exception as e:
    print(e)
