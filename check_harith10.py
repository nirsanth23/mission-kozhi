import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

print('inpatients harith:')
cur.execute("SELECT * FROM inpatients WHERE patient_name LIKE '%Harith%';")
for row in cur.fetchall(): print(row)

print('doctor_patients harith:')
cur.execute("SELECT * FROM doctor_patients WHERE name LIKE '%Harith%';")
for row in cur.fetchall(): print(row)

print('beds harith:')
cur.execute("SELECT * FROM beds WHERE patient_name LIKE '%Harith%';")
for row in cur.fetchall(): print(row)

cur.close()
conn.close()
