"""Local editing mode. No dependency on a previously compiled preset library."""
from http.server import HTTPServer, BaseHTTPRequestHandler
from televisions import model_source
from build import compile_model, schema, template
import hashlib, json, os
from functools import lru_cache

def source():
    text=model_source()
    return text,hashlib.sha256(text.encode()).hexdigest()[:12]

@lru_cache(maxsize=6)
def render(text,params):
    return compile_model(text,json.loads(params))

class Handler(BaseHTTPRequestHandler):
    def send(self,data,mime='application/json',status=200):
        body=data.encode('utf8')
        self.send_response(status)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        text,rev=source()
        if self.path=='/revision':return self.send(json.dumps(rev))
        if self.path=='/':
            self.send_response(302)
            self.send_header('Location','/?local')
            self.end_headers()
        elif self.path=='/?local':
            catalog=dict(fields=schema(text),revision=rev,models={},meshes={})
            self.send(template(json.dumps(catalog)),'text/html')
        else:self.send_error(404)

    def do_POST(self):
        host=f'127.0.0.1:{self.server.server_port}'
        if (self.path!='/render' or self.headers.get('Host')!=host or
            self.headers.get('Origin')!='http://'+host or self.headers.get_content_type()!='application/json'):
            return self.send_error(403)
        try:
            length=int(self.headers['Content-Length'])
            if not 0<length<=8192:raise ValueError('Invalid settings length')
            params=json.loads(self.rfile.read(length))
            text,revision=source()
            if not isinstance(params,dict) or set(params)!=set(schema(text)):raise ValueError('Reload after changing the parameter list')
            result=render(text,json.dumps(params,sort_keys=True))
            self.send(json.dumps(dict(result,revision=revision)))
        except Exception as exc:
            self.send(json.dumps(dict(error=str(exc))),status=400)

if __name__=='__main__':
    with HTTPServer(('127.0.0.1',int(os.getenv('PORT','8765'))),Handler) as server:
        print(f'Open http://127.0.0.1:{server.server_port}/',flush=True)
        server.serve_forever()
