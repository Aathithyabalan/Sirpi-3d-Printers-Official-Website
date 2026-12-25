"""Local preview: run `python serve.py`, then open http://localhost:5173"""
import functools
import http.server
import pathlib


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


handler = functools.partial(
    http.server.SimpleHTTPRequestHandler, directory=pathlib.Path(__file__).parent
)
print("Sirpi preview: http://localhost:5173  (Ctrl+C to stop)", flush=True)
Server(("127.0.0.1", 5173), handler).serve_forever()
