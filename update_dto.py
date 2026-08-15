import re
file_path = "Backend/src/main/java/com/hms/Backend/nurse/dto/NurseContextDto.java"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Add field
content = content.replace("private String assignedWardCode;", "private String assignedWardCode;\n    private List<String> allAssignedWardCodes = new java.util.ArrayList<>();")

# Add getter and setter
getter_setter = """
    public List<String> getAllAssignedWardCodes() { return allAssignedWardCodes; }
    public void setAllAssignedWardCodes(List<String> allAssignedWardCodes) { this.allAssignedWardCodes = allAssignedWardCodes; }
"""
content = content.replace("public String getAssignedWardCode() { return assignedWardCode; }", getter_setter + "\n    public String getAssignedWardCode() { return assignedWardCode; }")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated NurseContextDto.java")
