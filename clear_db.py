import psycopg2

try:
    conn = psycopg2.connect("dbname=hms_db user=postgres password=postgres host=localhost")
    cur = conn.cursor()
    
    # Delete from consultation_rooms
    cur.execute("DELETE FROM consultation_rooms;")
    
    # Delete from beds
    cur.execute("DELETE FROM beds;")
    
    conn.commit()
    print("Deleted all records from consultation_rooms and beds.")
    
    cur.close()
    conn.close()
except Exception as e:
    print(f"Error: {e}")
