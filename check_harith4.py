import psycopg2
conn = psycopg2.connect(dbname="hms_db", user="infera", password="12345678", host="localhost", port="5432")
cursor = conn.cursor()

print("--- PATIENT REGISTRATION ---")
cursor.execute("SELECT patient_id, name, status FROM patient_registration WHERE name ILIKE '%harith%'")
for r in cursor.fetchall():
    print(r)

print("--- INPATIENT ADMISSION ---")
cursor.execute("SELECT id, patient_id, patient_name, status, ward, room, doctor_name FROM receptionist_inpatient_admission WHERE patient_name ILIKE '%harith%'")
for r in cursor.fetchall():
    print(r)

print("--- BEDS ---")
cursor.execute("SELECT id, bed_number, patient_name, status, ward_unit FROM beds WHERE patient_name ILIKE '%harith%'")
for r in cursor.fetchall():
    print(r)
