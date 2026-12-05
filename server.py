#!/usr/bin/env python3
"""
MONOPOLIST multiplayer server: leaderboard, chat and raids.

No installs needed, just Python 3:
    python3 server.py            # port 8777
    python3 server.py 9000       # custom port

It also serves the game itself, so friends on the same Wi-Fi can open
http://<your-computer's-IP>:8777 and play together.
"""
import json, os, random, secrets, socket, sys, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = HERE                                       # the game folder
DATA = os.environ.get('DATA_PATH') or os.path.join(HERE, 'data.json')   # set DATA_PATH to keep data on a disk
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get('PORT', 8777))

ONLINE_SECS = 30          # "online" if seen in the last 30 seconds
RAID_COOLDOWN = 30        # seconds between raids for one attacker
SHIELD_SECS = 180         # protection after being raided (like a Clash shield)
MAX_PLAYERS_SHOWN = 50

lock = threading.Lock()
state = {'players': {}, 'chat': []}
if os.path.exists(DATA):
    try:
        with open(DATA) as f:
            state = json.load(f)
    except Exception:
        pass


def save_loop():
    while True:
        time.sleep(20)
        with lock:
            snap = json.dumps(state)
        tmp = DATA + '.tmp'
        with open(tmp, 'w') as f:
            f.write(snap)
        os.replace(tmp, DATA)


def clean_str(v, n):
    return str(v or '').strip()[:n]


def clean_num(v, lo=0.0, hi=1e18):
    try:
        x = float(v)
    except (TypeError, ValueError):
        return lo
    if x != x:  # NaN
        return lo
    return max(lo, min(hi, x))


def public(p):
    return {k: p.get(k) for k in ('id', 'name', 'company', 'industry', 'color', 'trophies', 'netWorth', 'year', 'share')}


PRIVATE = ('/server.py', '/data.json', '/electron.js', '/node_modules', '/dist', '/.git', '/package', '/render.yaml', '/README')


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json', '.js': 'text/javascript'}

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):
        pass

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def send_json(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split('?')[0] == '/api/health':
            return self.send_json({'ok': True, 'players': len(state['players'])})
        if self.path.startswith(PRIVATE):   # only serve the game, not the server's data or build files
            return self.send_json({'error': 'not found'}, 404)
        return super().do_GET()

    def do_POST(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 20000:
            return self.send_json({'error': 'too big'}, 413)
        try:
            body = json.loads(self.rfile.read(n) or b'{}')
        except Exception:
            return self.send_json({'error': 'bad json'}, 400)
        route = self.path.split('?')[0]
        fn = {'/api/hello': self.hello, '/api/sync': self.sync, '/api/chat': self.chat, '/api/raid': self.raid}.get(route)
        if not fn:
            return self.send_json({'error': 'unknown endpoint'}, 404)
        with lock:
            try:
                res, code = fn(body)
            except Exception as e:
                res, code = {'error': 'server error: %s' % e}, 500
        self.send_json(res, code)

    # ----- helpers -----
    def auth(self, b):
        p = state['players'].get(str(b.get('id')))
        if not p or p.get('token') != b.get('token'):
            return None
        return p

    # ----- endpoints -----
    def hello(self, b):
        p = self.auth(b)
        if not p:
            pid = secrets.token_hex(6)
            p = {'id': pid, 'token': secrets.token_hex(16), 'trophies': 0, 'netWorth': 0, 'cash': 0,
                 'defense': 0, 'inbox': [], 'shieldUntil': 0, 'lastRaid': 0}
            state['players'][pid] = p
        p['name'] = clean_str(b.get('name'), 24) or 'Tycoon'
        p['company'] = clean_str(b.get('company'), 32) or 'Company'
        p['industry'] = clean_str(b.get('industry'), 16)
        p['color'] = clean_str(b.get('color'), 7)
        p['lastSeen'] = time.time()
        return {'id': p['id'], 'token': p['token']}, 200

    def sync(self, b):
        p = self.auth(b)
        if not p:
            return {'error': 'please reconnect'}, 401
        p['name'] = clean_str(b.get('name'), 24) or p['name']
        p['company'] = clean_str(b.get('company'), 32) or p['company']
        p['industry'] = clean_str(b.get('industry'), 16)
        p['color'] = clean_str(b.get('color'), 7)
        p['trophies'] = int(clean_num(b.get('trophies'), 0, 100000))
        p['netWorth'] = clean_num(b.get('netWorth'))
        p['cash'] = clean_num(b.get('cash'))
        p['share'] = clean_num(b.get('share'), 0, 1)
        p['year'] = int(clean_num(b.get('year'), 0, 9999))
        p['defense'] = clean_num(b.get('defense'))
        p['lastSeen'] = time.time()
        inbox, p['inbox'] = p.get('inbox', []), []
        now = time.time()
        players = sorted(state['players'].values(), key=lambda x: -x.get('trophies', 0))
        return {
            'leaderboard': [public(x) for x in players[:MAX_PLAYERS_SHOWN]],
            'online': [public(x) for x in players if now - x.get('lastSeen', 0) < ONLINE_SECS and x['id'] != p['id']],
            'chat': state['chat'][-40:],
            'inbox': inbox,
        }, 200

    def chat(self, b):
        p = self.auth(b)
        if not p:
            return {'error': 'please reconnect'}, 401
        text = clean_str(b.get('text'), 200)
        if text:
            state['chat'].append({'name': p['name'], 'text': text, 't': time.time()})
            state['chat'] = state['chat'][-100:]
        return {'ok': True}, 200

    def raid(self, b):
        a = self.auth(b)
        if not a:
            return {'error': 'please reconnect'}, 401
        t = state['players'].get(str(b.get('target')))
        now = time.time()
        if not t or t['id'] == a['id']:
            return {'error': 'no such target'}, 400
        if now - a.get('lastRaid', 0) < RAID_COOLDOWN:
            return {'error': 'your raiders are resting (%ds)' % int(RAID_COOLDOWN - (now - a['lastRaid']))}, 429
        if t.get('shieldUntil', 0) > now:
            return {'error': '%s has a shield up for %ds' % (t['name'], int(t['shieldUntil'] - now))}, 409
        budget = clean_num(b.get('budget'))
        power = min(clean_num(b.get('power')), budget * 1.5)
        a['lastRaid'] = now
        attack = power * random.uniform(0.6, 1.4)
        defend = max(1.0, t.get('defense', 0)) * random.uniform(0.6, 1.4)
        if attack > defend:
            loot = min(budget * 1.5, t.get('cash', 0) * 0.08)
            t['cash'] = max(0, t.get('cash', 0) - loot)
            t['shieldUntil'] = now + SHIELD_SECS
            t.setdefault('inbox', []).append({'type': 'raided', 'by': a['name'], 'loot': loot, 'trophies': -20})
            return {'won': True, 'loot': loot, 'trophies': 25, 'target': t['name']}, 200
        t.setdefault('inbox', []).append({'type': 'defended', 'by': a['name'], 'trophies': 10})
        return {'won': False, 'loot': 0, 'trophies': -10, 'target': t['name']}, 200


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return '127.0.0.1'


if __name__ == '__main__':
    threading.Thread(target=save_loop, daemon=True).start()
    srv = ThreadingHTTPServer(('0.0.0.0', PORT), partial(Handler, directory=ROOT))
    print('🎩 MONOPOLIST server running!')
    print('   You:              http://localhost:%d' % PORT)
    print('   Friends (Wi-Fi):  http://%s:%d' % (lan_ip(), PORT))
    print('   Press Ctrl+C to stop.')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\nBye!')
