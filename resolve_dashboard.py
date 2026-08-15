import re

file_path = "Frontend/src/features/nurse/pages/NurseDashboard.jsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# First conflict block
# <<<<<<< HEAD
#    
#    
#    
#    
# =======
#    const [tasks, setTasks] = useState([]);
# ...
# >>>>>>> 311acf0...

block1 = re.compile(r'<<<<<<< HEAD\s*=======\s*const \[tasks, setTasks\].*?>>>>>>> [a-f0-9]+', re.DOTALL)
content = block1.sub('', content)

# Second conflict block
# <<<<<<< HEAD
#            } catch (error) {
# =======
#        fetchTasks();
# ...
# >>>>>>> 311acf0...

block2 = re.compile(r'<<<<<<< HEAD\s*\} catch \(error\) \{\s*=======\s*fetchTasks\(\);.*?\} catch \(error\) \{.*?>>>>>>> [a-f0-9]+', re.DOTALL)
content = block2.sub('      } catch (error) {', content)


# Third conflict block (the modal)
# <<<<<<< HEAD
# =======
#        {/* Add Custom Task Modal */}
# ...
# >>>>>>> 311acf0...

block3 = re.compile(r'<<<<<<< HEAD\s*=======\s*\{\/\* Add Custom Task Modal \*\/\}.*?>>>>>>> [a-f0-9]+', re.DOTALL)
content = block3.sub('', content)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Conflicts resolved in NurseDashboard.jsx")
