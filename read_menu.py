import sys

file_path = 'Frontend/src/features/nurse/utils/menuFiltering.js'

try:
    with open(file_path, 'r', encoding='utf-8') as f:
        print(f.read())
except Exception as e:
    print(f"Error: {e}")
