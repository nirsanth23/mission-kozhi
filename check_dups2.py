import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT patient_code, COUNT(*) FROM doctor_patients GROUP BY patient_code HAVING COUNT(*) > 1;")
print('doctor_patients duplicates:', cur.fetchall())

cur.execute("SELECT patient_id, COUNT(*) FROM inpatients GROUP BY patient_id HAVING COUNT(*) > 1;")
print('inpatients duplicates:', cur.fetchall())

cur.close()
conn.close()
