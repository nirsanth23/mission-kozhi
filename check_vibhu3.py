import psycopg2
conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
cur = conn.cursor()

cur.execute("SELECT nurse_id FROM nurses WHERE id=15;")
print('vibhu nurse_id:', cur.fetchone())

cur.close()
conn.close()
