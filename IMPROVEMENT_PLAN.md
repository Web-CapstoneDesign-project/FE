# FE 개선 계획서

작성일: 2026-04-29  
기준: BE 코드 읽기 전용 / FE 폴더만 수정 가능  
목표: 포트폴리오 수준의 디자인 + 코드 품질 개선

---

## 목차

1. [즉시 수정 — 코드 품질](#1-즉시-수정--코드-품질)
2. [즉시 수정 — 불필요한 코드 제거](#2-즉시-수정--불필요한-코드-제거)
3. [디자인 개선 — 전역 시스템](#3-디자인-개선--전역-시스템)
4. [디자인 개선 — 페이지별](#4-디자인-개선--페이지별)
5. [인터랙션 및 애니메이션](#5-인터랙션-및-애니메이션)
6. [반응형 개선](#6-반응형-개선)
7. [중복 코드 통합](#7-중복-코드-통합)

---

## 1. 즉시 수정 — 코드 품질

### 1-1. `index.html` 타이틀 변경
- **파일**: `FE/index.html`
- **현재**: `<title>Vite + React</title>`
- **수정**: 앱 이름으로 변경 (예: `<title>CSTime — CS 학습 플랫폼</title>`)

### 1-2. `App.jsx` — 오타 라우트 경로
- **파일**: `FE/src/App.jsx:43`
- **현재**: `<Route path="achievment" ...>` (오타)
- **수정**: `<Route path="achievement" ...>`
- **연계**: 마이페이지 내 해당 링크 경로도 같이 수정

### 1-3. `App.jsx` — ProtectedRoute 누락
- **파일**: `FE/src/App.jsx:37`
- **현재**: `/mypage` 라우트에 `ProtectedRoute` 없음
- **수정**: `<Route path="/mypage" element={<ProtectedRoute><MyPage/></ProtectedRoute>}>`

### 1-4. `Settings.jsx` — 지원하지 않는 UI 노출
- **파일**: `FE/src/components/MyPage/Settings.jsx`
- **현재**: 이메일/비밀번호 변경 입력 필드가 렌더링되지만 BE가 `name`만 수정 가능
- **수정**: 이메일/비밀번호 입력 필드 제거, 안내 문구로 대체 (이미 경고 로직은 있으나 필드 자체를 제거해야 함)

### 1-5. `ThemeContext` — 테마 토글 위치 분산
- **파일**: `FE/src/pages/Home/HomePage.jsx` (헤더에 토글 버튼 위치)
- **문제**: 테마 토글이 홈 헤더에만 있어 다른 페이지에서 변경 불가
- **수정**: 마이페이지 Settings 탭에도 테마 토글 추가

---

## 2. 즉시 수정 — 불필요한 코드 제거

### 2-1. 미사용 함수 제거
| 파일 | 제거 대상 | 이유 |
|------|---------|------|
| `FE/src/pages/Home/HomePage.jsx` | `handleActivityClick` | 정의만 있고 어디에도 사용 안 함 |
| `FE/src/services/wrongProblems.js` | 전체 파일 검토 필요 | `wrongNotesApi.js`와 역할 중복 가능성 |

### 2-2. pages 래퍼 파일 정리
현재 `pages/` 하위 파일 대부분이 `components/`를 단순히 import해서 렌더링만 하는 1~5줄짜리 래퍼입니다.

```
pages/Home/HomePage.jsx        → components/Home/Home.jsx 래핑만
pages/SignIn/SignInPage.jsx     → components/SignIn/SignIn.jsx 래핑만
pages/SelectCourse/LandingPage.jsx → 내용 있음 (유지)
```

- **수정 방향**: 단순 래퍼는 제거하고 `App.jsx`에서 컴포넌트를 직접 import
- **유지**: 실제 로직/상태가 있는 페이지는 그대로 유지

### 2-3. `auth.css` — 다크모드 미적용 하드코딩 색상
- **파일**: `FE/src/styles/auth.css`
- **현재**: `#2a2a2a`, `#1a1a1a` 등 고정값 (라이트모드 전환 시 반응 없음)
- **수정**: `var(--card-bg-from)`, `var(--text-primary)` 등 테마 변수로 교체

---

## 3. 디자인 개선 — 전역 시스템

### 3-1. 디자인 토큰 보강 (`theme.css`)
현재 `theme.css`에 없는 전역 토큰 추가:

```css
:root {
  /* 라운드 */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;

  /* 타이포그래피 스케일 */
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 2rem;

  /* 트랜지션 */
  --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-slow: 400ms cubic-bezier(0.4, 0, 0.2, 1);

  /* Z-index 레이어 */
  --z-dropdown: 100;
  --z-sticky: 200;
  --z-modal: 300;
  --z-toast: 400;

  /* 포커스 링 */
  --focus-ring: 0 0 0 2px var(--accent, #9aa4ff);
}
```

### 3-2. 액센트 컬러 테마 변수화
- **현재**: `welcome.css`에만 `--accent: #9aa4ff` 정의, 다른 CSS 파일에선 미사용
- **수정**: `theme.css`의 다크/라이트 각각에 `--accent` 추가하여 전 페이지 통일

```css
:root[data-theme="dark"]  { --accent: #9aa4ff; --accent-muted: rgba(154,164,255,0.15); }
:root[data-theme="light"] { --accent: #6366f1; --accent-muted: rgba(99,102,241,0.12); }
```

### 3-3. 공통 컴포넌트 스타일 (`style.css`)
분산된 버튼/카드/배지 스타일을 `style.css`에 공통 클래스로 정의:

```css
/* 현재: auth.css, home.css, select.css, mypage.css 각각에 .btn 정의 */
/* 개선: style.css에 한 번만 정의 */
.btn { ... }
.btn-primary { ... }
.btn-ghost { ... }
.card { ... }
.badge { ... }
.tag { ... }
```

### 3-4. 스크롤바 스타일링
전역에 커스텀 스크롤바 추가 (현재 없음):

```css
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--card-border); border-radius: 999px; }
```

### 3-5. 포커스 접근성 통일
현재 `welcome.css`에만 `:focus-visible` 처리. `style.css`에 전역 적용:

```css
:focus-visible { outline: none; box-shadow: var(--focus-ring); }
```

---

## 4. 디자인 개선 — 페이지별

### 4-1. 인증 페이지 (`auth.css` + `Login.jsx` + `SignIn.jsx`)

**현재 문제**
- 고정 배경색 (`#2a2a2a`) — 라이트모드 미반영
- 입력 필드 포커스 효과 없음
- 에러 메시지가 단순 빨간 박스
- 모바일에서 카드 패딩 좁음
- 비밀번호 표시/숨김 버튼이 텍스트("표시"/"숨김")

**개선 방향**
- 배경에 `welcome.css`처럼 subtle gradient + noise overlay 적용
- 입력 필드 포커스 시 `--accent` 컬러 border + glow
- 에러 메시지에 아이콘 + slide-in 애니메이션
- 비밀번호 토글을 눈 모양 SVG 아이콘으로 교체
- 로딩 중 버튼에 spinner 애니메이션 추가
- 테마 변수 완전 적용

### 4-2. 홈 페이지 (`home.css` + `Home.jsx`)

**현재 문제**
- 통계 카드 숫자가 `localStorage` 기반 — 0으로 나올 수 있음 (시각적 공백)
- 최근 활동 리스트가 비었을 때 빈 공간만 표시
- 헤더 로고/타이틀 없음 (텍스트만)
- 카드 hover 시 `translateY(-2px)`만 — 약함

**개선 방향**
- 통계 숫자에 카운트업 애니메이션 (0→실제값, 1초)
- 빈 상태(Empty State) 디자인 추가 — 일러스트 or 아이콘 + 안내 문구
- 헤더에 브랜드 로고 SVG 추가
- 카드 hover 시 상단 `--accent` 컬러 border 라인 애니메이션 추가 (welcome 카드처럼)
- 액션 카드에 각 과목 아이콘 배치

### 4-3. 과목 선택 페이지 (`select.css`)

**현재 문제**
- 선택된 카드 상태가 `border-color: #808080`만 — 너무 약함
- 슬라이더 시각적 피드백 부족 (현재 값 표시 있으나 트랙 색 변화 없음)
- 섹션 간 구분이 경계선 없이 텍스트만
- 시작 버튼이 항상 활성화 상태 (선택 완료 전에도)

**개선 방향**
- 선택된 카드에 `--accent` glow + 체크 아이콘 오버레이
- 슬라이더 트랙 좌측을 `--accent` 색으로 fill (CSS 변수로 동적 처리)
- 섹션 헤더에 번호 배지 (`①②③④`) 추가로 단계감 부여
- 시작 버튼: 필수 선택 미완료 시 비활성화 + 툴팁

### 4-4. 문제 풀이 페이지 (`problem.css` + `ProblemPageApi.jsx`)

**현재 문제**
- 타이머가 숫자만 표시 — 긴박감 없음
- 옵션 선택 후 정답/오답 피드백이 즉시 노출 (애니메이션 있으나 짧음)
- 해설 카드 디자인이 평범한 박스
- 문제 번호 진행 표시기가 원형 프로그레스만 — 스텝 표시 없음
- 남은 시간 30초 이하일 때 긴박감 표현 없음

**개선 방향**
- 타이머: 남은 시간 < 30초일 때 빨간색 + pulse 애니메이션
- 옵션 hover 시 왼쪽 border `--accent` 라인 슬라이드인 효과
- 정답 시: 초록 confetti-like 미니 파티클 (CSS only, 3개 dot 분산)
- 해설 카드: 왼쪽 `--accent` 세로 라인 + 인용구 스타일
- 상단 스텝 인디케이터: 문제 번호를 dot 형태로 시각화 (현재/완료/미완료)
- 문제 카드에 과목 태그 배지 추가

### 4-5. 결과 페이지 (`ResultsCard.jsx` + `problem.css`)

**현재 문제**
- 원형 그래프가 정적 (렌더링 시 즉시 완성)
- 점수 숫자가 즉시 표시
- 문제 리뷰 리스트가 단순 나열
- 등급(A-F) 표시만 있고 격려/피드백 문구 없음

**개선 방향**
- SVG 원형 그래프: 페이지 진입 시 0→실제값 stroke 애니메이션 (1.2초)
- 점수 숫자 카운트업 애니메이션
- 등급별 다른 컬러 테마 + 격려 문구 (S: 완벽해요! / A: 훌륭해요! 등)
- 문제 리뷰 각 항목에 stagger 애니메이션 (0.05초 간격 순차 나타남)
- 공유/저장 버튼 추가 (UI만, 기능은 옵션)

### 4-6. 이어서 학습 페이지 (`ContinueStudy.jsx`)

**현재 문제**
- 카드 삭제 버튼이 항상 노출 (hover 시만 보이게 해야 함)
- 진행률 표시가 텍스트 + 바 중복
- 빈 상태 디자인 있으나 단조로움

**개선 방향**
- 삭제 버튼: 카드 hover 시만 표시 (opacity transition)
- 카드에 마지막 학습 시각 표시 ("3시간 전", "어제" 형식)
- 빈 상태: 과목 선택하러 가기 CTA 버튼 강조

### 4-7. 마이페이지 (`mypage.css` + 각 서브컴포넌트)

**현재 문제**
- 탭 네비게이션이 텍스트만 (아이콘 없음)
- `StudyAnal` 차트가 placeholder 수준 (실제 차트 라이브러리 미사용)
- `Achievement` 배지 카드가 정적 (달성/미달성 상태 시각 차이 약함)
- `JobRecommendation` 카드가 텍스트 위주 — 매칭율 시각화 없음
- 프로필 아바타가 이니셜 텍스트만

**개선 방향**
- 탭 버튼에 SVG 아이콘 추가 (홈, 차트, 노트, 트로피, 설정, 별)
- `StudyAnal`: recharts 또는 순수 CSS 바 차트로 실제 데이터 시각화
- `Achievement` 미달성 배지: grayscale filter + 잠금 아이콘 오버레이
- `JobRecommendation`: 매칭율을 원형/바 프로그레스로 시각화
- 프로필 아바타: 이니셜 + 랜덤 gradient 배경 (이름 해시 기반)

---

## 5. 인터랙션 및 애니메이션

### 5-1. 추가해야 할 인터랙션 (현재 없는 것)

| 위치 | 현재 | 추가할 것 |
|------|------|---------|
| 페이지 전환 | 즉시 전환 | `fadeIn` 0.2초 진입 애니메이션 |
| 버튼 클릭 | `translateY(0)` | ripple 효과 (CSS pseudo-element) |
| 카드 진입 | 즉시 표시 | stagger fadeInUp (목록 항목 순차 등장) |
| 입력 포커스 | 기본 outline | border + label float 애니메이션 |
| 토스트/알림 | 없음 | 상단 슬라이드인 토스트 컴포넌트 추가 |
| 로딩 상태 | 텍스트("로딩 중") | skeleton UI 또는 spinner |
| 모달 열기/닫기 | 즉시 | `scale(0.95)→1` + `opacity 0→1` |

### 5-2. 토스트 컴포넌트 신규 추가
- **파일 신규 생성**: `FE/src/components/common/Toast.jsx` + `toast.css`
- API 성공/실패, 저장 완료 등에 활용
- 현재 `alert()` 또는 에러 div로 처리하는 모든 피드백을 토스트로 교체

### 5-3. 스켈레톤 로딩 컴포넌트
- **파일 신규 생성**: `FE/src/components/common/Skeleton.jsx`
- API 응답 대기 중 shimmer 효과 플레이스홀더
- 홈 통계 카드, 마이페이지 데이터 로딩 시 사용

### 5-4. 페이지 진입 애니메이션 (`style.css`에 추가)
```css
@keyframes pageEnter {
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
}
.page-enter { animation: pageEnter var(--transition-slow) both; }
```
각 페이지 루트 div에 `page-enter` 클래스 추가.

---

## 6. 반응형 개선

### 6-1. 브레이크포인트 통일
현재 파일마다 다른 기준점 사용. `style.css`에 CSS 커스텀 미디어로 통일:

| 이름 | 기준 | 대상 |
|------|------|------|
| `sm` | 480px | 모바일 |
| `md` | 768px | 태블릿 |
| `lg` | 1024px | 소형 데스크톱 |
| `xl` | 1280px | 데스크톱 |

### 6-2. 마이페이지 탭 — 모바일 처리
- **현재**: 탭이 가로 스크롤 (항목 많을 때 잘림)
- **수정**: 모바일에서 하단 고정 탭바로 변경 (5개 주요 탭만)

### 6-3. 문제 풀이 페이지 — 모바일 레이아웃
- **현재**: 타이머와 진행바가 같은 줄 — 좁음
- **수정**: 모바일에서 타이머를 헤더 우측, 진행바를 헤더 하단으로 분리

### 6-4. 헤더 — 모바일 메뉴
- **현재**: 홈 헤더 버튼이 모바일에서 줄바꿈됨
- **수정**: 모바일에서 햄버거 메뉴 또는 아이콘만 표시

---

## 7. 중복 코드 통합

### 7-1. 과목 코드 변환 유틸 (`FE/src/utils/mappings.js` 신규 생성)
현재 아래 파일 각각에 중복 선언된 변환 맵을 하나로 통합:

- `FE/src/services/learningSession.js` — `SUBJECT_TO_API`, `DIFFICULTY_TO_API`
- `FE/src/components/MyPage/ReviewNote/ReviewNote.jsx` — `SUBJECT_MAP`, `REVERSE_DIFFICULTY_MAP`
- `FE/src/components/MyPage/JobRecommendation/SubjectAnalysis.jsx` — `SUBJECT_LABEL`, `SUBJECT_KEY`
- `FE/src/pages/Home/HomePage.jsx` — 인라인 과목 레이블 변환

```js
// FE/src/utils/mappings.js (신규)
export const SUBJECT_CODE_TO_LABEL = { os: '운영체제', ds: '자료구조', db: '데이터베이스' }
export const SUBJECT_CODE_TO_API  = { os: 'OS', ds: 'DS', db: 'DB' }
export const DIFFICULTY_TO_LABEL  = { beginner: '초급', intermediate: '중급', expert: '고급' }
export const DIFFICULTY_TO_API    = { beginner: 'BEGINNER', intermediate: 'INTERMEDIATE', expert: 'EXPERT' }
// ... 역방향 맵 포함
```

### 7-2. 날짜 포맷 유틸 (`FE/src/utils/format.js` 신규 생성)
- `HomePage.jsx`의 `formatTimestamp` 함수가 인라인 정의됨
- 동일 로직이 마이페이지 최근 활동에서도 필요
- 공통 유틸로 분리

```js
// FE/src/utils/format.js (신규)
export function formatRelativeTime(isoString) { ... }  // "3시간 전", "어제"
export function formatDate(isoString) { ... }           // "2026-04-29"
export function formatDuration(seconds) { ... }         // "12분 30초"
```

### 7-3. `wrongProblems.js` vs `wrongNotesApi.js` 역할 정리
- `wrongProblems.js`: localStorage 기반 오답 저장/조회
- `wrongNotesApi.js`: BE API 기반 오답 조회
- 두 파일의 역할을 명확히 분리하거나, API 우선 + fallback 로직을 하나의 파일로 통합

---

## 우선순위 요약

### Phase 1 — 기반 정리 (1~2일)
- [ ] `index.html` 타이틀 변경
- [ ] `App.jsx` 오타 라우트 수정 (`achievment` → `achievement`)
- [ ] `App.jsx` 마이페이지 ProtectedRoute 추가
- [ ] `theme.css` 토큰 보강 (radius, transition, accent 변수)
- [ ] `auth.css` 테마 변수 적용 (하드코딩 색상 제거)
- [ ] `style.css` 공통 버튼/카드 클래스 정의
- [ ] `FE/src/utils/mappings.js` 생성 후 중복 변환 맵 통합
- [ ] `FE/src/utils/format.js` 생성

### Phase 2 — 디자인 개선 (3~5일)
- [ ] 전역 스크롤바, 포커스 링, 페이지 진입 애니메이션 추가
- [ ] 인증 페이지 리디자인 (테마 변수, 포커스 효과, 아이콘 토글)
- [ ] 홈 페이지: 통계 카운트업, 빈 상태 디자인, hover 개선
- [ ] 과목 선택 페이지: 선택 상태 강화, 슬라이더 개선, 시작 버튼 비활성화
- [ ] 문제 페이지: 타이머 긴박감, 해설 카드 스타일, 스텝 인디케이터
- [ ] 결과 페이지: SVG 애니메이션, 카운트업, stagger 리뷰 리스트
- [ ] 이어서 학습: 삭제 버튼 hover-only, 상대 시간 표시
- [ ] 마이페이지 탭: 아이콘 추가, 모바일 하단 탭바

### Phase 3 — 컴포넌트 추가 (2~3일)
- [ ] Toast 컴포넌트 신규 생성 + 기존 alert 대체
- [ ] Skeleton 로딩 컴포넌트 신규 생성
- [ ] 마이페이지 StudyAnal 실제 차트 구현
- [ ] JobRecommendation 매칭율 시각화
- [ ] Achievement 미달성 배지 잠금 스타일
