import os
import hashlib

def is_executable(filename):
    # Check for Windows executable extensions
    return filename.lower().endswith(('.exe', '.bat', '.cmd', '.com', '.msi'))

def hash_file(filepath):
    hasher = hashlib.sha256()
    try:
        with open(filepath, 'rb') as f:
            for chunk in iter(lambda: f.read(4096), b''):
                hasher.update(chunk)
        return hasher.hexdigest()
    except Exception as e:
        print(f"Could not hash {filepath}: {e}")
        return None

def main():
    dir_path = input("Enter directory path: ").strip('"')
    if not os.path.isdir(dir_path):
        print("Invalid directory.")
        return

    hashes = {}
    matches = []

    for root, _, files in os.walk(dir_path):
        for file in files:
            if is_executable(file):
                full_path = os.path.join(root, file)
                file_hash = hash_file(full_path)
                if file_hash:
                    print(f"{full_path}: {file_hash}")
                    if file_hash in hashes:
                        matches.append((hashes[file_hash], full_path))
                    else:
                        hashes[file_hash] = full_path

    if matches:
        print("\nMatching executable files found (identical hashes):")
        for f1, f2 in matches:
            print(f" - {f1} <==> {f2}")
    else:
        print("\nNo matching executable files found.")

if __name__ == "__main__":
    main()