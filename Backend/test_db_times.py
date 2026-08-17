import psycopg2
try:
    conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
    cur = conn.cursor()
    cur.execute("SELECT start_time, end_time FROM doctor_duty_opd LIMIT 5;")
    print("OPD:", cur.fetchall())
except Exception as e:
    print("Error:", e)
