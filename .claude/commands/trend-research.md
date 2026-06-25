---
description: 매일 아침 뷰티·패션 트렌드를 리서치해서 웹 대시보드와 Notion에 발행한다
allowed-tools: Bash, Read, Write, Edit, WebSearch, WebFetch, mcp__claude_ai_Notion__notion-create-pages, mcp__claude_ai_Notion__notion-fetch
---

# 콘텐츠 리서치 수집기

비개발 마케팅팀을 위한 **뷰티·패션 트렌드 일일 리서치**를 수행하고, 결과를 (1) 웹 대시보드 데이터와 (2) Notion 페이지로 발행한다.

## 고정 설정 (변경 금지)
- 프로젝트 루트: `/Users/biny/content-factory`
- Notion 부모 페이지: `🚆 칙칙폭폭 콘텐츠 공장` — ID `38aa7831-267f-80ee-80ac-d4ebdda4cd8e`
- 데이터 스키마: `data/SCHEMA.md` 참고 (반드시 준수)
- 시간대 기준: KST(한국 표준시)

## 산출물 정의 (마케팅팀 요구사항)
이 6개 섹션을 모두 채운다. 각 항목은 **실제 검색으로 확인한 사실**만 쓰고, 모든 출처는 접근 가능한 실제 URL을 단다(추측 URL 금지).

1. **이번 주 트렌드** — 오늘 기준 최근 7일간 뷰티·패션에서 실제로 벌어진 트렌드.
2. **향후 3개월 이슈 & 예측** — 앞으로 약 3달간 예정된 대형 이슈(예: 스포츠 이벤트, 시즌, 행사)와 그로 인한 뷰티·패션 트렌드 예측.
3. **요즘 유행어 & 밈** — Twitter(X)·Pinterest 중심의 밈/유행어. (전용 API 없이 WebSearch로 수집)
4. **한국 뷰티 트렌드** — 트렌드 / 신제품 / 성분·기술 / 바이럴 콘텐츠 4개 하위 그룹.
5. **해외 뷰티 트렌드** — 동일하게 4개 하위 그룹.
6. (선택) 패션 트렌드는 1·2번 섹션 안에 녹여서 다룬다.

## 실행 절차

### 0) 날짜 확정
```bash
TZ='Asia/Seoul' date '+%Y-%m-%d %H:%M:%S%z'
```
→ `TODAY`(YYYY-MM-DD)와 `GENERATED_AT`(ISO8601 +09:00)을 확보한다.

### 1) 리서치 (WebSearch / WebFetch)
아래 쿼리들을 **개별 검색**하고, 핵심만 추려 정리한다. 한국어·영어 모두 사용.
- 이번 주 트렌드: `한국 뷰티 트렌드 이번주`, `K-beauty trend this week {YYYY년 M월}`, `패션 트렌드 {이번 시즌}`
- 향후 이슈: `{앞으로 3개월} 주요 이벤트 일정`, `upcoming events {next 3 months} beauty fashion marketing`
- 밈/유행어: `요즘 유행어 밈 {이번달}`, `Pinterest trends {month} beauty`, `Twitter X viral beauty trend {month}`
  - Pinterest Trends는 `https://trends.pinterest.com` 의 공개 트렌드를 WebFetch로 보조 확인.
- 한국 뷰티: `한국 뷰티 신제품 출시 {이번달}`, `올리브영 인기 성분 {YYYY}`, `한국 뷰티 바이럴 틱톡 인스타`
- 해외 뷰티: `global beauty new launches {month YYYY}`, `trending skincare ingredient {YYYY}`, `viral beauty TikTok {month}`

각 섹션마다 최소 2~4개 항목을 확보한다. 정보가 부족하면 추가 검색한다.

### 2) JSON 리포트 작성
`data/SCHEMA.md`의 `reports/YYYY-MM-DD.json` 형식 그대로 작성하여
`/Users/biny/content-factory/data/reports/{TODAY}.json` 에 저장한다.
- `summary`는 오늘의 핵심을 한 문장으로.
- `notion_url`은 3번 단계 후 채운다(우선 빈 문자열로 두고, Notion 생성 후 Edit로 업데이트).

### 3) Notion 페이지 발행
`mcp__claude_ai_Notion__notion-create-pages`로 부모 페이지(ID 위 고정값) 아래에 새 하위 페이지 생성:
- `properties.title`: `{TODAY} 뷰티·패션 트렌드 리서치`
- `icon`: `📊`
- `content`: 위 6개 섹션을 Notion 마크다운(## 헤딩 + 불릿 + 링크)으로 깔끔하게 정리. 각 항목에 출처 링크 포함.
- 생성 후 반환된 page URL을 `data/reports/{TODAY}.json`의 `notion_url`에 Edit로 기록한다.

### 4) 대시보드 인덱스 갱신
`/Users/biny/content-factory/data/index.json`을 읽어서:
- `updated_at`을 `GENERATED_AT`으로 갱신
- `reports` 배열 **맨 앞**에 `{ "date": TODAY, "title": "{TODAY} 뷰티·패션 트렌드 리서치", "summary": <요약>, "file": "reports/{TODAY}.json" }` 추가
- 같은 날짜가 이미 있으면 교체(중복 추가 금지)
- 최신 날짜가 맨 앞에 오도록 유지

### 5) 배포 (GitHub Pages)
프로젝트 루트에서:
```bash
cd /Users/biny/content-factory
git add -A
git commit -m "리서치 {TODAY}: 뷰티·패션 트렌드"
git push
```
GitHub Pages가 자동 배포되어 1~2분 내 웹페이지에 반영된다.
> git 원격이 아직 설정 전이면 이 단계는 건너뛰고 사용자에게 알린다.

### 6) 보고
완료 후 사용자에게 **웹페이지 URL**과 **Notion 페이지 URL**, 그리고 오늘 수집한 핵심 3줄 요약을 전달한다.

## 품질 기준
- 빈 섹션이 없도록 한다(정 안 되면 "데이터 없음"이 아니라 추가 검색).
- 출처 URL은 클릭 가능한 실제 주소만.
- 마케팅팀이 바로 기획에 쓸 수 있게, 각 항목은 "무엇이/왜 뜨는지"가 드러나게 1~2문장으로.
