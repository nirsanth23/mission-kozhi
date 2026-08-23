import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT * FROM inpatients WHERE patient_id = 'HMS22';")
print('inpatients HMS22:', cur.fetchall())

cur.execute("SELECT * FROM doctor_patients WHERE patient_code = 'HMS22';")
print('doctor_patients HMS22:', cur.fetchall())

cur.execute("SELECT * FROM beds WHERE patient_id = 'HMS22';")
print('beds HMS22:', cur.fetchall())

cur.close()
conn.close()
