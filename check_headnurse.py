import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT * FROM admin_duty_shift_assignment WHERE staff_role = 'HEAD_NURSE';")
print('head nurse assignments:', cur.fetchall())

cur.close()
conn.close()
