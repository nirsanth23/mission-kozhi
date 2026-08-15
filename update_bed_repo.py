import re
file_path = "Backend/src/main/java/com/hms/Backend/admin/repository/BedRepository.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

new_method = "List<Bed> findByWardUnitIn(List<String> wardUnits);"

if "findByWardUnitIn" not in content:
    content = content.replace("List<Bed> findByWardUnit(String wardUnit);", "List<Bed> findByWardUnit(String wardUnit);\n    " + new_method)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated BedRepository.java")
