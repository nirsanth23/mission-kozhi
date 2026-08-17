import psycopg2
try:
    conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
    cur = conn.cursor()
    cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE '%duty%';")
    print("Tables:", cur.fetchall())
except Exception as e:
    print("Error:", e)
