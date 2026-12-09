# todo-checklist

답답해서 내가 만든 투두리스트 앱!!<br>
브라우저에서 쓰는 가벼운 체크리스트. 설치 없이 바로 돌아감.

## 실행

- **Windows**: `run.bat` 더블클릭하면 Edge(없으면 Chrome) 앱 창으로 열림
  - Python 있으면 로컬 서버(`server.py`, 표준 라이브러리만 씀) 띄우고 `data.json` 파일에 저장
  - Python 없으면 `index.html` 바로 열고 브라우저 localStorage에 저장
- 그 외: `python server.py` 실행하고 http://127.0.0.1:8765 접속, 아니면 `index.html` 그냥 열기

파일은 전부 같은 폴더에 둬야 함.

### 아이폰 (홈 화면 앱)

`mobile/` 폴더가 아이폰용 버전. 앱스토어 없이 나만 씀.

1. 저장소 Settings → Pages → Branch `main` / `/ (root)` 선택하고 Save
2. 아이폰 Safari로 https://betadecay0.github.io/todo-checklist/mobile/ 접속
3. 공유 버튼 → **홈 화면에 추가**

- 주소창 없이 앱처럼 열리고, 한 번 열면 오프라인에서도 됨
- 내용은 폰 안(localStorage)에만 저장됨 → 가끔 `마크다운 복사`로 백업
- 홈 화면 앱과 Safari는 저장 공간이 따로라서 내용이 서로 안 보임

## 사용법

| 키 | 동작 |
|---|---|
| Enter | 다음 항목 추가 (커서 뒤 글자는 새 항목으로 넘어감) |
| Shift+Enter | 항목 안에서 줄바꿈 |
| Backspace (빈 항목) | 항목 삭제 |
| ↑ ↓ | 항목 이동 |
| Ctrl+Enter | 완료 체크 |

- 체크박스 누르면 완료 처리 (취소선 + 흐리게)
- 자동 저장 (서버 모드: `data.json` + 직전 저장본 `data.bak.json` / 파일 모드: localStorage)
- `마크다운 복사`로 `- [ ]` 형식 백업 가능

## 구성

```
index.html  화면 구조
style.css   스타일 (색은 :root 변수에서 바꾸면 됨)
app.js      동작 (저장, 키 입력, 렌더링)
server.py   로컬 저장 서버 (127.0.0.1에서만 접속됨)
run.bat     Windows 실행 스크립트
mobile/     아이폰 홈 화면 앱 버전 (manifest, 아이콘, 오프라인 캐시 포함)
```
