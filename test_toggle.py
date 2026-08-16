import requests
import json

base_url = "http://localhost:8081/api"

# Login as admin
login_resp = requests.post(f"{base_url}/auth/login", json={"username": "ADMIN-001", "password": "securepassword123"})
if login_resp.status_code != 200:
    print("Login failed:", login_resp.text)
    exit(1)

token = login_resp.json().get("token")
print("Logged in, token:", token)

# Toggle MFA for HMS-DOC-001
headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
toggle_resp = requests.post(f"{base_url}/admin/users/HMS-DOC-001/mfa", json={"mfaEnabled": True}, headers=headers)
print("Toggle status:", toggle_resp.status_code)
print("Toggle resp:", toggle_resp.text)
