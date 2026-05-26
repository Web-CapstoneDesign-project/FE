# FE-BE 연동 현황 전수 점검

- 작성일: 2026-05-26
- 기준 BE: `BE` 저장소 `test_branch`, commit `8c44306`
- 기준 FE: 현재 `FE` 작업 폴더
- 원칙: `BE/`는 읽기 전용으로 확인만 했고, 문서는 `FE/`에만 작성함

## 요약

현재 BE에 공개된 HTTP API는 총 20개이며, FE에는 대부분 호출 코드가 존재한다.

다만 "호출 함수가 있다"와 "제품 흐름이 완성됐다"는 다르다. 전수 점검 결과는 아래와 같다.

| 구분 | 상태 |
|---|---|
| BE 공개 API인데 FE 호출이 전혀 없는 항목 | 없음 |
| FE에서 호출하고 화면까지 연결된 항목 | 인증, 사용자 프로필/설정, 학습 세션 기본 흐름, 오답노트, 직무추천, AI 문제생성 |
| FE가 호출하지만 BE에 없는 항목 | `GET /api/learning-sessions/resume` |
| 주요 미흡 지점 | 9개 과목 지원 불완전, 이어하기 API 부재, 다음 문제 응답 필드 부족, 통계 localStorage 의존, 추천 API 에러 처리 미흡 |

## API 폴더 명세서 대조 결과

`API/` 하위 MD/CSV 명세도 함께 확인했다. 결론은 `API` 폴더 명세가 FE가 참고하기 좋은 문서이긴 하지만, 현재 `BE/test_branch` 실제 코드와 일부 차이가 있다.

| 항목 | API 폴더 명세 | BE 실제 코드 | FE 현재 상태 | 판단 |
|---|---|---|---|---|
| 진행중인 학습 조회 | `GET /api/learning-sessions/resume` 존재 | 컨트롤러 라우트 없음 | FE가 호출 후 localStorage fallback | 명세 기준으로는 필요 API지만 BE 미구현 |
| AI 문제 생성 | 명세 목록에 없음 | `POST /api/problems/generate` 존재 | `ProblemGenerate.jsx`에서 호출 | API 명세 누락 |
| 직무 추천 조회 | `POST /api/recommendations/generate`만 명세 | `GET /api/recommendations`, `POST /generate` 둘 다 존재 | FE는 GET 먼저, 실패 시 POST | API 명세 누락 |
| 과목 조회 | `DS/OS/DB` 3개 예시 | `SubjectCode`는 9개, `groupCode` 포함 응답 | 일부 화면만 9개 대응 | API 명세가 구버전 가능성 높음 |
| 현재 문제 조회 | 응답 필드 `submitted` | 실제 DTO는 `alreadySubmitted` | FE는 `alreadySubmitted` 사용 | API 명세와 실제 응답 필드명 불일치 |
| 다음 문제 이동 | 문제/선택지만 명세 | 실제도 `subjectCode/difficulty/studyMode` 없음 | 다음 문제부터 메타 정보 손실 가능 | 명세와 실제 모두 FE 요구에 부족 |
| 학습 결과 조회 | `data.results[]`, 항목 `correct` | 실제 DTO는 `data.problems[]`, 항목 `isCorrect` | FE는 `result.problems` 사용 | API 명세와 실제 응답 구조 불일치 |
| 학습 세션 종료 | `data.sessionId/sessionStatus/endedAt` | 실제 응답 `data: null` | FE는 응답 data 미사용 | API 명세와 실제 응답 불일치 |
| 시험 모드 답안 제출 | `submitted: true` 중심 | 실제 `SubmissionResponse` 공통 구조 반환 | FE는 `nextProblemAvailable` 중심 | 명세와 실제 응답 불일치 |
| 회원가입 | 사용자 data 반환 명세 | 실제 `ApiResponse<Void>`, `data: null` | FE는 data 미사용 | 문제는 없지만 명세 불일치 |
| 내 정보 조회 | `role` 포함 명세 | 실제 `UserResponse`는 `id/email/name` | FE는 role 미사용 | 명세 불일치 |
| 오답 상세 조회 | MD가 placeholder 상태 | 실제 `WrongNoteDetailResponse` 존재 | FE는 실제 구조 기준 사용 | API 명세 미완성 |
| 직무 추천 응답 | `roadmap` 없음 | 실제 `roadmap` 포함 | FE는 roadmap 표시 | API 명세 누락 |

따라서 FE 연동 기준은 `API/` 명세만 따르면 위험하다. 현재 시점에는 `BE` 실제 controller/dto를 1차 기준으로 보고, `API/` 문서는 BE팀과 맞춰야 할 계약 문서로 보는 것이 맞다.

## BE API 전체 매핑

상태 기준:

- 완료: FE 서비스와 실제 화면 흐름이 BE 스펙에 맞게 연결됨
- 부분: 호출은 하지만 화면, 데이터 모델, 에러 처리, 필드 활용에 결함이 있음
- 미연동: BE 공개 API가 있으나 FE 호출이 없음
- 역미연동: FE가 호출하지만 BE 공개 API가 없음

| 영역 | BE API | FE 연결 위치 | 상태 | 비고 |
|---|---|---|---|---|
| Auth | `POST /api/auth/signup` | `src/services/localAuth.js`, `src/components/SignIn/SignIn.jsx` | 완료 | BE 요청 필드 `email`, `name`, `password`, `passwordConfirm`, `termsAgreed` 전송 |
| Auth | `POST /api/auth/login` | `src/services/localAuth.js`, `src/components/Login/Login.jsx` | 완료 | access/refresh token 저장, user 캐시 저장 |
| Auth | `POST /api/auth/logout` | `src/services/localAuth.js`, `src/components/Home/Home.jsx` | 완료 | 실패해도 로컬 토큰 정리 |
| Auth | `POST /api/auth/refresh` | `src/services/apiClient.js` | 완료 | 만료 임박 또는 401/403 시 refresh 시도 |
| User | `GET /api/users/me` | `src/services/localAuth.js`, `src/services/userProfile.js`, `ProtectedRoute`, `Home`, `Settings` | 완료 | 보호 라우트와 사용자명 표시에서 사용 |
| User | `PATCH /api/users/me` | `src/services/userProfile.js`, `src/components/MyPage/Settings.jsx` | 완료 | BE가 `name`만 지원하므로 FE도 email은 readOnly |
| User | `GET /api/users/me/settings` | `src/services/userProfile.js`, `src/contexts/ThemeContext.jsx`, `Settings.jsx` | 완료 | 서버 설정을 테마/설정 화면에 반영 |
| User | `PATCH /api/users/me/settings` | `src/services/userProfile.js`, `Settings.jsx` | 부분 | 설정값 저장은 되지만 알림/자동저장의 실제 기능 동작은 FE에 없음 |
| Subject | `GET /api/subjects` | `src/services/learningSession.js`, `src/components/SelectCourse/selectPage.jsx` | 부분 | 과목 목록은 동적 로드하나 `groupCode`를 UI 그룹화에 쓰지 않고, 일부 화면은 3개 CS 과목만 하드코딩 |
| Session | `POST /api/learning-sessions` | `src/services/learningSession.js`, `SelectPage` | 부분 | 세션 생성은 가능하나 `LandingPage`의 기존 `onStart`가 먼저 `/problem`으로 이동하는 레거시 흐름이 남아 있음 |
| Session | `GET /api/learning-sessions/{sessionId}/current-problem` | `src/services/learningSession.js`, `ProblemPageApi.jsx` | 부분 | 문제 로드는 됨. 단, `alreadySubmitted=true`일 때 선택답/정답/해설이 응답에 없어 새로고침 후 답안 상태 복원이 불완전 |
| Session | `POST /api/learning-sessions/{sessionId}/submissions` | `src/services/learningSession.js`, `ProblemPageApi.jsx` | 완료 | 선택지 번호와 경과 시간을 제출 |
| Session | `POST /api/learning-sessions/{sessionId}/next` | `src/services/learningSession.js`, `ProblemPageApi.jsx` | 부분 | BE `NextProblemResponse`에 `subjectCode`, `difficulty`, `studyMode`가 없어 다음 문제부터 헤더/이어하기 스냅샷의 메타 정보가 비어질 수 있음 |
| Session | `POST /api/learning-sessions/{sessionId}/finish` | `src/services/learningSession.js`, `ProblemPageApi.jsx` | 완료 | 결과 조회 전 세션 종료 호출 |
| Session | `GET /api/learning-sessions/{sessionId}/result` | `src/services/learningSession.js`, `ProblemPageApi.jsx`, `ResultsPage` | 부분 | 결과 화면은 표시됨. 그러나 `submittedCount`, `accuracy`, `isCorrect`, `problemOrder`, `problemId` 등 일부 BE 필드는 활용하지 않고, 통계 저장은 localStorage 기반 |
| Wrong Note | `GET /api/wrong-notes` | `src/services/wrongNotesApi.js`, `ReviewNote.jsx` | 부분 | 목록 조회는 연결됨. 단, 필터 UI가 `OS/DS/DB` 3개만 지원해 BE의 9개 과목 전체를 필터링하지 못함 |
| Wrong Note | `GET /api/wrong-notes/{problemId}` | `src/services/wrongNotesApi.js`, `ReviewNote.jsx` | 부분 | 상세 조회는 연결됨. 목록 개수만큼 상세 API를 병렬 호출하는 N+1 구조이고 `choiceNumber`를 직접 쓰지 않음 |
| Recommendation | `GET /api/recommendations` | `JobRecommendation.jsx` | 부분 | 호출됨. BE는 GET도 실시간 생성인데 FE는 실패 시 무조건 POST generate로 fallback하여 에러 원인 구분이 안 됨 |
| Recommendation | `POST /api/recommendations/generate` | `JobRecommendation.jsx` | 부분 | 호출됨. 별도 "다시 생성" 액션은 없고 GET 실패 fallback으로만 사용됨 |
| Problem Generation | `POST /api/problems/generate` | `src/services/problemService.js`, `ProblemGenerate.jsx` | 부분 | 문제 생성은 가능하고 ID를 보여줌. 생성된 문제를 바로 학습 세션으로 연결하는 후속 흐름은 없음 |

## BE에는 있으나 FE가 덜 쓰는 데이터

공개 엔드포인트 자체는 모두 FE 호출 지점이 있다. 대신 BE 응답 필드나 내부 기능 중 FE가 충분히 활용하지 못하는 부분이 있다.

| BE 데이터/기능 | 현재 FE 상태 | 영향 |
|---|---|---|
| `SubjectResponse.groupCode` | `SelectPage`에서 사용하지 않음 | CS/Frontend/Backend 그룹 구분 없이 단일 그리드로 표시 |
| 9개 `SubjectCode` | `SelectPage`, `ProblemGenerate`, `mappings.js` 일부는 대응하지만 `studyHistory`, `ResultsCard`, `ReviewNote` 필터는 3개 과목 중심 | FE/BE/CS 신규 과목 학습 결과가 DB 등으로 오분류되거나 라벨이 비어질 수 있음 |
| `SessionResultResponse.accuracy` | 결과 화면에서 자체 계산 | BE 기준 정답률과 FE 표시값이 달라질 여지 |
| `SessionResultResponse.submittedCount` | 미사용 | 미응답 문제 수 표현이 어려움 |
| `ProblemResult.isCorrect` | 미사용 | FE가 선택지 인덱스로 다시 판정 |
| `SubmissionResponse.correct` | 직접 활용이 제한적 | 정오답 판정 UI가 `correctChoiceNumber` 중심 |
| `JobRecommendationResponse.roadmap.title` | 로드맵 제목은 거의 표시하지 않음 | 추천 로드맵 정보 일부가 화면에 안 보임 |
| `ProblemGenerationResponse.problemIds` | ID 문자열 표시만 함 | 생성 직후 학습/검수로 이어지지 않음 |
| `LearningSessionRepository.findTopByUserAndSessionStatusOrderByStartedAtDesc` | BE 내부 repository에는 있지만 controller/service 공개 API 없음 | 이어하기 기능을 서버 기준으로 구현할 기반은 있으나 아직 API로 노출되지 않음 |

## FE는 호출하지만 BE에 없는 부분

| FE 호출 | 위치 | BE 상태 | 영향 |
|---|---|---|---|
| `GET /api/learning-sessions/resume` | `src/services/learningSession.js`, `src/components/ContinueStudy/ContinueStudy.jsx` | `LearningSessionController`에 라우트 없음 | 이어하기 화면은 서버 복구가 안 되고 localStorage `continueStudy` fallback에 의존 |

관련 BE 내부 근거:

- `LearningSessionRepository`에는 `findTopByUserAndSessionStatusOrderByStartedAtDesc(User user, SessionStatus status)`가 있음
- 하지만 `LearningSessionService`와 `LearningSessionController`에는 resume 메서드가 없음

## FE 기능은 있지만 BE API가 없는 부분

| FE 기능 | 현재 구현 | 필요한 BE API 후보 |
|---|---|---|
| 홈/마이페이지 학습 통계 | `src/services/studyHistory.js` localStorage 기반 | `GET /api/statistics/summary`, `GET /api/statistics/by-subject`, `GET /api/statistics/daily` |
| 최근 활동 | localStorage `be_study_history` 기반 | `GET /api/learning-sessions/recent` 또는 statistics API |
| 업적 | localStorage 학습 이력으로 계산 | 서버 업적 API 또는 통계 API |
| 이어하기 삭제 | localStorage 항목만 삭제 가능 | `DELETE /api/learning-sessions/{sessionId}` 또는 abandon API |
| 오답노트 항목 삭제/해결 처리 | 없음 | `DELETE /api/wrong-notes/{problemId}` 또는 `PATCH /api/wrong-notes/{problemId}` |
| 학습 데이터 내보내기 | `Settings.jsx`에서 alert placeholder | 서버 백업/내보내기 API 또는 FE local export 구현 |

## 주요 미흡 사항

### 1. 9개 과목 지원이 화면별로 불일치

BE `SubjectCode`는 9개다.

- CS: `OS`, `DS`, `DB`
- Frontend: `API_INTEGRATION`, `JS_SCSS`, `REACT_STATE_HOOKS`
- Backend: `API_AND_NETWORK`, `DB_AND_DATA`, `ARCHITECTURE_AND_INFRA`

FE 일부는 9개를 지원하지만 일부는 아직 3개만 전제한다.

| 위치 | 문제 |
|---|---|
| `src/services/studyHistory.js` | `SUBJECT_LABELS`, `SUBJECT_NORMALIZE`가 `os/ds/db` 중심. 알 수 없는 과목을 `db`로 fallback |
| `src/components/Problem/ResultsCard.jsx` | 결과 화면 과목 라벨이 `OS/DS/DB`만 조건부 표시 |
| `src/components/MyPage/ReviewNote/SubjectFilter.jsx` | 오답노트 필터가 `os/ds/db`만 표시 |
| `src/components/MyPage/ReviewNote/ReviewNote.jsx` | `SUBJECT_MAP`이 3개 과목만 대응 |
| `src/components/MyPage/StudyAnal/*` | localStorage 이력에 의존하므로 신규 과목 라벨/집계 신뢰도 낮음 |

우선 조치:

- `src/utils/mappings.js`를 단일 출처로 두고 모든 화면의 과목 라벨/변환을 여기로 통합
- `studyHistory.normalizeSubject()`의 기본값 `db` fallback 제거
- 오답노트 필터는 `/api/subjects` 응답 또는 공통 mappings의 전체 과목 목록을 사용

### 2. 이어하기는 서버 연동처럼 보이지만 실제로는 미완성

FE는 `GET /api/learning-sessions/resume`을 호출하지만 BE에는 해당 라우트가 없다.

현재 동작:

1. `ContinueStudy.jsx` 진입
2. `getResumeSessionWithPolicy()` 호출
3. API 실패
4. localStorage `continueStudy` 목록 표시

영향:

- 다른 기기/브라우저에서 이어하기 불가
- localStorage 삭제 시 복구 불가
- 서버에는 진행 중 세션이 있어도 FE가 서버 기준으로 찾지 못함

권장:

- BE에 `GET /api/learning-sessions/resume` 추가
- 진행 중 세션이 없을 때는 `200 + data: null`로 명확히 응답
- FE는 404만이 아니라 405/501도 "미지원"으로 분류하도록 보완

### 3. 다음 문제 응답에 메타데이터가 부족

`CurrentProblemResponse`에는 `subjectCode`, `difficulty`, `studyMode`가 있지만 `NextProblemResponse`에는 없다.

현재 FE `ProblemPageApi.jsx`는 `problemData`를 다음 문제 응답으로 교체한다. 따라서 다음 문제부터 아래 정보가 사라질 수 있다.

- 상단 과목명
- 난이도 칩
- 모드 칩
- 이어하기 localStorage 스냅샷의 subject/difficulty/mode

해결 방향:

- BE `NextProblemResponse`에 `subjectCode`, `difficulty`, `studyMode` 추가
- 또는 FE가 `session` 메타데이터를 별도 상태로 보존하고 문제 데이터와 분리

### 4. 이미 제출한 문제 복원 정보가 부족

`GET /api/learning-sessions/{sessionId}/current-problem`은 `alreadySubmitted`만 내려준다.

FE는 이미 제출된 문제를 감지하면 제출 상태를 만들지만 아래 값을 알 수 없다.

- 사용자가 선택한 번호
- 정답 번호
- 해설
- 정오답 여부

영향:

- 제출 직후 새로고침하면 정답/오답 UI를 제대로 복원하지 못함
- "다음 문제로 이동하세요" 안내만 가능

권장:

- BE `CurrentProblemResponse`에 이미 제출된 경우 `selectedChoiceNumber`, `correctChoiceNumber`, `explanation`, `correct`를 포함

### 5. 학습 통계는 서버 데이터가 아니라 localStorage 기반

다음 화면은 BE 통계 API가 아니라 `src/services/studyHistory.js`를 읽는다.

- `Home.jsx`
- `SummaryContent.jsx`
- `StudyAnal.jsx`
- `SubjectProgressChart.jsx`
- `LearningTrendChart.jsx`
- `Achievement.jsx`

현재 `ProblemPageApi.jsx`에서 세션 결과를 받은 뒤 localStorage `be_study_history`에 저장한다. 즉, BE 결과 API를 한 번 받은 브라우저에만 통계가 남는다.

영향:

- 다른 기기에서 통계 불일치
- localStorage 삭제 시 통계 손실
- 결과 화면을 거치지 않은 세션은 통계 누락 가능

권장:

- 단기: localStorage 구조를 공통 mappings 기준으로 정리
- 중기: BE 통계 API 추가 후 Home/MyPage 통계를 서버 기준으로 전환

### 6. 추천 API 에러 처리가 거칠다

`JobRecommendation.jsx`는 다음 순서로 동작한다.

1. `GET /api/recommendations`
2. 실패하면 무조건 `POST /api/recommendations/generate`

문제:

- BE의 `GET /api/recommendations`도 내부적으로 실시간 추천을 생성한다
- 인증 실패, 네트워크 실패, 제출 데이터 부족, Gemini 실패를 구분하지 않는다
- 실패 원인을 숨기고 POST를 다시 호출해 AI 비용/지연이 중복될 수 있다

권장:

- `recommendationService.js`를 별도 생성
- `error.code`를 보존하도록 `apiClient` 개선
- `NO_SUBMISSION_DATA`는 "먼저 문제를 풀어야 함" 안내로 처리
- 명시적 "다시 생성" 버튼에서만 `POST /generate` 호출

### 7. AI 문제생성은 생성 후 활용 흐름이 없다

`ProblemGenerate.jsx`는 `POST /api/problems/generate`로 문제를 생성하고 `generatedCount`, `problemIds`를 보여준다.

부족한 점:

- 생성된 문제를 바로 학습 세션에서 풀 수 없음
- 생성된 문제 상세 조회 API가 없음
- 생성 실패 원인별 안내가 부족함
- 과목 목록이 `/api/subjects`가 아니라 하드코딩 배열

권장:

- 문제생성 화면도 `/api/subjects`를 사용
- 생성 후 "해당 과목 학습 시작"으로 `POST /api/learning-sessions` 연결
- 필요하면 BE에 문제 상세/검수 API 추가

### 8. 선택 페이지 라우팅에 레거시 흐름이 남아 있음

`pages/SelectCourse/LandingPage.jsx`의 `handleStart`는 선택 payload만 들고 먼저 `/problem`으로 이동한다.

하지만 현재 실제 학습 흐름은 `SelectPage` 내부에서:

1. `startSession()`
2. `getCurrentProblem()`
3. `/problem`으로 이동

순서다.

영향:

- 불필요한 선행 navigation이 발생할 수 있음
- `/problem`이 세션 없이 렌더되면 다시 `/select-course`로 redirect될 수 있음

권장:

- `LandingPage.onStart`의 선행 `navigate("/problem", { state: payload })` 제거
- `SelectPage`가 세션 생성과 이동을 단일 책임으로 갖게 정리

### 9. 보호 라우트 범위가 애매함

`/problem`, `/results`, `/continue-study`, `/mypage`는 보호 라우트다.

하지만 `/select-course`, `/select-recommend`는 보호 라우트가 아니다. 과목 선택 자체는 가능하지만 세션 시작 시 인증 API에서 막힌다.

권장:

- UX 기준을 정해야 함
- 선택 화면부터 로그인 필요라면 `/select-course`, `/select-recommend`도 `ProtectedRoute` 적용
- 비로그인 체험을 허용하려면 guest mode 또는 명확한 로그인 유도 UI 필요

### 10. API error code가 FE에 보존되지 않음

BE 에러 응답은 `ApiResponse` 구조에 `code`, `message`가 있다.

현재 `apiClient.rawRequest()`는 HTTP 실패 시 `message`만 Error에 넣고 `code`는 버린다.

영향:

- `NO_SUBMISSION_DATA`, `VALIDATION_ERROR`, `SESSION_TIME_EXPIRED` 등을 FE에서 분기하기 어려움
- 추천/세션/문제생성 에러 UX가 모두 일반 실패 메시지로 뭉개짐

권장:

- Error 객체에 `error.code = payload?.code` 추가
- 주요 화면에서 code 기반 메시지 분기

## 연동 완료로 볼 수 있는 부분

아래는 현재 구조 기준으로 실사용 흐름이 연결되어 있다.

### 인증

- 회원가입: `SignIn.jsx` -> `localAuth.signup()` -> `POST /api/auth/signup`
- 로그인: `Login.jsx` -> `localAuth.login()` -> `POST /api/auth/login`
- 토큰 저장: `apiClient.setTokens()`
- 인증 확인: `ProtectedRoute` -> `localAuth.getUser()` -> `GET /api/users/me`
- 자동 refresh: `apiClient.request()` -> `POST /api/auth/refresh`
- 로그아웃: `Home.jsx` -> `localAuth.logout()` -> `POST /api/auth/logout`

### 사용자/설정

- 프로필 조회/수정: `Settings.jsx` -> `GET/PATCH /api/users/me`
- 설정 조회/수정: `Settings.jsx`, `ThemeContext.jsx` -> `GET/PATCH /api/users/me/settings`
- 테마 서버 동기화: 로그인 토큰이 있으면 settings를 읽어 dark/light 반영

### 학습 세션 기본 흐름

- 과목 조회: `SelectPage` -> `GET /api/subjects`
- 세션 시작: `SelectPage` -> `POST /api/learning-sessions`
- 현재 문제 로드: `SelectPage`, `ProblemPageApi` -> `GET /current-problem`
- 답안 제출: `ProblemPageApi` -> `POST /submissions`
- 다음 문제: `ProblemPageApi` -> `POST /next`
- 종료/결과: `ProblemPageApi` -> `POST /finish`, `GET /result`

### 오답노트

- 목록: `ReviewNote.jsx` -> `GET /api/wrong-notes`
- 상세: `ReviewNote.jsx` -> `GET /api/wrong-notes/{problemId}`

### 직무 추천

- 조회: `JobRecommendation.jsx` -> `GET /api/recommendations`
- 생성: `JobRecommendation.jsx` -> `POST /api/recommendations/generate`
- 화면 표시: 추천 직무, 추천 이유, 로드맵 step 일부 표시

### AI 문제생성

- 생성: `ProblemGenerate.jsx` -> `POST /api/problems/generate`
- 결과 표시: 생성 개수와 문제 ID 표시

## 우선순위 제안

### P0

1. `GET /api/learning-sessions/resume`를 BE에 추가하거나 FE 호출 제거
2. `NextProblemResponse` 메타데이터 누락 해결
3. FE 과목 매핑을 9개 과목 기준으로 통합
4. `studyHistory.normalizeSubject()`의 `db` fallback 제거
5. `LandingPage.onStart`의 레거시 navigation 제거

### P1

1. `CurrentProblemResponse`에 제출 복원 필드 추가
2. 추천 API 에러 code 기반 처리
3. 문제생성 화면의 과목 목록을 `/api/subjects` 기반으로 전환
4. 결과/통계 화면에서 BE `accuracy`, `submittedCount`, `isCorrect` 활용

### P2

1. 서버 통계 API 추가 후 Home/MyPage localStorage 의존 제거
2. 오답노트 삭제/해결 처리 API 검토
3. 설정의 알림/자동저장 기능 실제 동작 정의
4. 학습 데이터 내보내기 기능 구현

## 최종 판단

BE 공개 API 관점에서 "있는데 FE가 전혀 안 부르는 API"는 없다. 하지만 완성도 관점에서는 부분 연동이 많다.

가장 큰 리스크는 세 가지다.

1. FE가 호출하는 `resume` API가 BE에 없음
2. BE는 9개 과목을 제공하지만 FE 통계/결과/오답 필터가 3개 과목 중심임
3. 학습 결과 이후의 통계/업적/최근활동이 서버가 아니라 localStorage 기준임

이 세 가지를 먼저 정리해야 FE-BE 데이터가 사용자/기기/화면 간에 일관되게 보인다.

## 2026-05-26 구현 반영 내역

이번 FE 구현에서 처리한 항목:

- API 기본 URL을 `https://be-fyho.onrender.com`로 변경
- `apiClient`가 BE `ApiResponse.code/data/payload`를 Error 객체에 보존하도록 수정
- 9개 과목, 난이도, 학습 모드 매핑을 `src/utils/mappings.js`로 통합
- 과목 선택 화면을 `/api/subjects` 기반 9개 과목 그룹 표시로 변경
- 레거시 `LandingPage` 선행 navigation 제거
- `NextProblemResponse`에 없는 과목/난이도/모드 메타데이터를 FE에서 세션 기준으로 보존
- 시험 모드 제출 직후 정답 노출 방지, 결과 화면에서 `accuracy/submittedCount/isCorrect/problemOrder/problemId` 활용
- 오답노트 필터를 9개 과목과 BE 난이도 enum 기준으로 변경
- 문제 생성 화면을 `/api/subjects` 기반으로 변경하고 생성 후 바로 학습 시작 버튼 추가
- 직무 추천 화면에서 조회와 생성 버튼을 분리하고 `NO_SUBMISSION_DATA` 에러를 분기 처리

남은 구조적 이슈:

- BE에는 아직 `/api/learning-sessions/resume` 엔드포인트가 없어서 이어하기는 서버 API 실패 시 localStorage fallback을 사용한다.
- Home/MyPage 요약 통계는 아직 서버 통계 API가 없어서 세션 결과를 localStorage에 적재해 표시한다.
- 오답노트 삭제/해결 처리 API는 BE에 없어서 FE에서도 구현하지 않았다.
