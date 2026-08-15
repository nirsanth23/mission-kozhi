import urllib.request
try:
    req = urllib.request.Request('http://localhost:8081/api/admin/settings/clear-all-rooms')
    with urllib.request.urlopen(req) as response:
        print("Success:", response.read().decode('utf-8'))
except Exception as e:
    print("Error:", e)
