file_path = "Frontend/src/features/nurse/utils/nurseAccess.js"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# I will just add '/nurse/admissions' to the baseRoutes so it's globally allowed to see the restriction page!
old_base_routes = "const baseRoutes = ['/nurse', '/nurse/settings', '/nurse/notifications'];"
new_base_routes = "const baseRoutes = ['/nurse', '/nurse/settings', '/nurse/notifications', '/nurse/admissions', '/nurse/ward-admission'];"

if old_base_routes in content:
    content = content.replace(old_base_routes, new_base_routes)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Updated nurseAccess.js to allow access to admissions pages globally")
else:
    print("Could not find the baseRoutes line.")
