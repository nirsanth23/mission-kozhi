import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT * FROM users WHERE name LIKE '%Vibhu%';")
for row in cur.fetchall(): print(row)

cur.execute("SELECT * FROM nurses WHERE name LIKE '%Vibhu%';")
for row in cur.fetchall(): print(row)

cur.close()
conn.close()
