"""
체크리스트 로컬 서버 (표준 라이브러리만 사용, pip 설치 불필요)

- 같은 폴더의 index.html / style.css / app.js 를 제공
- 체크리스트 내용은 같은 폴더의 data.json 파일에 저장
  (브라우저 캐시를 지워도 내용이 남음, 바로 전 저장본은 data.bak.json)
- 내 PC(127.0.0.1)에서만 접속 가능

실행: python server.py   (run.bat 이 자동으로 실행함)
"""
import json
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HOST = "127.0.0.1"
PORT = 8765
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, "data.json")
BACKUP_FILE = os.path.join(BASE_DIR, "data.bak.json")
STATIC_FILES = {"/", "/index.html", "/style.css", "/app.js"}
MAX_BODY = 5 * 1024 * 1024  # 5MB


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass  # 콘솔 로그 끄기

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, status, body):
        raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/data":
            if not os.path.exists(DATA_FILE):
                return self.send_json(404, {"error": "no data"})
            with open(DATA_FILE, encoding="utf-8") as f:
                return self.send_json(200, json.load(f))
        if path == "/api/ping":
            return self.send_json(200, {"app": "todo-checklist"})
        if path not in STATIC_FILES:
            return self.send_error(404)
        return super().do_GET()

    def do_PUT(self):
        if self.path.split("?")[0] != "/api/data":
            return self.send_error(404)
        length = int(self.headers.get("Content-Length", 0))
        if length <= 0 or length > MAX_BODY:
            return self.send_json(400, {"error": "bad size"})
        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
        except ValueError:
            return self.send_json(400, {"error": "bad json"})
        if not isinstance(body, dict) or not isinstance(body.get("sections"), list):
            return self.send_json(400, {"error": "bad format"})

        # 임시 파일에 쓴 뒤 교체: 저장 도중 꺼져도 기존 파일이 깨지지 않음
        tmp = DATA_FILE + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(body, f, ensure_ascii=False, indent=2)
        if os.path.exists(DATA_FILE):
            os.replace(DATA_FILE, BACKUP_FILE)
        os.replace(tmp, DATA_FILE)
        return self.send_json(200, {"ok": True})


def main():
    handler = partial(Handler, directory=BASE_DIR)
    try:
        server = ThreadingHTTPServer((HOST, PORT), handler)
    except OSError:
        # 이미 실행 중이면 그대로 종료 (run.bat 은 창만 다시 엶)
        sys.exit(0)
    server.serve_forever()


if __name__ == "__main__":
    main()
