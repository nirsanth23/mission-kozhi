import psycopg2
try:
    conn = psycopg2.connect(dbname='hms_db', user='infera', password='12345678', host='localhost')
    cur = conn.cursor()
    cur.execute("SELECT pdf_url FROM lab_report_pdfs LIMIT 5;")
    print("PDF URLs:", cur.fetchall())
except Exception as e:
    print("Error:", e)
