---
description: 뷰티·패션·트렌드를 주기(매일/매주/매월)에 맞춰 리서치하고 웹 대시보드와 Notion에 발행한다
argument-hint: "[daily|weekly|monthly] (생략 시 날짜로 자동 판단)"
allowed-tools: Bash, Read, Write, Edit, WebSearch, WebFetch, mcp__claude_ai_Notion__notion-create-pages, mcp__claude_ai_Notion__notion-fetch
---

# 콘텐츠공장_리서치

비개발 마케팅팀을 위한 **뷰티·패션·트렌드 일일/주간/월간 리서치**를 수행하고,
결과를 (1) 웹 대시보드와 (2) Notion 페이지로 발행한다.
모든 리서치 항목은 **이미지·링크로 시각화**하고, **바이럴 콘텐츠는 한국/해외로 나눠 후킹·콘텐츠·영상(임베드)** 까지 추출한다.

## 고정 설정 (변경 금지)
- 프로젝트 루트: `/Users/biny/content-factory`
- Notion 부모 페이지: `🚆 칙칙폭폭 콘텐츠 공장` — ID `38aa7831-267f-80ee-80ac-d4ebdda4cd8e`
- 데이터 스키마: `data/SCHEMA.md` (반드시 준수)
- 시간대: KST

## 🔁 리서치 주기 (토큰 효율 핵심)
같은 내용을 매일 반복하면 토큰 낭비다. **주기별로 범위를 다르게** 한다.
인자(`$ARGUMENTS`)가 있으면 그 값을, 없으면 날짜로 자동 판단한다.

```bash
TZ='Asia/Seoul' date '+%Y-%m-%d|%u|%d'   # YYYY-MM-DD | 요일(1=월) | 일자(01~31)
```
- **monthly**: 일자가 `01` 이거나 인자가 `monthly` → **풀 리서치**(아래 전 섹션 + 향후 3개월 이슈/예측 심층)
- **weekly**: 요일이 `1`(월) 이거나 인자가 `weekly` → 뷰티 신제품·성분·바이럴 + 패션 + 주간 트렌드
- **daily**: 그 외(기본) → **가볍게**: 요즘 유행어·밈 + 이번주 핫이슈 + 신규 바이럴 콘텐츠만 (검색 3~4회로 제한)

> 효율 규칙: daily는 검색 4회 이내, weekly는 8회 이내, monthly만 풀 범위.
> 직전 리포트(`data/reports/` 최신 파일)를 먼저 읽고, **이미 다룬 항목은 중복 수집하지 말고 "변화/신규"만** 더한다.

## 📦 산출물 (모든 항목에 이미지+출처 링크)
1. **이번 주 트렌드** (뷰티·패션, 최근 7일)
2. **향후 3개월 이슈 & 예측** (monthly 위주)
3. **요즘 유행어 & 밈** (Twitter·Pinterest)
4. **한국 뷰티** / **해외 뷰티** — 트렌드 / 신제품 / 성분·기술
5. **바이럴 콘텐츠 (한국 / 해외 분류)** — 각 항목: `hook`(후킹 문구) · `content`(무엇인지) · `video_url` · `youtube_id`(있으면 임베드) · `thumbnail`(이미지)

## 실행 절차

### 1) 리서치
주기에 맞는 쿼리만 WebSearch 한다. 각 항목은 가능하면 **대표 이미지 URL**(기사 og:image, 제품/썸네일 등)과 **출처 URL**을 함께 확보.
- 바이럴 영상은 `유튜브 {키워드} 바이럴`, `{brand} viral tiktok youtube` 등으로 검색해 **실제 영상 링크**를 찾는다.
  - YouTube면 영상 ID(`youtu.be/<ID>` 또는 `watch?v=<ID>`의 `<ID>`)를 `youtube_id`에 넣어 대시보드에서 바로 재생되게 한다.
  - TikTok/Instagram/Reels는 `video_url`과 `thumbnail`만 채운다(임베드 대신 썸네일 카드로 표시).
- 이미지/영상 URL은 **실제로 검색 결과에 나온 것만**. 추측 URL 금지. 없으면 해당 필드를 비운다.

### 2) JSON 작성
`data/SCHEMA.md` 형식으로 `data/reports/{TODAY}.json` 작성. `cadence` 필드에 daily/weekly/monthly 기록. `notion_url`은 3) 후 채움.

### 3) Notion 발행
부모 페이지(고정 ID) 아래 하위 페이지 생성:
- title: `{TODAY} 뷰티·패션 트렌드 리서치 ({cadence})`, icon: `📊`
- content: 섹션별 정리 + 이미지(`![](url)`)·링크. 바이럴 영상은 링크로.
- 반환 URL을 `data/reports/{TODAY}.json`의 `notion_url`에 Edit로 기록.

### 4) 인덱스 갱신
`data/index.json`의 `updated_at` 갱신, `reports` 맨 앞에 `{date,title,summary,cadence,file}` 추가(같은 날짜는 교체).

### 5) 배포
```bash
cd /Users/biny/content-factory && git add -A && git commit -m "리서치 {TODAY} ({cadence})" && git push
```
git 원격 미설정 시 건너뛰고 사용자에게 알림.

### 6) 보고
웹페이지 URL, Notion URL, 핵심 3줄 요약 전달.

## 품질 기준
- daily는 짧고 빠르게(토큰 절약), monthly만 깊게.
- 모든 항목에 이미지 또는 영상이 1개라도 붙도록 노력(시각화 우선).
- 바이럴 콘텐츠는 마케터가 바로 벤치마킹할 수 있게 `hook`을 카피처럼 명확히.
- 출처·영상 URL은 클릭/재생 가능한 실제 주소만.
