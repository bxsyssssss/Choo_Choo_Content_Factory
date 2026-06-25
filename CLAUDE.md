# CLAUDE.md — 🚆 칙칙폭폭 콘텐츠 공장

이 파일은 Claude Code가 이 저장소에서 작업할 때 따르는 **최상위 안내서**입니다.
비개발 마케팅팀이 **리서치 → 콘텐츠 제작 → 성과 분석**을 한 사이트에서 운영하기 위한 도구입니다.

---

## 0. 비개발자 사용자 응대 규칙 (가장 중요)

이 프로젝트의 사용자는 **비개발자**입니다. 따라서:

- 사용자가 **비효율적이거나 위험한 방식**으로 지시하면, 그대로 따르기 전에
  **더 좋은 방법을 먼저 한국어로 쉽게 설명**하고 추천안을 제시한다. (예: "정적 사이트에 진짜 로그인 보안은 불가능 → 서버 호스팅 필요" 같은 한계를 솔직히 알린다.)
- 전문 용어는 풀어서 설명하고, 선택지가 갈리면 **추천안 1개를 분명히** 말한다.
- 되돌리기 어려운 작업(파일 삭제·배포·외부 발행)은 **실행 전에 확인**한다.
- 결과를 부풀리지 않는다. 안 된 건 안 됐다고, 임시방편이면 임시방편이라고 말한다.

> 한 줄 요약: **"시키는 대로"가 아니라 "더 나은 길을 알려주고" 진행한다.**

---

## 1. 프로젝트 개요

빌드 단계가 없는 **순수 정적 사이트 + 데이터 파일** 구조이며 GitHub Pages로 배포된다.
화면은 왼쪽 탭바로 3개 영역을 오간다:

| 탭 | 하는 일 | 연결 문서 |
| --- | --- | --- |
| 📈 리서치 | 매일/주/월 트렌드 자동 수집·열람 | `content-factory-research.md` |
| ✍️ 콘텐츠 제작 | 리서치 → 기획 → 제작 가이드 | `content-factory-create.md` |
| 📊 성과 분석 | 발행 콘텐츠의 조회·전환 추적 (크게 강조) | `content-factory-analytics.md` |

각 탭은 위 md 파일을 **그대로 화면에 렌더링**한다(리서치 탭만 데이터 대시보드).
→ 탭 내용을 바꾸려면 코드가 아니라 **해당 md 파일만 수정**하면 된다.

---

## 2. 파일 구조

```
CLAUDE_md/
├─ CLAUDE.md                          # (이 파일) 최상위 안내서
├─ index.html / style.css / app.js    # 웹 사이트 (로그인 게이트 + 3탭)
├─ content-factory-research.md        # 리서치 탭 / 엔진 설계 문서
├─ content-factory-create.md          # 콘텐츠 제작 탭 문서
├─ content-factory-analytics.md       # 성과 분석 탭 문서
├─ data/
│  ├─ index.json                      # 리서치 리포트 목록
│  ├─ reports/YYYY-MM-DD.json         # 날짜별 리서치
│  ├─ analytics.json                  # 성과 분석 KPI (선택)
│  └─ SCHEMA.md                       # 데이터 형식 정의
└─ .claude/commands/
   └─ content-factory-research.md     # 슬래시 커맨드(리서치 엔진)
```

---

## 3. 핵심 아키텍처

데이터와 표현이 분리되어 있다. 이 계약(contract)이 설계의 중심이다:

- **리서치 엔진** (`.claude/commands/content-factory-research.md`) — 슬래시 커맨드 `/content-factory-research`. WebSearch로 데이터를 모아 JSON을 쓰고 Notion에 발행하고 git push까지 한다.
- **데이터** (`data/*.json`) — 단일 진실 공급원(single source of truth).
- **웹** (`index.html` / `app.js` / `style.css`) — 데이터·md를 `fetch`해서 렌더링만 한다. 하드코딩된 콘텐츠가 없다.

→ **데이터 스키마(`data/SCHEMA.md`)를 바꾸면 생산자(커맨드)와 소비자(`app.js`)를 항상 함께 고칠 것.** 한쪽만 바꾸면 화면이 깨진다.

### `app.js` 구성
- **로그인 게이트**: `bootAuth` → 저장된 로그인 있으면 통과, 없으면 게이트 표시.
- **탭 전환**: `setupTabs` / `switchTab` — md 탭은 처음 열 때 1회 `fetch`.
- **마크다운 렌더**: `renderMarkdown` (라이브러리 없이 제목·목록·표·코드·링크 처리).
- **리서치 렌더**: `renderReport` 진입점, 섹션별 렌더러로 분기.

---

## 4. 구글 로그인 연결하기 (비개발자용)

지금은 **로그인 없이 "둘러보기" 버튼**으로 입장하게 되어 있다. 실제 구글 로그인을 켜려면:

1. [Google Cloud Console](https://console.cloud.google.com/) 접속 → 프로젝트 생성.
2. **API 및 서비스 → 사용자 인증 정보 → OAuth 클라이언트 ID 만들기** → 유형 "웹 애플리케이션".
3. **승인된 자바스크립트 원본**에 사이트 주소 추가
   (예: `https://bxsyssssss.github.io`, 로컬 테스트용 `http://localhost:8000`).
4. 발급된 **클라이언트 ID**를 복사 → `app.js` 맨 위 `GOOGLE_CLIENT_ID = ""`에 붙여넣기.
5. 특정 팀원만 들이려면 `ALLOWED_EMAILS = ["...@gmail.com"]`에 이메일을 추가.

> ⚠️ **솔직한 한계**: 이 사이트는 서버가 없는 정적 호스팅이라, 로그인은 *화면을 가리는* 수준이다.
> `data/*.json` 파일은 주소를 알면 누구나 열 수 있다. **진짜로 잠그려면** 저장소를 비공개로 바꾸고
> Vercel·Firebase 같은 서버형 호스팅 + 인증으로 옮겨야 한다. 필요해지면 그때 단계별로 안내한다.

---

## 5. 작업 방법

- **로컬 미리보기**: 이 폴더에서 `python3 -m http.server` → 브라우저 `localhost:8000`. 빌드·번들러 없음.
- **탭 글 수정**: `content-factory-*.md` 파일을 고치고 저장하면 끝(코드 수정 불필요).
- **JSON 검증**: 데이터 수정 후 `python3 -c "import json; json.load(open('data/...json'))"`로 파싱 확인. 깨진 JSON은 화면을 조용히 비운다.
- **리서치 수동 실행**: 이 폴더에서 `/content-factory-research` (또는 `weekly`/`monthly` 인자).
- **배포**: `main` 브랜치에 push하면 GitHub Pages가 자동 배포.

---

## 6. 데이터 무결성 규칙

- 이미지·영상·출처 URL은 **실제 검색으로 확인된 것만**. 추측 URL 금지, 없으면 빈 문자열/빈 배열.
- `data/index.json`의 `reports`는 최신 날짜가 **맨 앞**. 같은 날짜는 추가가 아니라 교체.
- 날짜 `YYYY-MM-DD`(KST), 시각 ISO8601 `+09:00`.
- 커맨드 파일의 로컬 절대경로 `/Users/biny/CLAUDE_md`는 **클라우드 routine에서는 없다** — 그때는 `git rev-parse --show-toplevel`을 루트로 쓴다.
