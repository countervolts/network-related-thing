"""
port blocking for testing fallback
"""

import socket
import sys
import time
import signal

def block_port(port=8080):
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind(('127.0.0.1', port))
        sock.listen(1)
        
        print(f"[+] Port {port} is now blocked")
        print(f"[*] Listening on 127.0.0.1:{port}")
        print("[*] Press Ctrl+C to release the port")
        
        # Keep the socket open indefinitely
        while True:
            time.sleep(1)
            
    except OSError as e:
        print(f"[-] Failed to block port {port}: {e}")
        print(f"[!] Port {port} might already be in use")
        sys.exit(1)
    except KeyboardInterrupt:
        print(f"\n[*] Releasing port {port}")
        sock.close()
        sys.exit(0)
    finally:
        if 'sock' in locals():
            sock.close()

def main():
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            print("Usage: python portblocker.py [port]")
            print("Example: python portblocker.py 8080")
            sys.exit(1)
    else:
        port = 8080
    
    # Handle Ctrl+C gracefully
    signal.signal(signal.SIGINT, lambda s, f: sys.exit(0))
    
    print(f"Port Blocker - Testing port fallback behavior")
    print(f"=" * 50)
    block_port(port)

if __name__ == '__main__':
    main()