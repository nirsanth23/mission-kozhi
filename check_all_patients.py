import psycopg2
conn = psycopg2.connect(dbname="hms_db", user="infera", password="12345678", host="localhost", port="5432")
cursor = conn.cursor()
cursor.execute("SELECT patient_id, name FROM patient_registration")
for r in cursor.fetchall():
    print(r)
