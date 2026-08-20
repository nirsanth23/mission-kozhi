import os
import re

directory = '/Users/harikeshansundaramoorthy/Hospital-Management-System/Frontend/src/features/lab'

for root, _, files in os.walk(directory):
    for file in files:
        if file.endswith('.jsx') or file.endswith('.js'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r') as f:
                content = f.read()
            
            if 'Swal.fire' in content or 'import Swal from' in content:
                # Replace Swal.fire with customSwal.fire
                new_content = content.replace('Swal.fire', 'customSwal.fire')
                
                # Replace import Swal from 'sweetalert2' or similar
                # We need to compute the relative path to customSwal.js
                # the file is at /.../Frontend/src/features/lab/pages/X.jsx
                # customSwal is at /.../Frontend/src/utils/customSwal.js
                rel_levels = filepath.count('/') - directory.count('/') + 1
                prefix = '../' * rel_levels
                customswal_path = prefix + 'utils/customSwal'
                
                # if customSwal is already imported, we might not need to import again
                # let's just do a naive replace of the import
                if 'import customSwal' not in new_content:
                    new_content = re.sub(r'import Swal from [\'"]sweetalert2[\'"];?', f'import customSwal from "{customswal_path}";', new_content)
                else:
                    new_content = re.sub(r'import Swal from [\'"]sweetalert2[\'"];?\n', '', new_content)

                with open(filepath, 'w') as f:
                    f.write(new_content)
                print(f"Updated {filepath}")
