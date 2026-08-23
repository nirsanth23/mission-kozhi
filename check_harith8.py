import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

print('--- INPATIENTS TABLE ---')
cur.execute("SELECT * FROM inpatients WHERE patient_name LIKE '%Harith%';")
print(cur.fetchall())

print('--- DOCTOR_PATIENTS TABLE ---')
cur.execute("SELECT * FROM doctor_patients WHERE patient_name LIKE '%Harith%';")
print(cur.fetchall())

print('--- BEDS TABLE ---')
cur.execute("SELECT * FROM beds WHERE patient_name LIKE '%Harith%';")
print(cur.fetchall())

cur.close()
conn.close()
