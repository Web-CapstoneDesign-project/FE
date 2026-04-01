# FE 로컬스토리지 사용 및 BE 연동 검토 결과

- 검토 일시: 2026-04-01
- 검토 범위: `FE/src`, `BE/src/main/java`
- 요청사항: FE에서 localStorage/sessionStorage 사용 지점을 확인하고, BE와 연결되지 않은 부분을 식별 (수정은 제외)

## 1) 요약

FE는 인증/학습 세션/프로필 설정 일부는 BE API와 연결되어 있습니다. 다만 학습 이력, 오답 목록, 이어하기 스냅샷은 로컬 저장소 의존이 남아 있어 서버 데이터와 불일치할 수 있습니다. 특히 FE에서 호출하는 이어하기 API(`/api/learning-sessions/resume`)는 현재 BE에서 확인되지 않았습니다.

## 2) BE 미연동 또는 부분 연동 항목

### 2.1 이어하기 API 경로 불일치 (실질 미연동)
- FE 호출:
  - `FE/src/services/learningSession.js`
    - `getResumeSession()` -> `GET /api/learning-sessions/resume`
  - `FE/src/components/ContinueStudy/ContinueStudy.jsx`
    - `getResumeSession()` 호출 후 실패 시 로컬 fallback
- BE 확인:
  - `BE/src/main/java/com/cstime/session/controller/LearningSessionController.java`
  - `resume` 엔드포인트 없음
- 영향:
  - 이어하기가 API 실패 시 로컬 데이터 기반으로 동작

### 2.2 학습 이력(studyHistory) 로컬 전용 저장/조회
- 로컬 저장 로직:
  - `FE/src/services/studyHistory.js`
    - `readStudyHistory()`, `writeStudyHistory()`, `appendStudyHistory()`
- 사용 화면:
  - `FE/src/components/Home/Home.jsx` (오늘 푼 문제/정답률/연속학습, 최근활동)
  - `FE/src/components/MyPage/SummaryContent.jsx`
  - `FE/src/components/MyPage/StudyAnal/LearningTrendChart.jsx`
  - `FE/src/components/MyPage/StudyAnal/SubjectProgressChart.jsx`
  - `FE/src/components/MyPage/Achievement.jsx`
- 영향:
  - 통계/분석 데이터가 서버 기준과 분리될 수 있음

### 2.3 오답 목록(wrongProblems) 로컬 저장 유지
- 로컬 오답 저장소:
  - `FE/src/services/wrongProblems.js`
- 쓰기/삭제:
  - `FE/src/components/Problem/ProblemPageApi.jsx`
    - 정답 시 `removeWrongProblem`, 오답 시 `addWrongProblem`
- BE 상황:
  - `BE/src/main/java/com/cstime/wrongnote/controller/WrongNoteController.java`
  - 서버 오답노트 조회 API는 존재
- 영향:
  - 로컬 오답과 서버 오답이 혼재될 수 있음

### 2.4 오답노트 화면의 혼합 소스 사용
- 컴포넌트:
  - `FE/src/components/MyPage/ReviewNote/ReviewNote.jsx`
- 동작:
  - 1순위: `wrongNotesApi`로 서버 조회
  - 실패/미구현 시: `wrongProblemsService.getAll()` 로컬 fallback
- 영향:
  - 로그인 상태/네트워크 상태에 따라 목록 일관성 저하 가능

### 2.5 인증/사용자 조회의 로컬 캐시 fallback
- 인증 서비스:
  - `FE/src/services/localAuth.js`
- 동작:
  - 기본은 BE 호출 (`/api/auth/*`, `/api/users/me`)
  - 사용자 정보는 localStorage에도 저장/복원
- 보호 라우트:
  - `FE/src/components/auth/ProtectedRoute.jsx`
- 영향:
  - API 실패 시 캐시 사용자로 인증 상태가 유지되는 인상 가능

## 3) BE와 정상 연결된 항목

- 인증:
  - `POST /api/auth/signup`
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `POST /api/auth/refresh`
- 학습 세션 핵심:
  - `POST /api/learning-sessions`
  - `GET /api/learning-sessions/{sessionId}/current-problem`
  - `POST /api/learning-sessions/{sessionId}/submissions`
  - `POST /api/learning-sessions/{sessionId}/next`
  - `POST /api/learning-sessions/{sessionId}/finish`
  - `GET /api/learning-sessions/{sessionId}/result`
- 사용자:
  - `GET /api/users/me`
  - `PATCH /api/users/me`
  - `GET /api/users/me/settings`
  - `PATCH /api/users/me/settings`
- 오답노트:
  - `GET /api/wrong-notes`
  - `GET /api/wrong-notes/{problemId}`

## 4) 비고

- 본 문서는 코드 수정 없이 현 상태를 기준으로 작성되었습니다.
- 향후 개선 시에는 "단일 데이터 소스(서버 우선)" 원칙으로 화면별 fallback 정책을 정리하는 것이 필요합니다.

## 5) 최신 BE 기준 즉시 API 연동 가능한 부분

아래 항목은 현재 BE 엔드포인트가 존재하므로 FE에서 로컬 의존을 줄이며 연동 전환이 가능한 영역입니다.

### 5.1 오답노트(우선순위: 높음)
- BE 엔드포인트:
  - `GET /api/wrong-notes`
  - `GET /api/wrong-notes/{problemId}`
- 관련 FE 파일:
  - `FE/src/services/wrongNotesApi.js`
  - `FE/src/components/MyPage/ReviewNote/ReviewNote.jsx`
  - `FE/src/services/wrongProblems.js` (로컬 fallback)
  - `FE/src/components/Problem/ProblemPageApi.jsx` (로컬 오답 저장)
- 연동 가능 내용:
  - 오답 목록/상세를 서버 응답 기준으로 단일화
  - 현재 혼합 구조(API 우선 + 로컬 fallback)에서 서버 우선 구조로 전환
- 기대 효과:
  - 기기/브라우저 변경 시에도 동일한 오답노트 제공
  - 로컬/서버 데이터 불일치 감소

### 5.2 사용자 프로필 및 설정(우선순위: 높음)
- BE 엔드포인트:
  - `GET /api/users/me`
  - `PATCH /api/users/me`
  - `GET /api/users/me/settings`
  - `PATCH /api/users/me/settings`
- 관련 FE 파일:
  - `FE/src/services/userProfile.js`
  - `FE/src/components/MyPage/Settings.jsx`
  - `FE/src/services/localAuth.js`
  - `FE/src/components/Home/Home.jsx` (닉네임 표시)
- 연동 가능 내용:
  - 프로필/설정 로드 및 저장을 서버 값 기준으로 통일
  - 로컬 캐시(`studyapp_current_user`, `currentUser`) 의존도 축소
- 기대 효과:
  - 사용자명/설정 값의 화면 간 일관성 향상
  - 세션 재로그인/다중 기기 환경에서 동기화 개선

### 5.3 인증 플로우 고도화(우선순위: 중간)
- BE 엔드포인트:
  - `POST /api/auth/signup`
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `POST /api/auth/refresh`
- 관련 FE 파일:
  - `FE/src/services/localAuth.js`
  - `FE/src/services/apiClient.js`
  - `FE/src/components/Login/Login.jsx`
  - `FE/src/components/SignIn/SignIn.jsx`
  - `FE/src/components/auth/ProtectedRoute.jsx`
- 연동 가능 내용:
  - 이미 BE 연동은 되어 있으므로, 인증 상태 판정 시 서버 응답 우선으로 정리 가능
  - 인증 실패 시 로컬 사용자 캐시 복원 범위를 축소하는 방향 검토 가능
- 기대 효과:
  - 인증 만료/토큰 불일치 시 오작동 가능성 축소

### 5.4 학습 세션 진행 플로우 안정화(우선순위: 중간)
- BE 엔드포인트:
  - `POST /api/learning-sessions`
  - `GET /api/learning-sessions/{sessionId}/current-problem`
  - `POST /api/learning-sessions/{sessionId}/submissions`
  - `POST /api/learning-sessions/{sessionId}/next`
  - `POST /api/learning-sessions/{sessionId}/finish`
  - `GET /api/learning-sessions/{sessionId}/result`
- 관련 FE 파일:
  - `FE/src/services/learningSession.js`
  - `FE/src/components/SelectCourse/selectPage.jsx`
  - `FE/src/components/Problem/ProblemPageApi.jsx`
- 연동 가능 내용:
  - 이미 API 기반 동작 중인 세션 흐름(start -> solve -> finish -> result)을 서버 단일 소스로 유지
  - 결과 화면 진입 전 로컬 임시 데이터 기록을 최소화하는 방향 검토 가능
- 기대 효과:
  - 세션 상태 신뢰도 향상
  - 클라이언트 저장소 손상/초기화 영향 축소

### 5.5 학습 통계/최근활동(우선순위: 준비 필요)
- 현재 상태:
  - `FE/src/services/studyHistory.js`를 통한 로컬 집계
  - 사용처: Home, MyPage Summary/차트/Achievement
- BE 상태:
  - 세션 단건 결과 조회(`GET /api/learning-sessions/{sessionId}/result`)는 존재
  - 기간별 통계/최근활동 전용 조회 API는 현재 확인되지 않음
- 연동 판단:
  - 즉시 완전 전환은 어려움
  - 다만 세션 종료 시점의 결과를 서버 응답 기준으로 축적/표시하는 방식으로 부분 개선은 가능

### 5.6 이어하기(Resume) 기능 (우선순위: 별도 협의)
- FE 호출:
  - `GET /api/learning-sessions/resume`
- BE 상태:
  - 해당 엔드포인트 미확인
- 연동 판단:
  - 현 시점 즉시 연동 불가
  - API 스펙 확정 또는 BE 엔드포인트 추가 후 연동 가능

## 6) 권장 적용 순서 (문서 기준)

1. 오답노트 서버 단일화 (`wrongNotesApi` 중심)
2. 사용자 프로필/설정 서버 기준 통일
3. 인증 상태 판정 로직 정리(캐시 의존도 축소)
4. 학습 세션 중간 로컬 스냅샷 최소화
5. 이어하기 API 스펙 협의 후 기능 완전 연동

## 7) FE 작업 티켓 분해 (BE Read-Only 전제)

- 작업 원칙:
  - `BE/`는 읽기 전용으로 취급하고 수정하지 않음
  - 코드 수정/커밋 대상은 `FE/` 하위 파일만 허용

### T1. 오답노트 데이터 소스 서버 단일화
- 목표:
  - 오답노트 화면에서 로컬 fallback 의존도를 줄이고 서버 응답 기준으로 동작 통일
- 대상 파일(FE):
  - `FE/src/components/MyPage/ReviewNote/ReviewNote.jsx`
  - `FE/src/services/wrongNotesApi.js`
  - `FE/src/services/wrongProblems.js` (정리 또는 사용 범위 축소)
- 작업 내용:
  - API 성공 시 로컬 데이터 merge 없이 서버 데이터만 사용
  - API 실패 시 UX 메시지 정책 정의(무조건 fallback/부분 fallback/에러 표시 중 선택)
  - 난이도/과목 매핑 규칙을 서버 응답 스키마 중심으로 통일
- 완료 기준(DoD):
  - 오답노트 목록/상세가 서버 응답만으로 표시 가능
  - 새로고침 후에도 동일 사용자 기준 일관된 목록 유지

### T2. 문제 풀이 중 로컬 오답 저장 축소
- 목표:
  - `ProblemPageApi`의 로컬 오답 저장 로직을 최소화하여 서버 중심 흐름 유지
- 대상 파일(FE):
  - `FE/src/components/Problem/ProblemPageApi.jsx`
  - `FE/src/services/wrongProblems.js`
- 작업 내용:
  - `addWrongProblem`/`removeWrongProblem` 호출 정책 재정의
  - 서버 오답노트 조회와 중복 상태를 만들지 않도록 로컬 저장 사용 범위 축소
- 완료 기준(DoD):
  - 문제 풀이 후 오답노트 화면 기준 데이터 출처가 명확함
  - 로컬 저장소에만 존재하는 오답 데이터 비율 감소

### T3. 사용자 프로필/설정 서버 기준 통일
- 목표:
  - 사용자 이름/설정 표시를 서버 기준으로 통일하고 로컬 캐시는 보조로 제한
- 대상 파일(FE):
  - `FE/src/components/MyPage/Settings.jsx`
  - `FE/src/components/Home/Home.jsx`
  - `FE/src/services/userProfile.js`
  - `FE/src/services/localAuth.js`
- 작업 내용:
  - 프로필/설정 읽기 기준을 `/api/users/me`, `/api/users/me/settings`로 통일
  - `currentUser` 직접 읽기 코드 축소
  - 닉네임 갱신 이벤트와 서버 데이터 반영 순서 정리
- 완료 기준(DoD):
  - Home/MyPage 간 사용자명 불일치 재현되지 않음
  - 설정 토글 후 재진입 시 서버 저장값과 동일하게 표시

### T4. 인증 상태 판정 로직 정리
- 목표:
  - 인증 성공/만료/로그아웃 상태를 토큰+서버 응답 기준으로 명확화
- 대상 파일(FE):
  - `FE/src/services/apiClient.js`
  - `FE/src/services/localAuth.js`
  - `FE/src/components/auth/ProtectedRoute.jsx`
  - `FE/src/components/Login/Login.jsx`
- 작업 내용:
  - 인증 에러(401/403) 발생 시 처리 경로 단일화
  - `getUser()`의 로컬 복원 fallback 범위 재정의
  - 로그아웃 이후 잔존 캐시 키 정리 정책 확정
- 완료 기준(DoD):
  - 토큰 만료 상태에서 보호 라우트가 일관되게 로그인 페이지로 이동
  - 재로그인 후 사용자 상태가 정상 복구

### T5. 학습 이력/통계 표시 정합성 개선 (FE 내부 단계)
- 목표:
  - 서버 전용 통계 API가 없는 상태에서 FE 통계 표시 일관성 개선
- 대상 파일(FE):
  - `FE/src/services/studyHistory.js`
  - `FE/src/components/Home/Home.jsx`
  - `FE/src/components/MyPage/SummaryContent.jsx`
  - `FE/src/components/MyPage/StudyAnal/LearningTrendChart.jsx`
  - `FE/src/components/MyPage/StudyAnal/SubjectProgressChart.jsx`
  - `FE/src/components/MyPage/Achievement.jsx`
- 작업 내용:
  - `createHistoryEntryFromSessionResult()` 기반 저장 필드 표준화
  - 통계 계산에서 필드 누락/형 변환 예외 케이스 정리
  - 화면별 통계 계산 로직 중복 축소
- 완료 기준(DoD):
  - Home/MyPage 통계 수치가 동일 세션 기준으로 일관됨
  - 비정상 레코드가 있어도 화면 에러 없이 렌더링

### T6. 이어하기(Resume) 임시 운영 정책 명문화
- 목표:
  - `/api/learning-sessions/resume` 부재 상태에서 FE 동작 정책을 명확히 문서화
- 대상 파일(FE):
  - `FE/src/components/ContinueStudy/ContinueStudy.jsx`
  - `FE/src/services/learningSession.js`
  - `FE/FE_BE_연동_검토_결과.md` (운영 정책 반영)
- 작업 내용:
  - API 실패 시 fallback 동작(로컬 사용) 조건 명확화
  - 삭제/완료 처리 UX 정책(서버 기반 항목 삭제 제한 등) 명시
- 완료 기준(DoD):
  - 이어하기 화면 동작이 기획/개발/테스트 관점에서 동일하게 해석됨

## 8) 티켓 실행 순서 제안 (2주 기준)

1. 1주차: `T1` -> `T2` -> `T3`
2. 2주차: `T4` -> `T5` -> `T6`

## 9) 검증 체크리스트 (FE 테스트 관점)

- 공통:
  - 로그인/로그아웃/토큰만료 시 라우팅 일관성 확인
  - 새로고침 후 사용자명/설정/오답노트 상태 일관성 확인
- 오답노트:
  - 오답 발생 후 목록 반영 여부
  - 상세 조회(문항/선택지/정답/해설) 표시 정확성
- 통계:
  - 동일 학습 결과에 대해 Home vs MyPage 수치 일치
  - 빈 데이터/부분 데이터에서 예외 없이 렌더링

## 10) T6 적용 결과 (2026-04-01)

- 적용 파일(FE):
  - `FE/src/services/learningSession.js`
  - `FE/src/components/ContinueStudy/ContinueStudy.jsx`
- 적용 정책:
  - `GET /api/learning-sessions/resume` 호출 실패 시 상태코드별 fallback 분기 적용
  - `404/405/501`은 `resume-api-unavailable`로 분류하여 로컬 이어하기 목록 사용
  - 기타 오류는 `resume-api-error`로 분류하여 로컬 이어하기 목록 사용
  - 서버 세션이 없는 경우에도 로컬 목록을 표시하되, 안내 문구로 현재 데이터 소스를 명시
- UX 정책:
  - 서버 기반 이어하기 항목은 삭제 불가(기존 정책 유지)
  - 로컬 fallback 시 사용자에게 "로컬 기록 표시 중" 메시지를 노출해 동작 원인을 명확화
