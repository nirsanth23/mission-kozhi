import sys
import codecs

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with codecs.open(file_path, 'r', 'utf-8') as f:
    content = f.read()

# Let's fix the end tags.
# If `</>` is already added mistakenly, let's just restore the file completely and re-apply cleanly.

# Actually, let's just find the exact string:
#         )}
#       </div>
# 
#       {/* --- Bed Transfer Modal --- */}
# If `</div>` is closed, we need:
#       </>
#     )}
#   </div>
# 
#   {/* --- Bed Transfer Modal --- */}

# Let's just find the Modal string and replace the text exactly before it.
target_str = """      </div>

      {/* --- Bed Transfer Modal --- */}"""

replace_str = """          </>
        )}
      </div>

      {/* --- Bed Transfer Modal --- */}"""

if target_str in content:
    content = content.replace(target_str, replace_str)
    with codecs.open(file_path, 'w', 'utf-8') as f:
        f.write(content)
    print("Fixed!")
else:
    print("Not found! trying to see if I already replaced it with something else.")

    # Check if `        )}` is present at the end of the file.
    if "          </>\n        )}\n      </div>\n    </NurseLayout>\n  );\n}" in content:
        # Revert the wrong end
        content = content.replace("          </>\n        )}\n      </div>\n    </NurseLayout>\n  );\n}", "      </div>\n    </NurseLayout>\n  );\n}")
        if target_str in content:
            content = content.replace(target_str, replace_str)
            with codecs.open(file_path, 'w', 'utf-8') as f:
                f.write(content)
            print("Fixed on second try!")
        else:
            print("Still not found!")
    else:
        print("Wrong end not found either.")

