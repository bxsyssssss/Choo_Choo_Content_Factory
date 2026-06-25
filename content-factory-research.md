# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

비개발 마케팅팀용 **뷰티·패션·트렌드 일일 리서치 자동화** 도구. 매일 오전 9시(KST) 클라우드 routine이 리서치를 수행해 ① GitHub Pages 대시보드와 ② Notion에 발행한다. 빌드 단계가 없는 **순수 정적 사이트 + 데이터 파일** 구조다.

## 핵심 아키텍처 (여러 파일을 묶어 이해해야 하는 부분)

데이터와 표현이 완전히 분리되어 있다. 이 계약(contract)이 전체 설계의 중심이다:

- **리서치 엔진** (`.claude/commands/content-factory-research.md`) — 슬래시 커맨드 `/content-factory-research`. 실제 코드가 아니라 **에이전트 실행 지침(프롬프트)** 이다. WebSearch로 데이터를 모아 JSON을 쓰고 Notion에 발행하고 git push까지 한다.
- **데이터** (`data/index.json` + `data/reports/YYYY-MM-DD.json`) — 리서치 결과. **단일 진실 공급원(single source of truth).**
- **대시보드** (`index.html` / `app.js` / `style.css`) — 데이터를 `fetch`해서 렌더링만 한다. **하드코딩된 콘텐츠가 없다.**

→ 결과적으로: **데이터 스키마(`data/SCHEMA.md`)를 바꾸면 생산자(커맨드)와 소비자(`app.js`)를 항상 함께 고쳐야 한다.** 셋(SCHEMA.md ↔ 커맨드 ↔ app.js)은 반드시 동기화 상태를 유지할 것. 한쪽만 바꾸면 화면이 깨지거나 빈 섹션이 나온다.

### 데이터 흐름
```
routine(매일 9시) 또는 수동 /content-factory-research
  → WebSearch 리서치
  → data/reports/{날짜}.json 작성 + data/index.json 갱신(최신이 맨 앞)
  → Notion 하위 페이지 생성 (부모 ID: 38aa7831-267f-80ee-80ac-d4ebdda4cd8e)
  → git push → GitHub Pages 자동 배포
대시보드: data/index.json 읽음 → 목록 표시 → 선택 시 해당 reports/*.json 로드
```

### `app.js` 렌더링 구조
`renderReport()`가 진입점. 섹션별 렌더러로 분기한다: `sectionList`(일반), `beautySection`(한국/해외 뷰티 3개 하위그룹), `viralSection`/`viralCard`(바이럴 한국/해외 분류). `viralCard`는 `youtube_id`가 있으면 iframe 임베드, 없고 `thumbnail`만 있으면 썸네일 카드로 폴백한다. 모든 사용자 데이터는 `escapeHTML()`을 거친다.

## 리서치 주기 (토큰 효율 설계)

커맨드는 KST 날짜로 범위를 자동 분기한다. 매일 같은 풀 리서치를 돌리지 않는 것이 핵심:
- **monthly** (매월 1일): 풀 리서치 + 향후 3개월 이슈/예측
- **weekly** (월요일): 뷰티 신제품·성분·바이럴 + 패션 + 주간 트렌드
- **daily** (그 외): 유행어·밈 + 핫이슈 + 신규 바이럴만 (검색 4회 이내)

직전 리포트를 먼저 읽고 **신규·변화만** 추가해 중복 수집을 피한다.

## 작업 방법

- **로컬 미리보기**: `python3 -m http.server` 실행 후 브라우저로 `localhost:8000`. 빌드/번들러/의존성 없음.
- **JSON 검증**: 데이터 파일 수정 후 `python3 -c "import json; json.load(open('data/reports/날짜.json'))"`로 파싱 확인. 깨진 JSON은 대시보드를 조용히 빈 화면으로 만든다.
- **리서치 수동 실행**: 이 폴더에서 `/content-factory-research` (또는 `weekly`/`monthly` 인자).
- **배포**: `main` 브랜치에 push하면 GitHub Pages가 자동 배포. 별도 빌드 스텝 없음.

## 환경별 경로 주의 (중요)

커맨드 파일에는 로컬 절대경로 `/Users/biny/CLAUDE_md`가 적혀 있다. **클라우드 routine에서는 이 경로가 존재하지 않는다** — 클라우드 에이전트는 `git rev-parse --show-toplevel`(저장소 루트)을 프로젝트 루트로 써야 한다(routine 프롬프트에 이미 명시됨). 커맨드의 절대경로를 수정할 때 이 두 실행 환경을 모두 고려할 것.

## 데이터 무결성 규칙

- 이미지·영상·출처 URL은 **실제 검색으로 확인된 것만**. 추측 URL 금지, 없으면 빈 문자열/빈 배열.
- `data/index.json`의 `reports`는 최신 날짜가 **맨 앞**. 같은 날짜는 추가가 아니라 교체.
- 날짜 `YYYY-MM-DD`(KST), 시각 ISO8601 `+09:00`.
