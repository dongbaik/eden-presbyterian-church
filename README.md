# 오레곤 에덴 장로교회 | Eden Presbyterian Church of Oregon

현대적이고 밝고 깔끔한 이중언어(한국어 + English) 교회 웹사이트. 빌드 과정이 없는 순수 HTML/CSS/JS 정적 사이트입니다.
A modern, bright, bilingual (Korean-primary + English) church website — plain HTML/CSS/JS, no build step.

## 구조 · Structure

```
eden-presbyterian-church/
├── index.html      # 스크롤형 메인 랜딩 (Hero · 소개 · 비전 · 예배 · 설교 · 선교 · 일정 · 사진 · 헌금 · 오시는길)
├── about.html      # 교회 소개 (환영 · 비전 · 사명 · 교역자 · 연혁 타임라인)
├── worship.html    # 예배 안내 (주일·주일학교·수요·금요·새벽 전체 시간표)
├── giving.html     # 온라인 헌금 (Zelle · 수표)
├── css/styles.css  # 디자인 시스템 (토큰 · 레이아웃 · 컴포넌트 · 반응형)
├── js/main.js      # 모바일 메뉴 · 스크롤 스파이 · reveal 애니메이션
└── assets/         # 이미지 (Google Photos 연결 예정)
```

## 주요 기능 · Highlights

- **이중언어** — 한국어를 기본으로, 영어 번역을 함께 표기.
- **스크롤형 랜딩** — 부드러운 스크롤 이동, 섹션별 등장 애니메이션, 활성 메뉴 표시.
- **모바일/데스크탑 최적화** — 반응형 레이아웃 + 모바일 햄버거 메뉴.
- **실시간 임베드** — YouTube 최신 설교, Google 캘린더, Google 지도가 실제로 연동되어 표시됩니다.
- **외부 링크** — YouTube 채널/생방송, Google 캘린더 구독, 교회 주소록(Breeze), Facebook.

## 로컬 실행 · Run locally

```bash
cd eden-presbyterian-church
python3 -m http.server 5510
# → http://localhost:5510
```

## 배포 · Deployment (Firebase Hosting)

프로덕션은 **Firebase Hosting**(Google Cloud, 무료 Spark 플랜)에서 서비스됩니다.
빌드 과정이 없으므로 배포 = 저장소를 그대로 업로드하는 것입니다.

- **Firebase 프로젝트:** `oregon-eden-church-3b37b` (소유: media@oregoneden.com)
- **항상 살아있는 URL:** https://oregon-eden-church-3b37b.web.app
- **커스텀 도메인:** https://oregoneden.com · https://www.oregoneden.com
- 설정 파일: [`firebase.json`](firebase.json), [`.firebaserc`](.firebaserc)

### 미리보기 · Preview
- 로컬: `python -m http.server 5510` → http://localhost:5510 (또는 `.html`을 브라우저로 직접 열기)
- Firebase 임시 URL: `firebase hosting:channel:deploy preview`

### 업데이트 배포 · Publish an update
```bash
git add -A; git commit -m "..."; git push origin main   # 또는 PR을 main에 머지
```
> `main`에 push/머지하면 GitHub Actions
> ([sync-gallery.yml](.github/workflows/sync-gallery.yml))가 갤러리를 동기화한 뒤
> 자동으로 Firebase에 배포합니다(약 1–2분). 로컬에서 직접 배포하려면
> `firebase deploy --only hosting`을 사용합니다.
>
> 전체 절차(로그인·프로젝트·도메인 연결)는 **`publish-site` 스킬**
> ([.github/skills/publish-site/SKILL.md](.github/skills/publish-site/SKILL.md))에 정리되어 있습니다.
> Copilot에게 "배포" 또는 "publish"라고 하면 됩니다.

### 필요 도구 · Tooling
- Node.js LTS + npm, Firebase CLI (`npm install -g firebase-tools`).
- 최초 1회 `firebase login` (media@oregoneden.com) — **일반 터미널**에서 실행.

### 공개 조직도 · 교구/구역표

메뉴에 연결하지 않은 공개 읽기 전용 페이지입니다. 로그인 없이 URL로 열 수 있으며,
`noindex, nofollow`는 검색엔진에 대한 요청일 뿐 접근 제한이 아닙니다.

| 내용 | 모바일용 | 세로 4K TV용 |
| --- | --- | --- |
| 교회 위원회·부서 조직도 | `/organization.html` | `/organization-tv.html` |
| 교구·구역표 | `/districts.html` | `/districts-tv.html` |

- 페이지를 열거나 새로고침할 때 기존 교적부 서비스
  `https://eden-mcp-pcakncnkqa-uw.a.run.app`의 `GET /public/organization`,
  `GET /public/cells`에서 **DB에 저장된 최신 조직 연도** 자료를 조회합니다.
  임시 작업본·이름 하드코딩·정적 JSON 스냅샷은 사용하지 않습니다. 미래 연도는
  그해 1월 1일, 현재 연도는 오레곤 기준 오늘의 유효 보직을 표시합니다.
- 조직도는 기존 교적부의 카드·표 디자인을 사용하며 성도회·교구·구역을 제외합니다.
  구역표는 교구장, 구역장, 인도자와 배정 성도의 이름만 표시하고 부부 묶음을 유지합니다.
  기존 구역 배치의 성인 표시 기준을 따르며 미배정·보관 성도·작업용 강조 표시는 제외합니다.
- 모바일은 글자 크기를 고정하거나 확대를 막지 않고 줄바꿈합니다. 새로고침 옆의
  `가−` / `100%` / `가+` 버튼으로 본문 글자를 85–200%로 조절할 수 있으며
  (가운데 버튼은 기본 크기로 복귀), 선택한 크기는 이 브라우저에 저장됩니다.
  TV는 **2160×3840 (9:16)** 한 장을 기준으로 열 배치와 글자 크기를 맞추고,
  작은 미리보기 화면에서는 비율을 유지해 축소합니다. 자료가 한 장 용량을
  넘으면 정보를 잘라 숨기지 않고 화면에 안내합니다.
- 화면은 `css/public-display.css`, `js/public-display.js`를 공유합니다. 두 파일은 하루 동안
  브라우저에 캐시되므로, 수정할 때는 4개 HTML의 `?v=` 값을 모두 같은 새 값으로 올려야
  휴대폰에서 이전 파일이 계속 쓰이지 않습니다.
  API는 요청마다 최신 DB를 읽고 `no-store`로 응답해야 합니다. 공개 응답에는 연락처,
  주소, 생일, 사진, 교인/가족 식별자 등이 포함되지 않습니다.
- **최초 배포 순서:** 별도 `dongbaik/church-member-mcp` 저장소의 공개 API를 먼저
  배포한 뒤 이 사이트를 배포합니다. API가 아직 없거나 장애이면 명시적인 오류를 표시하며
  이전 자료나 예시 자료로 대체하지 않습니다. 이 사이트를 Firebase에 배포하는 것만으로는
  교적부 Cloud Run 서비스가 업데이트되지 않습니다.

화면 데이터 검증과 페이지 구조 테스트: `node --test tools/tests/public-display.test.mjs`

### DNS (GoDaddy)
네임서버는 GoDaddy(ns73/ns74.domaincontrol.com). 핵심 레코드:

| Type | Name | Value | 용도 |
| --- | --- | --- | --- |
| A | `@` | `199.36.158.100` | Firebase Hosting (apex) |
| CNAME | `www` | `oregon-eden-church-3b37b.web.app` | Firebase Hosting (www) |
| TXT | `@` | `hosting-site=oregon-eden-church-3b37b` | Firebase 도메인 인증 |
| MX ×5 / TXT | `@` | `aspmx.l.google.com` 등 / `google-site-verification=…` | **Google Workspace 이메일 — 건드리지 말 것** |

> 도메인 변경 후 Firebase가 잠시 "Records not yet detected" / 이전 IP ACME 경고를
> 보일 수 있습니다(캐시). ~1시간 뒤 다시 **Verify** 하면 SSL이 자동 발급됩니다.

## 남은 작업 · To do (다음 반복에서)

1. **Google Photos 앨범 연결** — `index.html`의 `#photos` 섹션과 `id="photosLink"` 링크에 실제 공유 앨범 URL을 넣으면 됩니다. (앨범 접근을 함께 진행하면 실제 사진 썸네일로 교체 가능)
2. **실제 사진 교체** — Hero 배경, 소개/선교 섹션의 placeholder(`.photo-ph`)를 교회 사진으로 교체.
3. **캘린더/라이브 임베드 확인** — 캘린더는 `admin@oregoneden.com` 공개 캘린더, 설교는 주일 재생목록을 임베드했습니다. 필요 시 계정에 맞게 조정.
4. **내용 검토** — 교역자·연혁·예배 시간 등은 기존 oregoneden.com에서 옮겨온 내용이므로 최신 여부 확인 부탁드립니다.

## 색상 커스터마이징 · Theme

`css/styles.css` 상단 `:root` 토큰을 수정하면 전체 색상/폰트/간격이 바뀝니다.
```
--primary  에덴 그린 (브랜드 컬러)
--accent   골드 포인트
--bg/-text 배경/본문 색
```
