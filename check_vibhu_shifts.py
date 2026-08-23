import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT * FROM admin_duty_shift_assignment WHERE staff_id='HMS-NUR-1786631472999';")
for row in cur.fetchall(): print(row)

cur.close()
conn.close()
