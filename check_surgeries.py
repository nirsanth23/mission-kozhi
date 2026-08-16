import psycopg2
conn = psycopg2.connect("dbname=hms_db user=postgres password=postgres123 host=localhost port=5432")
cur = conn.cursor()
cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name = 'surgeries';")
print([col[0] for col in cur.fetchall()])
