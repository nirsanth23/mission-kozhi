import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# I need to insert a </div> after the Urgent Patient Alerts section, before Bottom: Patient Census
# Right now it looks like:
#               </div>
#             </div>
#
#           {/* ??? Bottom: Patient Census (My Load) ??? */}

target = """              </div>
            </div>

        {/* ??? Bottom: Patient Census (My Load) ??? */}"""

# The '???' is because of encoding, I will just use replace with exact match from the file
target2 = """              </div>
            </div>

        {/* """

content = content.replace(
"""              </div>
            </div>

        {/*""",
"""              </div>
            </div>
          </div>

        {/*""")

# Wait, let's just use re to insert </div> before the Bottom: Patient Census comment
import re
content = re.sub(r'(?=\s*\{\/\* .*? Bottom: Patient Census)', '\n          </div>\n', content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Inserted missing closing div tag")
