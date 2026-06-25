# 리포트 데이터 스키마

웹 대시보드(`index.html`)와 `/content-factory-research` 커맨드가 공유하는 데이터 형식입니다.
대시보드는 **데이터만** 읽어서 렌더링하므로, 이 스키마만 지키면 화면은 자동으로 채워집니다.

## 파일 구조
```
data/
  index.json                ← 전체 리포트 목록
  SCHEMA.md
  reports/YYYY-MM-DD.json    ← 날짜별 리서치
```

## index.json
```json
{
  "updated_at": "2026-06-25T16:14:00+09:00",
  "reports": [
    { "date": "2026-06-25", "title": "...", "summary": "...", "cadence": "daily|weekly|monthly", "file": "reports/2026-06-25.json" }
  ]
}
```
- 최신 날짜가 배열 **맨 앞**.

## reports/YYYY-MM-DD.json
```json
{
  "date": "2026-06-25",
  "cadence": "monthly",
  "generated_at": "2026-06-25T16:14:00+09:00",
  "summary": "오늘의 핵심 한 줄",
  "notion_url": "https://www.notion.so/...",

  "weekly_trends":  [ { "title": "", "detail": "", "image": "", "sources": [] } ],
  "future_issues":  [ { "period": "2026-07 ~ 09", "title": "", "detail": "", "type": "이슈|트렌드예측", "image": "", "sources": [] } ],
  "memes":          [ { "term": "", "platform": "Twitter(X)|Pinterest", "detail": "", "image": "", "source": "" } ],

  "korea_beauty":   { "trends": [item], "new_products": [item], "ingredients": [item] },
  "global_beauty":  { "trends": [item], "new_products": [item], "ingredients": [item] },

  "viral_content": {
    "korea":  [ viralItem ],
    "global": [ viralItem ]
  }
}
```

### item (일반 항목)
```json
{ "title": "제목", "detail": "1~2문장 설명", "image": "대표 이미지 URL(선택)", "sources": ["https://..."] }
```

### viralItem (바이럴 콘텐츠) — 한국/해외로 분류
```json
{
  "hook": "후킹 문구 (카피처럼 명확하게)",
  "content": "어떤 콘텐츠인지 설명",
  "platform": "YouTube|TikTok|Instagram Reels|Shorts",
  "video_url": "https://... (영상 원본 링크)",
  "youtube_id": "dQw4w9WgXcQ",   // YouTube면 영상 ID → 대시보드에서 바로 임베드 재생. 아니면 ""
  "thumbnail": "썸네일 이미지 URL (YouTube 외 플랫폼용, 선택)",
  "sources": ["https://..."]
}
```

### 필드 규칙
- 모든 URL(이미지·영상·출처)은 **실제로 확인된 것만**. 추측 URL 금지. 없으면 빈 문자열/빈 배열.
- `youtube_id`가 있으면 대시보드가 iframe으로 바로 재생. 없고 `thumbnail`만 있으면 썸네일 카드 + 링크.
- 빈 섹션은 빈 배열 `[]`.
- 날짜 `YYYY-MM-DD`(KST), 시각 ISO8601(`+09:00`).
