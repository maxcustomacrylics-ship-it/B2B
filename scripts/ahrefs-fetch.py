import json, subprocess, sys, time, os, urllib.request, shutil

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
URL = sys.argv[1] if len(sys.argv)>1 else "https://app.ahrefs.com/site-audit/10249695/overview"
PORT = 9333
PROFILE = os.environ.get("AHREFS_PROFILE") or os.path.abspath(".work/ahrefs/profile")
os.makedirs(PROFILE, exist_ok=True)

cmd = [EDGE, "--headless=new", "--disable-gpu", f"--remote-debugging-port={PORT}",
       f"--user-data-dir={PROFILE}", "about:blank"]
p = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(3)
try:
    targets = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list"))
    page = [t for t in targets if t["type"]=="page"][0]
    ws = page["webSocketDebuggerUrl"]
except Exception as e:
    print("NO TARGET", e); p.terminate(); sys.exit(1)

import socket, base64, os as _os, struct
def ws_connect(url):
    # minimal websocket client
    from urllib.parse import urlparse
    u = urlparse(url)
    s = socket.create_connection((u.hostname, u.port))
    key = base64.b64encode(_os.urandom(16)).decode()
    req = (f"GET {u.path} HTTP/1.1\r\nHost: {u.hostname}:{u.port}\r\n"
           f"Upgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\n"
           f"Sec-WebSocket-Version: 13\r\n\r\n")
    s.sendall(req.encode())
    buf=b""
    while b"\r\n\r\n" not in buf:
        buf += s.recv(4096)
    return s

class WS:
    def __init__(self, s):
        self.s=s; self.buf=b""
    def send(self, data):
        payload = data.encode()
        hdr = bytearray([0x81])
        n = len(payload)
        mask = _os.urandom(4)
        if n < 126: hdr.append(0x80 | n)
        elif n < 65536: hdr.append(0x80|126); hdr += struct.pack(">H", n)
        else: hdr.append(0x80|127); hdr += struct.pack(">Q", n)
        hdr += mask
        hdr += bytes(b ^ mask[i%4] for i,b in enumerate(payload))
        self.s.sendall(bytes(hdr))
    def recv(self):
        while True:
            b1 = self.s.recv(2)
            if not b1: return None
            b2 = b1[1]
            ln = b2 & 0x7f
            data=b""
            if ln==126: ln = struct.unpack(">H", self.s.recv(2))[0]
            elif ln==127: ln = struct.unpack(">Q", self.s.recv(8))[0]
            while len(data)<ln:
                data += self.s.recv(ln-len(data))
            if (b1[0] & 0x0f) in (1,2):
                return data.decode("utf-8","replace")
            if (b1[0] & 0x0f) == 9:  # ping
                continue

sock = ws_connect(ws)
w = WS(sock)
_id = [0]
def cmd(method, params=None, wait=30):
    _id[0]+=1
    mid=_id[0]
    w.send(json.dumps({"id":mid,"method":method,"params":params or {}}))
    t0=time.time()
    while time.time()-t0 < wait:
        msg = w.recv()
        if msg is None: break
        try: m=json.loads(msg)
        except: continue
        if m.get("id")==mid:
            return m
    return None

cmd("Page.enable")
cmd("Runtime.enable")
cmd("Page.navigate", {"url": URL})
time.sleep(12)
r = cmd("Runtime.evaluate", {"expression":"document.body.innerText","returnByValue":True}, wait=30)
out = ""
if r and "result" in r:
    out = r["result"]["result"].get("value","")
print(out[:20000])
print("=== TITLE ===")
r2 = cmd("Runtime.evaluate", {"expression":"document.title + ' | ' + location.href","returnByValue":True})
if r2: print(r2["result"]["result"].get("value"))
p.terminate()
