import sys, os, json, threading, tempfile, urllib.request, urllib.error
sys.path.insert(0, sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import server
tmp = tempfile.mkdtemp()
server.DATA_DIR = tmp
server.DB_FILE = os.path.join(tmp, "family_db.json")
httpd = server.ThreadedTCPServer(("127.0.0.1", 0), server.CustomHandler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{port}"
res = {"pass": 0, "fail": 0}
def ok(c, name):
    res["pass" if c else "fail"] += 1
    print(("PASS " if c else "FAIL ") + name)
def call(path, method="GET", body=None, headers=None):
    h = dict(headers or {})
    data = None
    if body is not None:
        data = json.dumps(body).encode(); h["Content-Type"] = "application/json"
    req = urllib.request.Request(base + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            return r.status, dict(r.headers), json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), None
PROXY = {"CF-Connecting-IP": "203.0.113.9"}
AUTH = {"X-Family-Auth": "7979"}
s, h, b = call("/api/family"); ok(s == 200, "local request without PIN is allowed (direct localhost)")
s, h, b = call("/api/family", headers=PROXY); ok(s == 401, "tunneled request without PIN is rejected")
s, h, b = call("/api/family", headers={**PROXY, **AUTH}); ok(s == 200, "tunneled request with PIN header is accepted")
s, h, b = call("/api/family?pin=7979", headers=PROXY); ok(s == 401, "PIN in query string is no longer accepted")
ok("Access-Control-Allow-Origin" not in h and "access-control-allow-origin" not in {k.lower() for k in h}, "no wildcard CORS header")
s, h, b = call("/api/verify_pin", "POST", {"pin": "7979"}); ok(s == 200 and b == {"valid": True}, "verify_pin does not echo the PIN")
# sticker -> unread queue, count header, ack
s, h, b = call("/api/sticker", "POST", {"targetChild": "eunchan", "giver": "dad", "title": "t", "reason": "r"}, AUTH)
sid = b["sticker"]["id"]; ok(s == 200 and b["newStampsCount"] == 1, "sticker increments server stamps")
s, h, b = call("/api/check_stickers?child=eunchan", headers=AUTH)
hl = {k.lower(): v for k, v in h.items()}
ok(len(b) == 1 and hl.get("x-stamps-count") == "1", "check_stickers returns sticker and X-Stamps-Count")
s, h, b = call("/api/check_stickers?child=eunchan", headers=AUTH); ok(len(b) == 1, "check_stickers does NOT consume the queue")
s, h, b = call("/api/ack_stickers", "POST", {"childId": "eunchan", "ids": [sid]}, AUTH); ok(b["remaining"] == 0, "ack removes the delivered sticker")
s, h, b = call("/api/check_stickers?child=eunchan", headers=AUTH); ok(b == [], "queue empty after ack")
# quiz stamps
s, h, b = call("/api/stamp", "POST", {"childId": "eunchan", "delta": 2}, AUTH); ok(b["stampsCount"] == 3, "stamp delta adds")
s, h, b = call("/api/stamp", "POST", {"childId": "eunchan", "delta": 50}, AUTH); ok(b["stampsCount"] == 10, "stamp delta is clamped to max 10")
s, h, b = call("/api/stamp", "POST", {"childId": "eunchan", "delta": -99}, AUTH); ok(b["stampsCount"] == 0, "stamp never goes below 0")
s, h, b = call("/api/stamp", "POST", {"childId": "eunchan", "delta": "x"}, AUTH); ok(s == 200 and b["stampsCount"] == 0, "bad delta is ignored")
# activities & analytics categories
for cat in ("brain", "story", "typing", "world"):
    call("/api/activity", "POST", {"childId": "eunwoo", "title": "t", "category": cat}, AUTH)
s, h, b = call("/api/family", headers=AUTH)
cc = b["analytics"]["eunwoo"]["categoryCounts"]
ok(all(cc[k] == 1 for k in ("brain", "story", "typing", "world")) and cc["other"] == 0, "new categories are counted, none fall into other")
# concurrency: 40 parallel stamp requests keep a consistent total
call("/api/reset_stamps", "POST", {"childId": "eunwoo"}, AUTH)
ts = [threading.Thread(target=lambda: call("/api/stamp", "POST", {"childId": "eunwoo", "delta": 1}, AUTH)) for _ in range(40)]
[t.start() for t in ts]; [t.join() for t in ts]
s, h, b = call("/api/family", headers=AUTH); ok(b["profiles"]["eunwoo"]["stampsCount"] == 10, "parallel requests do not lose updates (clamped at 10)")
# brute force lockout
for _ in range(25): call("/api/family", headers={**PROXY, "X-Family-Auth": "0000"})
s, h, b = call("/api/family", headers={**PROXY, **AUTH}); ok(s == 401, "repeated wrong PINs lock out that client temporarily")
s, h, b = call("/api/family"); ok(s == 200, "local user is not affected by the lockout")
print(f"\n{res['pass']} passed, {res['fail']} failed")
sys.exit(1 if res["fail"] else 0)
