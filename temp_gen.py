import os
import sys

# Get the correct path
cwd = os.getcwd()
fpath = os.path.join(cwd, 'src', 'components', 'desktop', 'apps', 'ProjectsApp.tsx')

# Create the directory if needed
os.makedirs(os.path.dirname(fpath), exist_ok=True)

print(f"Target file: {fpath}")
print(f"Directory exists: {os.path.isdir(os.path.dirname(fpath))}")
