import os
import re

directory = '/Users/harikeshansundaramoorthy/Hospital-Management-System/Frontend/src/features/lab'

for root, _, files in os.walk(directory):
    for file in files:
        if file.endswith('.jsx') or file.endswith('.js'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r') as f:
                content = f.read()
            
            # Remove toast: true, position: 'top-end', etc.
            new_content = re.sub(r'toast:\s*true\s*,?\s*', '', content)
            new_content = re.sub(r'position:\s*[\'"]top-end[\'"]\s*,?\s*', '', new_content)
            
            if new_content != content:
                with open(filepath, 'w') as f:
                    f.write(new_content)
                print(f"Updated {filepath}")
