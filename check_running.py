import urllib.request
try:
    req = urllib.request.Request('http://localhost:8081/api/admin/settings/next-room-number?floor=1')
    with urllib.request.urlopen(req) as response:
        print("Success")
except urllib.error.HTTPError as e:
    print("Status:", e.code)
except Exception as e:
    print("Error:", e)
