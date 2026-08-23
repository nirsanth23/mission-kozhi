import psycopg2
conn = psycopg2.connect(dbname="hms_db", user="infera", password="12345678", host="localhost", port="5432")
cursor = conn.cursor()

def print_table(name):
    print(f"--- {name} schema ---")
    cursor.execute(f"SELECT column_name FROM information_schema.columns WHERE table_name = '{name}'")
    print([r[0] for r in cursor.fetchall()])

print_table('patient_registration')
print_table('receptionist_inpatient_admission')
