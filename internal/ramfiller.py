# low ram testing file
import sys
import time
import psutil

def fr(gb):
    if not isinstance(gb, (int, float)) or gb <= 0:
        print("no positive gb_to_fill")
        return

    gb_bytes = gb * 1024**3
    c_size = 64 * 1024 * 1024  # 64 mb chunks
    alloc_mem = []
    
    SMB = 512 * 1024 * 1024 # 512 mb safety chunk

    print(f"allocating {gb:.2f} gb of ram")
    
    try:
        alloc_b = 0
        while alloc_b < gb_bytes:
            available_mem = psutil.virtual_memory().available
            if available_mem - c_size < SMB:
                print(f"\nss: ram running low.")
                print("stopping alloc for better stability.")
                break

            alloc_mem.append(bytearray(c_size))
            alloc_b += c_size
            
            progress = alloc_b / (1024**3)
            sys.stdout.write(f"\rallocated: {progress:.2f} / {gb:.2f} GB")
            sys.stdout.flush()

        final_alloc_gb = alloc_b / (1024**3)
        print(f"\nsuccessful with allocating {final_alloc_gb:.2f} gb of ram.")
        print("ctrlc to close")

        while True:
            time.sleep(1)

    except MemoryError:
        final_alloc_gb = alloc_b / (1024**3)
        print(f"\ne: out of memory after allocating {final_alloc_gb:.2f} gb of ram.")
        print("UNSTABLE! exiting for SAFETY.")
    except KeyboardInterrupt:
        print("exiting and releasing")
    finally:
        pass

if __name__ == "__main__":
    try:
        gb_to_fill = 30
        fr(gb_to_fill)
    except Exception as e:
        print(f"unexpected....: {e}")
        sys.exit(1)