# todo-checklist

답답해서 내가 만든 투두리스트 앱!!<br>
브라우저에서 쓰는 가벼운 체크리스트. 별도 설치 없이 동작합니다.

## 실행

- **Windows**: `run.bat` 더블클릭 → Edge(없으면 Chrome) 앱 창으로 열림
  - Python이 있으면 로컬 서버(`server.py`, 표준 라이브러리만 사용)를 띄우고 내용을 `data.json` 파일에 저장
  - Python이 없으면 `index.html`을 직접 열고 브라우저 localStorage에 저장
- 그 외: `python server.py` 실행 후 http://127.0.0.1:8765 접속, 또는 `index.html` 직접 열기

모든 파일은 같은 폴더에 두어야 합니다.

## 사용법

| 키 | 동작 |
|---|---|
| Enter | 다음 항목 추가 (커서 뒤 글자는 새 항목으로) |
| Shift+Enter | 항목 안에서 줄바꿈 |
| Backspace (빈 항목) | 항목 삭제 |
| ↑ ↓ | 항목 이동 |
| Ctrl+Enter | 완료 체크 |

- 체크박스 클릭 시 완료 처리 (취소선 + 흐리게)
- 내용 자동 저장 (서버 모드: `data.json` + 직전 저장본 `data.bak.json`, 파일 모드: localStorage)
- `마크다운 복사`로 `- [ ]` 형식 백업

## 구성

```
index.html  화면 구조
style.css   스타일 (색상은 :root 변수에서 변경)
app.js      동작 (저장, 키 입력, 렌더링)
server.py   로컬 저장 서버 (127.0.0.1 전용)
run.bat     Windows 실행 스크립트
```
