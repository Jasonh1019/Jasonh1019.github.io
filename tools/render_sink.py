"""Dev-only: receives still renders POSTed by /lab/hub/ and writes them to public/images/hub/.
POST /save?name=<file.webp>  body = image bytes. Only plain file names are accepted."""
import http.server, os, re, sys
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'images', 'hub')
os.makedirs(OUT, exist_ok=True)
class H(http.server.BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', 'http://localhost:4321')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()
    def do_POST(self):
        m = re.search(r'name=([A-Za-z0-9_-]+\.(webp|png))$', self.path)
        if not m:
            self.send_response(400); self._cors(); self.end_headers(); return
        n = int(self.headers.get('Content-Length', 0))
        data = self.rfile.read(n)
        with open(os.path.join(OUT, m.group(1)), 'wb') as f:
            f.write(data)
        self.send_response(200); self._cors(); self.end_headers()
        self.wfile.write(f'saved {m.group(1)} {len(data)}'.encode())
    def log_message(self, *a):
        sys.stderr.write('%s\n' % (a[1] if len(a) > 1 else a))
http.server.HTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8799), H).serve_forever()
