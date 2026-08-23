import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT patient_id, name FROM patient_registration WHERE name ILIKE '%Harith%';")
print('patient_registration harith:', cur.fetchall())

cur.close()
conn.close()
