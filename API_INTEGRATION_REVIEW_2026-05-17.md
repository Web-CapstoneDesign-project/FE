# FE-BE API 연동 상태 전체 검토 보고서
**작성일:** 2026-05-17  
**검토 범위:** `FE/src/services/`, `FE/src/components/`, `BE/src/main/java/com/cstime/*/controller/`  
**검토 원칙:** 현재 코드 상태 기준 (BE는 읽기 전용)

---

## 📊 Executive Summary

| 구분 | 상태 | 개수 | 비고 |
|------|------|------|------|
| **정상 연동** | ✅ | 14개 | 인증, 과목, 학습세션, 사용자, 오답노트 라우트 존재 |
| **라우트 존재 但 런타임 500** | ⚠️ | 4개 | 오답/추천 API (빈 데이터/외부 호출 실패) |
| **라우트 미구현** | ❌ | 1개 | `GET /api/learning-sessions/resume` |
| **로컬 저장소 의존** | 📦 | 3개 | studyHistory, wrongProblems, continueStudy |

**결론:** 기본 흐름은 연동되어 있으나, **추천/오답/이어하기** 3대 기능이 불안정하며, 로컬 저장소 중복 관리로 인한 **데이터 일관성 위험**이 높음.

---

## 🟢 1) 정상 연동 API (즉시 사용 가능)

### 1.1 인증 (Authentication)
```
✅ POST   /api/auth/signup         → AuthController.signup()
✅ POST   /api/auth/login          → AuthController.login()
✅ POST   /api/auth/logout         → AuthController.logout()
✅ POST   /api/auth/refresh        → AuthController.refresh()
```
**FE 구현:** `FE/src/services/localAuth.js`  
**특징:** JWT 기반, 토큰 자동 갱신 로직 포함  
**주의:** localStorage 캐시 의존도 있음 (`studyapp_current_user`, `studyapp_access_token`)

---

### 1.2 과목 조회 (Subject)
```
✅ GET    /api/subjects            → SubjectController.getSubjects()
```
**FE 구현:** `FE/src/services/learningSession.js` → `listSubjects()`  
**응답:** `[{code, name, ...}]`  
**특징:** 인증 불필요

---

### 1.3 학습 세션 (Learning Session) - 핵심 흐름
```
✅ POST   /api/learning-sessions                  → LearningSessionController.start()
✅ GET    /api/learning-sessions/{sessionId}/current-problem
✅ POST   /api/learning-sessions/{sessionId}/submissions
✅ POST   /api/learning-sessions/{sessionId}/next
✅ POST   /api/learning-sessions/{sessionId}/finish
✅ GET    /api/learning-sessions/{sessionId}/result
```
**FE 구현:** `FE/src/services/learningSession.js`, `FE/src/components/Problem/ProblemPageApi.jsx`  
**흐름:**
1. `startSession()` → 세션 생성 (과목+난이도+모드)
2. `getCurrentProblem()` → 첫 문제 로드
3. 반복: `submitAnswer()` → `getNextProblem()`
4. `finishSession()` → 세션 종료
5. `getSessionResult()` → 결과 화면

**특징:** 
- 문제 데이터는 서버에서 제공 (FE 로컬 JSON 제거됨)
- 결과는 `localStorage`에도 저장 (`studyHistory`)

---

### 1.4 사용자/설정 (User & Settings)
```
✅ GET    /api/users/me            → UserController.me()
✅ PATCH  /api/users/me            → UserController.update()
✅ GET    /api/users/me/settings   → UserController.settings()
✅ PATCH  /api/users/me/settings   → UserController.updateSettings()
```
**FE 구현:** `FE/src/services/userProfile.js`  
**특징:** 
- 프로필: 이름만 수정 가능 (이메일/비밀번호 변경 미구현)
- 설정: 테마/알림 등 사용자 선호도 저장

---

## 🟡 2) 라우트 존재 但 런타임 500 (부분 기능)

### 2.1 오답노트 목록 조회
```
⚠️ GET    /api/wrong-notes                    → WrongNoteController.getWrongNotes()
   쿼리: ?subjectCode={code}&difficulty={difficulty}
```
**FE 호출:** `FE/src/services/wrongNotesApi.js` → `getWrongNotes()`  
**현재 상태:** 라우트 존재 但 런타임 500 에러  
**FE Fallback:** `FE/src/services/wrongProblems.js` (로컬 저장소)  
**영향:**
- 오답노트 화면 (`ReviewNote.jsx`)은 API 우선 + 로컬 fallback 이중 구조
- 로컬과 서버 데이터 혼재 위험

**기대 응답 (FE 기준):**
```json
{
  "wrongCount": 5,
  "problems": [
    {
      "problemId": 123,
      "subjectCode": "OS",
      "difficulty": "MEDIUM",
      "question": "...",
      "selectedChoice": "A",
      "correctChoice": "B"
    }
  ]
}
```

---

### 2.2 오답노트 상세 조회
```
⚠️ GET    /api/wrong-notes/{problemId}       → WrongNoteController.getWrongNoteDetail()
```
**FE 호출:** `FE/src/services/wrongNotesApi.js` → `getWrongNoteDetail(problemId)`  
**현재 상태:** 라우트 존재 但 목록 API가 500으로 미검증  
**영향:** 오답 상세 화면 미연동

---

### 2.3 추천 조회 (직무 추천)
```
⚠️ GET    /api/recommendations                → RecommendationController.getRecommendation()
⚠️ POST   /api/recommendations/generate      → RecommendationController.generateRecommendation()
```
**FE 호출:** 직무 추천 화면 준비 중 (현재 호출 코드 확인 안 됨)  
**현재 상태:** 라우트 존재 但 런타임 500 에러  
**원인 추정:** Gemini AI 호출 실패 또는 학습 데이터 부족  
**영향:** 직무 추천 기능 불가

---

## 🔴 3) 미구현 API (FE에서 호출하나 BE 라우트 없음)

### 3.1 이어하기 조회 (진행중 세션 복구)
```
❌ GET    /api/learning-sessions/resume      ← 미구현
```
**FE 호출:** `FE/src/services/learningSession.js` → `getResumeSession()`  
**FE 사용:** `ContinueStudy.jsx`에서 "이어서 학습" 기능  
**현재 Fallback:** 로컬 저장소 `continueStudy` 스냅샷 사용  
**문제:**
- 로컬 스냅샷이 손상되거나 초기화되면 복구 불가
- 다중 기기 환경에서 동기화 불가
- 로그인 후 이전 세션을 신뢰할 수 없음

**기대 스펙:**
```
GET /api/learning-sessions/resume

응답 (진행중 세션 있을 때):
{
  "sessionId": 456,
  "subjectCode": "OS",
  "difficulty": "HARD",
  "studyMode": "PRACTICE",
  "totalProblemCount": 10,
  "solvedProblemCount": 3,
  "remainingSeconds": 1800,
  "currentProblemOrder": 4,
  "createdAt": "2026-05-17T10:00:00Z"
}

응답 (진행중 세션 없을 때):
{
  "sessionId": null,  // 또는 전체 필드 null
}

HTTP 상태:
- 200: 정상 (진행중 또는 없음)
- 404: Not Found (또는 200 + null)
- 401/403: 인증 오류
```

---

## 📦 4) FE 로컬 저장소 의존 (중복 관리 위험)

### 4.1 학습 이력 (Study History) - 🔴 높은 위험
```
파일: FE/src/services/studyHistory.js
저장소 키: 
  - be_study_history (BE 기반)
  - studyHistory (레거시)
  
구조:
[
  {
    subject: 'os',
    subjectLabel: '운영체제',
    total: 10,
    correctCount: 7,
    wrongCount: 3,
    date: '2026-05-17 14:30:00',
    timestamp: 1715950200000,
    source: 'be-session-result'
  }
]
```
**쓰기:** `FE/src/components/Problem/ProblemPageApi.jsx` (세션 결과 후)  
**읽기:** 
- `Home.jsx` (오늘 푼 문제, 정답률, 연속학습일)
- `MyPage/SummaryContent.jsx` (요약)
- `MyPage/StudyAnal/LearningTrendChart.jsx` (추세)
- `MyPage/StudyAnal/SubjectProgressChart.jsx` (과목별)
- `MyPage/Achievement.jsx` (성취)

**문제점:**
1. 세션 결과 API는 서버에서 받지만, 장기 집계는 로컬만 의존
2. 서버에 통계 전용 API가 없음
3. localStorage 초기화 시 모든 이력 손실
4. 다중 기기/브라우저에서 일관성 없음

**기대 개선:**
- BE에 통계 조회 API 추가 (예: `GET /api/statistics?period=month`)
- 또는 세션 결과 저장 시 BE 일괄 저장

---

### 4.2 오답노트 (Wrong Problems) - 🔴 높은 위험
```
파일: FE/src/services/wrongProblems.js
저장소 키: wrongProblems

구조:
[
  {
    subject: 'os',
    id: 101,
    difficulty: 'MEDIUM',
    ts: 1715950200000
  }
]
```
**쓰기:** `FE/src/components/Problem/ProblemPageApi.jsx`
```javascript
// 오답 시
addWrongProblem({
  subject: toApiSubjectCode(currentProblem.subject),
  id: currentProblem.id,
  difficulty: currentProblem.difficulty
});

// 정답 시
removeWrongProblem(currentProblem.subject, currentProblem.id);
```

**읽기:** 
- `MyPage/ReviewNote/ReviewNote.jsx` (목록 API 실패 시)
- `Home.jsx` (오답 문제 수)

**문제점:**
1. 정상 API (`GET /api/wrong-notes`)가 500으로 실패하면서 강제 Fallback 상태
2. 제출 시점에만 로컬에 기록되고, 서버와 동기화 불가
3. 같은 계정으로 다른 기기에서 접속 시 다른 오답 목록 표시
4. 로컬 오답 삭제 후 재제출하면 다시 추가됨 (서버와 무관)

**기대 개선:**
1. BE `GET /api/wrong-notes` 안정화 (500 해결)
2. FE가 서버 목록을 기준으로 동기화
3. 로컬은 임시 캐시로만 사용

---

### 4.3 이어하기 스냅샷 (Continue Study) - 🔴 높은 위험
```
파일: FE/src/components/ContinueStudy/ (로컬 저장)
저장소 키: continueStudy (또는 세션 스토리지)

구조: (localStorage에 수동 저장)
{
  sessionId: 456,
  subject: 'os',
  difficulty: 'HARD',
  totalProblemCount: 10,
  solvedCount: 3,
  currentProblemOrder: 4,
  startTime: 1715950200000
}
```
**쓰기:** 학습 중단/이탈 시  
**읽기:** `ContinueStudy.jsx` 진입 시  

**문제점:**
1. BE API 미구현으로 서버 기준 복구 불가
2. 스냅샷 형식이 고정되어 있어 API 추가 후 마이그레이션 어려움
3. 다중 브라우저/기기에서 동기화 불가
4. 로컬 저장소 손상 시 복구 방법 없음

**기대 개선:**
- BE `GET /api/learning-sessions/resume` 구현

---

### 4.4 인증 캐시 (Authentication Cache) - 🟡 중간 위험
```
파일: FE/src/services/localAuth.js
저장소 키:
  - studyapp_access_token (또는 내부)
  - studyapp_refresh_token (또는 내부)
  - studyapp_current_user (사용자 정보)

특징:
- apiClient.js에서 토큰 자동 갱신 로직 포함
- 401/403 발생 시 refresh 자동 시도
- 실패 시 로그인 화면으로 유도
```
**관리:** `apiClient.js`의 `ensureFreshToken()`, `refreshAccessToken()`  
**문제점:**
1. 토큰 만료 임계값(60초)이 고정되어 있음
2. localStorage 캐시 사용자와 실제 서버 사용자 불일치 가능
3. 세션 탈취 시 로컬 토큰만 삭제되고 서버 세션은 남을 수 있음

---

## 📐 5) FE-BE 데이터 매핑 상태

### 5.1 과목 코드 (Subject Code)
**FE 내부:** `os`, `ds`, `db` (소문자)  
**BE:** `OS`, `DS`, `DB` (대문자)  
**매핑:** `FE/src/utils/mappings.js`

```javascript
export function toApiSubjectCode(uiCode) {
  return uiCode.toUpperCase(); // os → OS
}

export function toUiSubjectCode(apiCode) {
  return apiCode.toLowerCase(); // OS → os
}
```

---

### 5.2 난이도 (Difficulty)
**FE 내부:** `easy`, `medium`, `hard`  
**BE:** `EASY`, `MEDIUM`, `HARD` (또는 다를 수 있음)  
**매핑:** `FE/src/utils/mappings.js`

```javascript
export function toApiDifficulty(uiDifficulty) {
  return uiDifficulty.toUpperCase();
}

export function toUiDifficulty(apiDifficulty) {
  return apiDifficulty.toLowerCase();
}
```

---

## 🔧 6) FE 서비스 파일 현황

| 파일 | 역할 | 상태 |
|------|------|------|
| `apiClient.js` | HTTP 클라이언트, 토큰 관리 | ✅ 안정 |
| `localAuth.js` | 인증 (로그인/로그아웃/회원가입) | ✅ 안정 |
| `userProfile.js` | 사용자 정보/설정 | ✅ 안정 |
| `learningSession.js` | 학습 세션 CRUD + resume | ⚠️ resume만 500 |
| `wrongNotesApi.js` | 오답노트 API 호출 | ⚠️ 500 에러 |
| `wrongProblems.js` | 오답 로컬 저장소 | 📦 로컬 전용 |
| `studyHistory.js` | 학습 이력 로컬 저장소 | 📦 로컬 전용 |

---

## 🎯 7) FE 컴포넌트 연동 상태

### 7.1 로그인/인증 흐름
```
Login.jsx / SignIn.jsx
    ↓
localAuth.signup() / login()
    ↓
apiClient.request('/api/auth/signup' or '/api/auth/login')
    ↓
✅ BE: AuthController 반응
    ↓
setTokens() + setCurrentUser()
    ↓
ProtectedRoute.jsx → 홈으로 이동
```
**상태:** ✅ 정상 연동

---

### 7.2 학습 세션 흐름
```
SelectCourse.jsx (과목/난이도 선택)
    ↓
learningSession.listSubjects() → GET /api/subjects
    ↓
learningSession.startSession() → POST /api/learning-sessions
    ↓
ProblemPageApi.jsx (문제 풀이)
    ↓
learningSession.submitAnswer() → POST /api/learning-sessions/{id}/submissions
    ↓
learningSession.getNextProblem() → POST /api/learning-sessions/{id}/next
    ↓
(반복)
    ↓
learningSession.finishSession() → POST /api/learning-sessions/{id}/finish
    ↓
ResultContent.jsx
    ↓
learningSession.getSessionResult() → GET /api/learning-sessions/{id}/result
    ↓
+ 로컬 저장: studyHistory.appendStudyHistory()
    ↓
✅ 정상 연동
```
**상태:** ✅ 정상 연동 (결과 로컬 저장만 병행)

---

### 7.3 이어하기 흐름
```
ContinueStudy.jsx (진입)
    ↓
learningSession.getResumeSession()
    ↓
GET /api/learning-sessions/resume
    ↓
❌ 라우트 미구현 (404 또는 500)
    ↓
continueStudy (로컬 스냅샷) 사용
    ↓
⚠️ 로컬 전용 (서버 기준 불가)
```
**상태:** ❌ 미구현

---

### 7.4 오답노트 흐름
```
ReviewNote.jsx (오답노트 화면)
    ↓
wrongNotesApi.getWrongNotes() (먼저 시도)
    ↓
GET /api/wrong-notes
    ↓
⚠️ 라우트 존재 但 500 에러
    ↓
wrongProblemsService.getAll() (로컬 fallback)
    ↓
📦 로컬 저장소 표시
```
**상태:** ⚠️ 혼합 (Fallback 의존)

---

### 7.5 직무 추천 흐름
```
추천 화면 (예상)
    ↓
recommendationApi.getRecommendation()
    ↓
GET /api/recommendations
    ↓
⚠️ 라우트 존재 但 500 에러
    ↓
❌ 화면에 표시 불가
```
**상태:** ⚠️ 불안정

---

## 📋 8) 체크리스트 (FE 관점)

### 8.1 현재 해결되어야 할 BE 이슈

- [ ] `GET /api/learning-sessions/resume` 구현
  - 진행중 없을 때: `200 + {sessionId: null}` 또는 비슷한 명확한 응답
  - 진행중 있을 때: `200 + {sessionId, subjectCode, ...}` 상세 정보

- [ ] `GET /api/wrong-notes` 500 해결
  - 사용자 인증 확인 로직
  - 오답 없을 때: `200 + {wrongCount: 0, problems: []}` 정상 응답
  - 쿼리 매개변수 처리 (subjectCode, difficulty)

- [ ] `GET /api/wrong-notes/{problemId}` 검증
  - 목록 API 안정화 후 테스트

- [ ] `GET /api/recommendations`, `POST /api/recommendations/generate` 500 해결
  - Gemini AI 호출 에러 핸들링
  - 사용자 학습 데이터 부족 시 fallback 메시지
  - 정상/비정상 응답 형식 통일

---

### 8.2 FE가 즉시 수행 가능한 개선

- [x] 오답노트 API 우선 + 로컬 fallback (이미 구현됨)
- [x] 토큰 자동 갱신 로직 (이미 구현됨)
- [ ] 로컬 저장소 캐시 정책 재검토
  - 서버 우선 원칙 정립
  - fallback 범위 명확화
- [ ] 에러 화면 개선
  - 500 에러 시 사용자 친화적 메시지
  - "나중에 다시 시도" 버튼 추가

---

## 🚨 9) 멀티 기기 동기화 시나리오

### 9.1 현재 상태 (로컬 저장소 의존)

**시나리오:** 직장 PC에서 학습 시작 → 집에서 태블릿에서 계속

1. 직장 PC에서:
   - 학습 세션 시작, 문제 3/10 풀이
   - 중단 (continueStudy 로컬 저장)
   
2. 집 태블릿에서:
   - 로그인
   - "이어서 학습" 진입
   - 로컬 continueStudy 없음 → 빈 화면 표시
   
3. 문제:
   - 모든 기기에서 동기화되지 않음
   - 사용자가 "중단했는데 어디서?" 혼란

**개선 후 (API 기반):**

1. 직장 PC에서:
   - 학습 세션 시작 (sessionId = 456)
   - 문제 3/10 풀이
   - 중단 (세션은 서버에서 계속 진행중)
   
2. 집 태블릿에서:
   - 로그인
   - GET /api/learning-sessions/resume → sessionId 456 반환
   - 자동으로 세션 456 복구, 문제 4번부터 계속
   
3. 개선:
   - 모든 기기에서 동일한 세션 정보 표시
   - 마지막 접속 기기 관계없이 일관성 있음

---

## 📌 10) 권장 개선 순서

### Phase 1 (긴급) - 주 1-2주
1. **오답노트 API 500 해결** (BE)
   - FE는 이미 준비됨 (`wrongNotesApi.js`)
   - API 안정화 후 로컬 fallback 제거 가능

2. **추천 API 500 해결** (BE)
   - Gemini AI 호출 로직 강화
   - 학습 데이터 부족 시 graceful 처리

### Phase 2 (주요) - 주 2-4주
3. **이어하기 API 구현** (BE)
   - FE는 호출 준비됨 (`learningSession.getResumeSession()`)
   - API 구현 후 대체로 테스트 가능

4. **로컬 저장소 정책 정리** (FE)
   - API 성공 → 서버 기준
   - API 실패 → 로컬 fallback (명확한 정책)
   - 캐시 만료 정책 추가

### Phase 3 (최적화) - 월 1-2개월
5. **통계 API 추가** (BE)
   - 날짜별/과목별 집계
   - FE 로컬 계산 단순화

6. **다중 기기 동기화 검증**
   - 프로필/설정 변경 시 실시간 반영
   - 다른 기기에서 로그아웃 옵션

---

## 📞 11) 구체적 테스트 시나리오

### 11.1 오답노트 API (BE 개선 후 검증)

**준비:**
- 로그인 (Bearer 토큰 확보)
- 학습 세션 시작 후 문제 2-3개 오답 제출

**Test Case 1: 오답 목록 조회**
```bash
curl -H "Authorization: Bearer {token}" \
  "http://localhost:8080/api/wrong-notes"

기대 응답:
HTTP 200
{
  "success": true,
  "data": {
    "wrongCount": 2,
    "problems": [
      {
        "problemId": 101,
        "subjectCode": "OS",
        "difficulty": "MEDIUM",
        ...
      }
    ]
  }
}
```

**Test Case 2: 오답 없을 때**
```bash
# 새로운 테스트 계정 또는 오답 전부 삭제

curl -H "Authorization: Bearer {token}" \
  "http://localhost:8080/api/wrong-notes"

기대 응답:
HTTP 200
{
  "success": true,
  "data": {
    "wrongCount": 0,
    "problems": []
  }
}
```

**Test Case 3: 필터링**
```bash
curl -H "Authorization: Bearer {token}" \
  "http://localhost:8080/api/wrong-notes?subjectCode=OS&difficulty=HARD"

기대 응답:
HTTP 200 (필터링된 결과)
```

---

### 11.2 이어하기 API (BE 구현 후 검증)

**Test Case 1: 진행중 세션 없음**
```bash
curl -H "Authorization: Bearer {token}" \
  "http://localhost:8080/api/learning-sessions/resume"

기대 응답:
HTTP 200
{
  "success": true,
  "data": null  // 또는 비어있는 구조
}
```

**Test Case 2: 진행중 세션 있음**
```bash
# 1. 세션 시작
POST /api/learning-sessions
→ sessionId = 789

# 2. 문제 풀이 시뮬레이션
POST /api/learning-sessions/789/submissions

# 3. Resume 호출
GET /api/learning-sessions/resume

기대 응답:
HTTP 200
{
  "success": true,
  "data": {
    "sessionId": 789,
    "subjectCode": "DB",
    "difficulty": "HARD",
    "studyMode": "PRACTICE",
    "totalProblemCount": 20,
    "solvedCount": 5,
    "currentProblemOrder": 6,
    "remainingSeconds": 3600,
    "createdAt": "2026-05-17T10:00:00Z"
  }
}
```

---

## 🎓 12) 결론

**현재 상태:**
- ✅ 기본 학습 흐름 (로그인 → 과목 선택 → 문제 풀이 → 결과)는 정상 작동
- ⚠️ 이어하기(미구현), 오답/추천(500 에러)이 Fallback 의존
- 📦 학습 이력/오답/이어하기 스냅샷이 로컬 저장소 중심 → 다중 기기 미지원

**우선 액션:**
1. **BE:** 오답/추천 API 500 에러 원인 파악 및 수정
2. **BE:** 이어하기 API (`GET /api/learning-sessions/resume`) 구현
3. **FE:** API 안정화 후 로컬 fallback 제거 및 서버 우선 정책 정립
4. **공통:** 다중 기기 환경에서 데이터 동기화 검증

**기대 효과:**
- 사용자가 어떤 기기에서든 동일한 학습 상태 복구 가능
- 로컬 저장소 손상/초기화 시 데이터 손실 방지
- 로그인한 사용자의 학습 데이터 신뢰도 향상

---

**문서 작성:** 2026-05-17  
**담당:** FE-BE 통합 검토팀
