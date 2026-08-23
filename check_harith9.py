import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

def get_columns(table):
    cur.execute(f"SELECT column_name FROM information_schema.columns WHERE table_name='{table}'")
    return [row[0] for row in cur.fetchall()]

print('inpatients columns:', get_columns('inpatients'))
print('doctor_patients columns:', get_columns('doctor_patients'))
print('beds columns:', get_columns('beds'))

cur.execute("SELECT * FROM inpatients WHERE patient_name LIKE '%Harith%';")
print('inpatients harith:', cur.fetchall())

cur.execute("SELECT * FROM doctor_patients WHERE patient_name LIKE '%Harith%';")
print('doctor_patients harith:', cur.fetchall())

cur.execute("SELECT * FROM beds WHERE patient_name LIKE '%Harith%';")
print('beds harith:', cur.fetchall())

cur.close()
conn.close()
