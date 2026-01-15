import ctypes
import os
import sys
import time

# Expect RamMap.exe to be in the same directory as the script.
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
RAMMAP_EXE = os.path.join(SCRIPT_DIR, "RamMap.exe")

def clear_standby_cache():
    """
    Run RAMMap to clear the standby file cache by requesting elevation via UAC.
    """
    print("Requesting administrator privileges to clear system file cache...")
    try:
        # Use ShellExecuteW to run RamMap with the 'runas' verb, which triggers UAC.
        ret = ctypes.windll.shell32.ShellExecuteW(
            None,           # hwnd: parent window handle
            "runas",        # lpOperation: verb, 'runas' for elevation
            RAMMAP_EXE,     # lpFile: the executable to run
            "-Et",          # lpParameters: command-line arguments
            None,           # lpDirectory: working directory
            1               # nShowCmd: show the window normally (SW_SHOWNORMAL) 
        )

        # ShellExecuteW returns a value > 32 on success.
        if ret > 32:
            print("RAMMap command issued. Waiting a moment for it to complete...")
            time.sleep(3)  # Give RamMap a few seconds to execute.
            print("System file cache should now be cleared.")
            return True
        else:
            error_message = f"Failed to launch RamMap.exe. Error code: {ret}. This may mean the UAC prompt was canceled."
            print(error_message)
            return False
            
    except Exception as e:
        print(f"An unexpected error occurred while trying to run RamMap: {e}")
        return False

if __name__ == "__main__":
    if not os.path.exists(RAMMAP_EXE):
        print(f"Error: {os.path.basename(RAMMAP_EXE)} not found in the script directory: {SCRIPT_DIR}")
        sys.exit(1)

    # Call the function to actually clear the cache
    if not clear_standby_cache():
        sys.exit(1)