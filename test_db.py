import psycopg2

try:
    conn = psycopg2.connect(
        dbname="hms_db",
        user="infera",
        password="DB_PASSWORD",  # Need to check application.properties for real password if needed
        host="localhost",
        port="5432"
    )
    cur = conn.cursor()
    cur.execute("SELECT username, active_jwt_token FROM users WHERE username='HMS-DOC-002';")
    print(cur.fetchone())
except Exception as e:
    print(e)
