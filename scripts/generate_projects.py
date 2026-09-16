import os
import sys

cwd = os.getcwd()
fpath = os.path.join(cwd, 'src', 'components', 'desktop', 'apps', 'ProjectsApp.tsx')
os.makedirs(os.path.dirname(fpath), exist_ok=True)

print(f"Target: {fpath}")
print("Script ready")