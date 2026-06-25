# 리포트 데이터 스키마

웹 대시보드(`index.html`)와 `/trend-research` 커맨드가 공유하는 데이터 형식입니다.
대시보드는 **데이터만** 읽어서 렌더링하므로, 이 스키마만 지키면 화면은 자동으로 채워집니다.

## 파일 구조

```
data/
  index.json            ← 전체 리포트 목록 (대시보드가 첫 진입 시 읽음)
  reports/
    2026-06-25.json     ← 날짜별 리포트 1개
    2026-06-26.json
    ...
```

## index.json

```json
{
  "updated_at": "2026-06-25T09:00:00+09:00",
  "reports": [
    { "date": "2026-06-25", "title": "2026-06-25 뷰티·패션 트렌드 리서치", "summary": "한 줄 요약", "file": "reports/2026-06-25.json" }
  ]
}
```

- `reports`는 **최신 날짜가 배열 맨 앞**에 오도록 정렬한다(대시보드가 위에서부터 표시).

## reports/YYYY-MM-DD.json

```json
{
  "date": "2026-06-25",
  "generated_at": "2026-06-25T09:00:00+09:00",
  "summary": "오늘의 핵심 한 줄 요약",
  "notion_url": "https://www.notion.so/...",

  "weekly_trends": [
    { "title": "트렌드명", "detail": "설명", "sources": ["https://..."] }
  ],

  "future_issues": [
    { "period": "2026-07 ~ 2026-09", "title": "월드컵", "detail": "마케팅 시사점", "type": "이슈|트렌드예측" }
  ],

  "memes": [
    { "term": "유행어/밈", "platform": "Twitter(X)|Pinterest", "detail": "설명", "source": "https://..." }
  ],

  "korea_beauty": {
    "trends":        [ { "title": "", "detail": "", "sources": [] } ],
    "new_products":  [ { "title": "", "detail": "", "sources": [] } ],
    "ingredients":   [ { "title": "", "detail": "", "sources": [] } ],
    "viral_content": [ { "title": "", "detail": "", "sources": [] } ]
  },

  "global_beauty": {
    "trends":        [ { "title": "", "detail": "", "sources": [] } ],
    "new_products":  [ { "title": "", "detail": "", "sources": [] } ],
    "ingredients":   [ { "title": "", "detail": "", "sources": [] } ],
    "viral_content": [ { "title": "", "detail": "", "sources": [] } ]
  }
}
```

### 필드 규칙
- 모든 `sources`/`source`는 실제 접근 가능한 URL만 넣는다. 추측 URL 금지.
- 빈 섹션은 빈 배열 `[]`로 둔다(대시보드가 "데이터 없음"으로 표시).
- 날짜는 `YYYY-MM-DD`(KST 기준), 시각은 ISO8601(`+09:00`).
