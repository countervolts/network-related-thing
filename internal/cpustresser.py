
"""
purpose - testing server on heavy cpu usage/slower cpus
what does it do? - stresses all cpu cores/threads
"""

import multiprocessing
import time
import sys

# worker function to stress a single core
def stress(target_percent):
    interval = 0.1
    work_time = interval * (target_percent / 100.0)
    sleep_time = interval - work_time

    if work_time <= 0:
        time.sleep(interval)
        return

    while True:
        # busy-wait to consume cpu
        start_time = time.time()
        while time.time() - start_time < work_time:
            pass
        
        # sleep for the rest of the interval
        if sleep_time > 0:
            time.sleep(sleep_time)

def cs(target_percent):
    if not isinstance(target_percent, (int, float)) or not 0 <= target_percent <= 100:
        print("no positive target_percent between 0 and 100")
        return

    num_cores = multiprocessing.cpu_count()
    print(f"starting cpu stress test on {num_cores} cores")
    print(f"target total cpu usage: {target_percent:.1f}%")
    print("ctrlc to close")

    processes = []
    try:
        # create and start a process for each core
        for _ in range(num_cores):
            p = multiprocessing.Process(target=stress, args=(target_percent,))
            p.start()
            processes.append(p)
        
        # keep main script alive
        for p in processes:
            p.join()

    except KeyboardInterrupt:
        print("\nstopping cpu stress test")
        for p in processes:
            p.terminate()
            p.join()
        print("all processes terminated")
    except Exception as e:
        print(f"unexpected....: {e}")
    finally:
        pass

if __name__ == "__main__":
    try:
        cpu_percent_to_stress = 75
        cs(cpu_percent_to_stress)
    except Exception as e:
        print(f"unexpected....: {e}")
        sys.exit(1)