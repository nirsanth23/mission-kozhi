import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name='admin_duty_shift_assignment';")
print('columns:', [row[0] for row in cur.fetchall()])

cur.execute("SELECT duty_date, start_date, end_date FROM admin_duty_shift_assignment LIMIT 1;")
try:
    print('row1:', cur.fetchone())
except:
    pass

cur.close()
conn.close()
