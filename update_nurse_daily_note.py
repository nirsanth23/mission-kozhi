file_path = "Backend/src/main/java/com/hms/Backend/nurse/model/NurseDailyNote.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

old_fields = """    @Column(name = "nurse_name")
    private String nurseName;

    private String shift;"""

new_fields = """    @Column(name = "nurse_name")
    private String nurseName;

    private String shift;

    @Column(name = "note_category")
    private String category;

    @Column(name = "priority")
    private String priority;"""

if old_fields in content:
    content = content.replace(old_fields, new_fields)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Updated NurseDailyNote.java")
else:
    print("Could not find the target string in NurseDailyNote.java")
