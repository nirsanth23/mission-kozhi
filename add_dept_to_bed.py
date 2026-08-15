import sys

file_path = 'Backend/src/main/java/com/hms/Backend/admin/model/Bed.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# I will insert private String department; after private Long departmentId;
insertion = """
    @Column(name = "department", length = 150)
    private String department;
"""

content = content.replace("private Long departmentId;\n", "private Long departmentId;\n" + insertion)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Added department to Bed.java")
