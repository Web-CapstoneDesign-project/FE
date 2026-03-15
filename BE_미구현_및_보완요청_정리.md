# BE 미구현 및 보완 요청 정리 (FE 통합 기준)

작성일: 2026-03-15  
최종 업데이트: 2026-03-15 (브라우저 콘솔 실측 로그 반영)
원칙: **BE 코드는 수정하지 않고(읽기 전용), 현재 BE 구현 상태를 기준으로 FE 통합 관점에서 정리**

---

## 1) 첨부 API 명세 대비 미구현 항목

아래 항목은 첨부 명세에는 있으나, 현재 BE 컨트롤러 코드에서 라우트 확인이 되지 않았습니다.

- `GET /api/learning-sessions/resume`
  - 기대: 진행 중 학습 세션 조회 + 이어하기 진입 데이터
  - 현재 FE 영향: `ContinueStudy`는 로컬 fallback(`continueStudy`) 사용 중
  - 문제점: 명세에는 존재하나 런타임에서 `500` 발생 확인(정상 응답 미제공)

- `GET /api/wrong-notes`
  - 기대: 사용자 오답노트 목록 조회
  - 현재 FE 영향: 오답노트는 FE 저장소(`wrongProblems`) 사용 중
  - 문제점: 런타임에서 `500` 발생 확인(서버 기준 오답 목록 조회 불가)

- `GET /api/wrong-notes/{problemId}`
  - 기대: 오답 상세(문항/보기/정답/해설) 조회
  - 현재 FE 영향: 문제 제출 시점의 응답 데이터로 FE에서 상세 저장
  - 문제점: 상세 API 명세는 있으나 본 테스트에서는 목록 API(`wrong-notes`)가 먼저 `500`으로 실패해 상세 흐름 검증 불가

### 1-1) 왜 문제인가 (요약)

1. 명세-구현 불일치 위험
   - 문서에 있는 API를 FE가 그대로 호출하면, 실제 BE 라우트가 없을 때 런타임 오류(404/5xx) 발생

2. 데이터 일관성 저하
   - 오답/이어하기를 FE 로컬 저장소로만 관리하면 서버 데이터와 사용자 화면이 분리됨

3. 디바이스 간 연속성 단절
   - 동일 계정으로 다른 환경에서 접속 시 학습 이어하기/오답노트 연속성이 깨짐

---

## 2) 현재 구현 확인된 BE API (정상 연동 가능)

- 인증
  - `POST /api/auth/signup`
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `POST /api/auth/refresh`

- 과목
  - `GET /api/subjects`

- 학습세션
  - `POST /api/learning-sessions`
  - `GET /api/learning-sessions/{sessionId}/current-problem`
  - `POST /api/learning-sessions/{sessionId}/submissions`
  - `POST /api/learning-sessions/{sessionId}/next`
  - `POST /api/learning-sessions/{sessionId}/finish`
  - `GET /api/learning-sessions/{sessionId}/result`

- 사용자/설정
  - `GET /api/users/me`
  - `PATCH /api/users/me`
  - `GET /api/users/me/settings`
  - `PATCH /api/users/me/settings`

- 추천
  - `GET /api/recommendations`
  - `POST /api/recommendations/generate`

> 주의: 라우트 존재와 별개로, 실제 실행 시점에는 일부 엔드포인트가 `500`을 반환할 수 있음(아래 2-1 참고)

### 2-1) 2026-03-15 런타임 관측 결과 (브라우저 콘솔 기준)

- `GET /api/learning-sessions/resume` → `500 Internal Server Error` 반복 발생
- `GET /api/wrong-notes` → `500 Internal Server Error` 반복 발생
- `GET /api/recommendations` → `500 Internal Server Error` 발생
- `POST /api/recommendations/generate` → `500 Internal Server Error` 발생
- `GET /api/learning-sessions/{sessionId}/current-problem` 일부 요청 `400 Bad Request` 발생
  - 해석: FE가 전달한 sessionId 상태(완료/무효/권한 불일치 등) 또는 BE validation 로직에서 실패 가능성
  - FE에서는 100% 완료 항목 자동 제거/정리 로직을 반영했으므로, 잔여 `400`은 BE 세션 상태 검증/에러 응답 메시지 보강 필요

---

## 3) FE 통합 관점의 보완 필요 사항 (우선순위)

### P1 (핵심)
1. `GET /api/learning-sessions/resume` 안정화
  - 현상: 런타임 `500`
  - 필요: 정상/없음/완료 상태를 명확히 분기하여 `200 + data|null` 또는 의도된 4xx 코드로 반환
  - 기대효과: `ContinueStudy`를 BE 기준으로 신뢰 가능하게 전환

2. `GET /api/wrong-notes`, `GET /api/wrong-notes/{problemId}` 안정화
  - 현상: 목록 API 런타임 `500`
  - 필요: 인증 사용자 기준 빈 목록일 때도 정상 응답(`wrongCount:0, problems:[]`) 보장
  - 기대효과: 오답노트 데이터 소스 표준화 (현재 FE 저장소 의존 제거)

3. 추천 API 안정화 (`/api/recommendations`, `/api/recommendations/generate`)
  - 현상: 런타임 `500`
  - 필요: 학습 데이터 부족/AI 호출 실패 시 graceful fallback 메시지와 안정 응답 포맷 제공

### P2 (품질/일관성)
4. 사용자 프로필 수정 API 범위 확장 검토
   - 현재 `PATCH /api/users/me`는 `name`만 허용
   - FE에서 이메일/비밀번호 변경 기능은 안내 메시지로 제한 중

5. 통계 전용 API 검토
   - 예: 홈/마이페이지에서 날짜별/과목별 집계 반환
   - FE 로컬 집계 로직 단순화 가능

---

## 4) FE가 현재 적용한 임시/호환 전략

- `os/ds/db` 코드로 통일 (API는 `OS/DS/DB` 매핑)
- 문제 데이터는 학습세션 API 응답 사용 (FE 로컬 문제 JSON 의존 제거)
- 오답노트는 제출 응답 기반으로 FE 저장소에 상세 적재
- `resume/wrong-notes` API가 없어도 동작하도록 fallback 유지
- 문제 진행 중 이탈 시 `continueStudy` 스냅샷 저장
- 진행률 100% 항목은 `ContinueStudy`에서 자동 제거

### 4-1) 2026-03-15 추가 적용

- FE에 **호환 모드 연동** 추가 완료
  - `GET /api/learning-sessions/resume` 우선 호출, 실패 시 로컬 fallback
  - `GET /api/wrong-notes`, `GET /api/wrong-notes/{problemId}` 우선 호출, 실패 시 로컬 fallback
- FE에 **인증 자동복구 플로우** 추가 완료
  - 보호 API에서 `401/403` 발생 시 `POST /api/auth/refresh` 자동 호출(1회)
  - refresh 성공 시 원 요청 자동 재시도
  - refresh 실패 시 토큰/세션 정리 후 로그인 화면으로 자동 유도
- 즉, API가 실제로 열려 있으면 즉시 서버 데이터 기반으로 동작하고, 미구현이면 기존 방식으로 안전 동작

---

## 5) BE 구현 시 권장 응답 최소 필드

### `GET /api/learning-sessions/resume`
- `sessionId`, `subjectCode`, `difficulty`, `studyMode`, `durationMinutes`, `remainingSeconds`, `currentProblemOrder`, `totalProblemCount`

### `GET /api/wrong-notes`
- 배열 항목: `problemId`, `subjectCode`, `difficulty`, `question`, `selectedChoiceNumber`, `correctChoiceNumber`, `updatedAt`

### `GET /api/wrong-notes/{problemId}`
- `problemId`, `question`, `choices[]`, `selectedChoiceNumber`, `correctChoiceNumber`, `explanation`

---

## 6) 결론

현재 FE/BE 통합은 주요 흐름(인증, 과목, 학습세션, 사용자설정, 추천)까지 연결 완료되었습니다.  
첨부 명세 기준으로 남은 큰 갭은 **resume / wrong-notes API 3종 + 추천 API 런타임 안정화**입니다.

현재 상태는 “미구현 추정”을 넘어서, **실행 환경에서 500/400이 재현되는 단계**이므로,
- BE에서 원인 로그 추적(예외 타입/핸들러/비즈니스 조건)과
- 빈 데이터/완료 세션에 대한 정상 응답 정책 정의
가 우선 필요합니다.

현재는 FE에서 해당 3종 API를 **조건부로 이미 사용**하도록 구현되어 있어,
- API가 존재하면 서버 기반 동작,
- API가 없으면 로컬 fallback 동작
으로 운영 리스크를 낮춘 상태입니다.

---

## 7) BE 전달용 체크리스트 (재현 절차 + 기대/실제 응답)

### 7-1) 사전 조건

- BE 서버 실행: `http://localhost:8080`
- FE 서버 실행: `http://localhost:3000` (Vite proxy로 `/api` 전달)
- 테스트 계정 로그인 완료 (Bearer 토큰 확보)

---

### 7-2) 진행중인 학습 조회 (`GET /api/learning-sessions/resume`)

**재현 절차**
1. FE 로그인
2. `이어서 학습` 페이지 진입 (또는 브라우저에서 `GET /api/learning-sessions/resume` 직접 호출)

**기대 응답**
- 진행중 세션이 있으면
  - `200 OK`
  - `data.sessionId`, `subjectCode`, `difficulty`, `studyMode`, `totalProblemCount` 등 반환
- 진행중 세션이 없으면
  - `200 OK`
  - `data: null` 또는 빈 객체(명확한 규약 필요)

**실제 응답(관측)**
- `500 Internal Server Error` 반복 발생

**영향**
- FE가 서버 기반 이어하기를 신뢰할 수 없어 fallback에 의존
- 콘솔 에러 지속 발생

---

### 7-3) 오답노트 목록 조회 (`GET /api/wrong-notes`)

**재현 절차**
1. FE 로그인
2. 마이페이지 > 오답노트 진입 (내부에서 목록 API 호출)

**기대 응답**
- 오답이 있으면
  - `200 OK`, `wrongCount > 0`, `problems[]`
- 오답이 없으면
  - `200 OK`, `wrongCount: 0`, `problems: []`

**실제 응답(관측)**
- `500 Internal Server Error`

**영향**
- 서버 기반 오답노트 로딩 실패
- FE는 로컬 저장소 fallback에 의존

---

### 7-4) 오답문제 상세 조회 (`GET /api/wrong-notes/{problemId}`)

**재현 절차**
1. 오답노트 목록에서 problemId 확보
2. `GET /api/wrong-notes/{problemId}` 호출

**기대 응답**
- `200 OK`
- `question`, `choices[]`, `selectedChoiceNumber`, `correctChoiceNumber`, `explanation`

**실제 응답(관측)**
- 목록 API가 500으로 선실패하여 상세 흐름 정상 검증이 어려움

**영향**
- 과거 오답 상세를 서버 기준으로 복원/동기화 불가

---

### 7-5) 추천 조회/생성 API (`GET /api/recommendations`, `POST /api/recommendations/generate`)

**재현 절차**
1. 로그인 후 홈/마이페이지에서 추천 섹션 진입
2. 추천 조회 또는 생성 버튼 동작

**기대 응답**
- `200 OK`
- 추천 직무/사유 반환

**실제 응답(관측)**
- `500 Internal Server Error`

**영향**
- 추천 UI 노출 실패
- FE에서 에러 fallback만 수행

---

### 7-6) 현재 문제 조회 일부 400 (`GET /api/learning-sessions/{sessionId}/current-problem`)

**재현 절차**
1. 세션 진행/완료/이탈 상태를 반복
2. 특정 sessionId로 현재 문제 조회 요청

**기대 응답**
- 유효 세션: `200 OK`
- 무효/완료 세션: 의도된 4xx + 명확한 코드/메시지

**실제 응답(관측)**
- 일부 `400 Bad Request`

**영향**
- FE에서 상태 분기 처리가 어려움(완료/권한/유효성 실패 원인 구분 어려움)

---

### 7-7) BE 요청 액션 아이템

- [ ] `resume` API: 500 원인 제거 및 “진행중 없음” 정상 응답 규약 확정
- [ ] `wrong-notes` 목록 API: 빈 목록 포함 정상 응답 보장
- [ ] `wrong-notes/{problemId}` 상세 API: 목록과 동일한 인증/예외 규약 정렬
- [ ] 추천 API 2종: 500 원인 제거 및 실패 시 fallback 가능한 에러 코드/메시지 표준화
- [ ] `current-problem` 400 케이스: 에러 코드 분리(완료/권한/유효성) 및 메시지 명확화

---

### 7-8) FE 임시 대응 상태(공유용)

- [x] `resume/wrong-notes` API 우선 호출 + 실패 시 로컬 fallback
- [x] 보호 API `401/403` 시 토큰 재발급(`POST /api/auth/refresh`) 1회 자동 재시도
- [x] 재발급 실패 시 토큰/사용자 정보 정리 후 로그인 자동 유도
- [x] 문제 진행 중 이탈 스냅샷 저장
- [x] 진행률 100% 항목 자동 제거
- [x] CORS 회피용 FE proxy 적용 (BE 무수정)
