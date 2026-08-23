import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name='users';")
print('users columns:', [row[0] for row in cur.fetchall()])

cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name='nurses';")
print('nurses columns:', [row[0] for row in cur.fetchall()])

cur.execute("SELECT id, name FROM nurses WHERE name ILIKE '%Vibhu%';")
print('nurses vibhu:', cur.fetchall())

cur.close()
conn.close()
