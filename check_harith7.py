import psycopg2

conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

print('--- INPATIENTS TABLE ---')
cur.execute("SELECT id, patient_id, patient_name, ward, room, status FROM inpatients WHERE patient_name LIKE '%Harith%';")
rows = cur.fetchall()
for row in rows:
    print(row)

print('--- DOCTOR_PATIENTS TABLE ---')
cur.execute("SELECT id, patient_id, patient_name, ward, room, status FROM doctor_patients WHERE patient_name LIKE '%Harith%';")
rows = cur.fetchall()
for row in rows:
    print(row)

print('--- BEDS TABLE ---')
cur.execute("SELECT id, ward, room, status, patient_name FROM beds WHERE patient_name LIKE '%Harith%';")
rows = cur.fetchall()
for row in rows:
    print(row)

cur.close()
conn.close()
