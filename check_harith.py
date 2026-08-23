import psycopg2
conn = psycopg2.connect(dbname="hms_db", user="infera", password="12345678", host="localhost", port="5432")
cursor = conn.cursor()

cursor.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")
tables = [r[0] for r in cursor.fetchall()]
print("Tables:", tables)

if "patient" in tables:
    print("--- PATIENT ---")
    cursor.execute("SELECT id, first_name, last_name, patient_id FROM patient WHERE first_name ILIKE '%harith%' OR last_name ILIKE '%harith%'")
    for r in cursor.fetchall():
        print(r)

if "inpatient_admissions" in tables:
    print("--- ADMISSIONS ---")
    cursor.execute("SELECT id, patient_id, patient_name, status, ward, room_number FROM inpatient_admissions WHERE patient_name ILIKE '%harith%'")
    for r in cursor.fetchall():
        print(r)

if "beds" in tables:
    print("--- BEDS ---")
    cursor.execute("SELECT id, bed_number, patient_name, patient_id, status, ward_unit FROM beds WHERE patient_name ILIKE '%harith%'")
    for r in cursor.fetchall():
        print(r)
