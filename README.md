# 중원 혼돈기 — v5 Final (8대 권역 80거점 · 장수 120명 · 장비 200종)

## 바로 실행하기 (2줄)
```bash
npm install
npm run dev
```
브라우저에서 `http://localhost:5173` 접속 시 즉시 플레이할 수 있습니다.

## v4 + v5 최종 완성 볼륨
- **8대 권역 · 80개 거점 (`src/data/nodes.json`):** 적벽(열기), 서량(광풍), 한중(안개), 남만(독기), 유주(한파), 관도(공성), 형주(강우), 낙양(야습) — 8대 전장 환경과 5대 보스 기믹 전원 실구현, 권역 확대 보기 & 전체 조감도 전환 지원
- **장수 120명 (`src/data/generals.json`):** 핵심 15명 수묵 초상화 WebP + 확장 105명 한자 낙관 수묵 카드, 역할 필터·검색·120명 전체 도감 지원
- **장비 200종 · 8대 세트 (`src/data/items.json`):** 무기 50 / 방어구 50 / 명마 50 / 보물 50, 화염·질풍·철벽·백전 + 신규 빙결·암습·성광·광전 세트 효과 실구현, 부위·세트 필터 지원
- **사내 멀티플레이 (Phase 2):** 닉네임+PIN 4자리 간편 로그인(`src/lib/multiplayer.ts`), 사내 1:1 교환 게시판, 공용 HP 레이드, 무제한 친선전, 실시간 득템 전광판, 업무용 위장(보스 키)

## 사내 배포 (Vercel + Supabase)
1. 이 폴더를 GitHub에 업로드 후 [Vercel](https://vercel.com)에서 Import → Deploy.
2. [Supabase](https://supabase.com) SQL Editor에 `supabase/schema.sql` 실행 후 Vercel 환경변수에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 추가.
