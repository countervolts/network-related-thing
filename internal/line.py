import os

def count_lines_by_extension(directory, extensions, ignore_dirs=None):
    if ignore_dirs is None:
        ignore_dirs = []
        
    line_counts = {ext: 0 for ext in extensions}
    file_counts = {ext: 0 for ext in extensions}
    file_details = {ext: [] for ext in extensions}
    all_files = []
    
    for root, _, files in os.walk(directory):
        # Skip ignored directories
        should_skip = False
        for ignore_dir in ignore_dirs:
            if ignore_dir in root.replace('\\', '/'):
                should_skip = True
                break
                
        if should_skip:
            continue
            
        for file in files:
            _, ext = os.path.splitext(file)
            ext = ext.lower()
            
            if ext in extensions:
                file_path = os.path.join(root, file)
                try:
                    with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                        lines = f.readlines()
                        line_count = len(lines)
                        line_counts[ext] += line_count
                        file_counts[ext] += 1
                        
                        # Store file details for sorting later
                        rel_path = os.path.relpath(file_path, directory)
                        file_details[ext].append((rel_path, line_count))
                        all_files.append((rel_path, line_count, ext))
                except Exception as e:
                    print(f"Error reading {file_path}: {e}")
    
    return line_counts, file_counts, file_details, all_files

def print_top_files(files, title, count=5):
    if not files:
        print(f"\n{title}: No files found.")
        return
    
    print(f"\n{title}")
    for i, item in enumerate(files[:count], 1):
        if len(item) == 3:  # (path, lines, ext)
            file_path, line_count, ext = item
            print(f"  {i}. {file_path} ({ext}) - {line_count} lines")
        else:  # (path, lines)
            file_path, line_count = item
            print(f"  {i}. {file_path} - {line_count} lines")

extensions = ['.html', '.css', '.js', '.py']

# Use parent directory instead of current directory
current_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
print(f"Analyzing directory: {current_dir}")

# Specify directories to ignore
ignore_dirs = [
    '/internal', '\\internal', 
    '/electron-wrapper', '\\electron-wrapper',
    '/build', '\\build',                 # Ignore any build folder
    '/build/server', '\\build\\server',  # Specific build subdir (kept)
    '/src/bundled', '\\src\\bundled'
]

line_counts, file_counts, file_details, all_files = count_lines_by_extension(current_dir, extensions, ignore_dirs)

print("\n" + "=" * 50)
print("CODE ANALYSIS SUMMARY")
print("=" * 50)

# Display extension statistics
print("\nFile types:")
for ext in extensions:
    print(f"  {ext}: {file_counts[ext]:4d} files, {line_counts[ext]:6d} lines")

# Display top files overall (reduced from 10 to 5)
all_files_sorted = sorted(all_files, key=lambda x: x[1], reverse=True)
print_top_files(all_files_sorted, "Top 5 longest files overall:", 5)

# Display top files by extension (reduced from 5 to 3)
for ext in extensions:
    if file_counts[ext] > 0:
        sorted_ext_files = sorted(file_details[ext], key=lambda x: x[1], reverse=True)
        print_top_files(sorted_ext_files, f"Top 3 longest {ext} files:", 3)

# Print totals at the bottom
total_lines = sum(line_counts.values())
total_files = sum(file_counts.values())
print("\n" + "=" * 50)
print(f"TOTAL: {total_files} files with {total_lines} lines of code")
print("=" * 50)