import sys

file_path = 'Backend/src/main/java/com/hms/Backend/admin/model/Bed.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# I will insert private String departmentCategory; after private String department;
insertion = """
    @Column(name = "department_category", length = 150)
    private String departmentCategory;
"""

content = content.replace("private String department;\n", "private String department;\n" + insertion)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Added departmentCategory to Bed.java")
