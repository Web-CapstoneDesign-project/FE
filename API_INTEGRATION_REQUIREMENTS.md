# FE-BE 연동 개선 작업 명세서

**문서 작성:** 2026-05-17  
**상태:** FE 준비 완료, BE 수정 필요  
**우선순위:** P1 (3개) + P2 (2개)

---

## 📌 P1 - 긴급 개선 사항 (1-2주)

### P1-1: 오답노트 API 안정화

#### 현재 상황
- **라우트:** `GET /api/wrong-notes` ✅ 존재
- **런타임:** ⚠️ 500 Internal Server Error 반복
- **FE 대응:** `wrongNotesApi.getWrongNotes()` 호출 준비 완료
- **Fallback:** 로컬 저장소 `wrongProblems` 사용

#### 요구사항

**1) HTTP 200으로 정상 응답 (데이터 있을 때)**
```http
GET /api/wrong-notes
Authorization: Bearer {token}
Content-Type: application/json

HTTP/1.1 200 OK
{
  "success": true,
  "message": "오답 목록 조회 성공",
  "data": {
    "wrongCount": 5,
    "problems": [
      {
        "problemId": 101,
        "subjectCode": "OS",
        "difficulty": "MEDIUM",
        "question": "다음 중 CPU 스케줄링의 ...",
        "selectedChoice": "A",
        "correctChoice": "B",
        "explanation": "정답은 B입니다. 왜냐하면...",
        "submittedAt": "2026-05-16T14:30:00Z"
      }
    ]
  }
}
```

**2) HTTP 200으로 정상 응답 (데이터 없을 때)**
```http
GET /api/wrong-notes
Authorization: Bearer {token}
Content-Type: application/json

HTTP/1.1 200 OK
{
  "success": true,
  "message": "오답 목록 조회 성공",
  "data": {
    "wrongCount": 0,
    "problems": []
  }
}
```

**3) 쿼리 매개변수 필터링 지원**
```http
GET /api/wrong-notes?subjectCode=OS&difficulty=HARD
Authorization: Bearer {token}

HTTP/1.1 200 OK
{
  "success": true,
  "data": {
    "wrongCount": 2,
    "problems": [
      { "problemId": 101, "subjectCode": "OS", "difficulty": "HARD", ... },
      { "problemId": 102, "subjectCode": "OS", "difficulty": "HARD", ... }
    ]
  }
}
```

**4) 에러 응답 (인증 실패)**
```http
HTTP/1.1 401 Unauthorized
{
  "success": false,
  "message": "인증 실패"
}
```

#### 체크사항
- [ ] 데이터 없을 때도 `200 + {wrongCount: 0, problems: []}` 반환 확인
- [ ] 사용자 인증 (Authorization 헤더) 검증
- [ ] subjectCode, difficulty 쿼리 파라미터 처리 확인
- [ ] 응답 필드명이 FE 기대값과 일치 (`problemId`, `subjectCode`, `difficulty`, `question`, `selectedChoice`, `correctChoice`)

---

### P1-2: 오답노트 상세 API 검증

#### 현재 상황
- **라우트:** `GET /api/wrong-notes/{problemId}` ✅ 존재
- **런타임:** 목록 API가 500이라 미검증
- **FE 준비:** `wrongNotesApi.getWrongNoteDetail(problemId)` 호출 준비
- **의존성:** P1-1 해결 후 테스트 가능

#### 요구사항

**1) 정상 응답 (데이터 있을 때)**
```http
GET /api/wrong-notes/101
Authorization: Bearer {token}

HTTP/1.1 200 OK
{
  "success": true,
  "message": "오답 상세 조회 성공",
  "data": {
    "problemId": 101,
    "question": "다음 중 CPU 스케줄링의 목표가 아닌 것은?",
    "choices": [
      { "number": 1, "text": "공정성" },
      { "number": 2, "text": "효율성" },
      { "number": 3, "text": "반응성" },
      { "number": 4, "text": "비실용성" }
    ],
    "selectedChoiceNumber": 1,
    "correctChoiceNumber": 4,
    "explanation": "정답은 4번 비실용성입니다. CPU 스케줄링의 목표는...",
    "subjectCode": "OS",
    "difficulty": "MEDIUM",
    "submittedAt": "2026-05-16T14:30:00Z"
  }
}
```

**2) 에러 응답 (문제 없을 때)**
```http
GET /api/wrong-notes/999
Authorization: Bearer {token}

HTTP/1.1 404 Not Found
{
  "success": false,
  "message": "오답 문제를 찾을 수 없습니다"
}
```

#### 체크사항
- [ ] FE가 기대하는 응답 필드 확인 (`choices[]`, `selectedChoiceNumber`, `correctChoiceNumber`, `explanation`)
- [ ] 해당 사용자의 오답만 조회 (다른 사용자의 오답 접근 불가)

---

### P1-3: 추천 API 안정화 (Gemini AI)

#### 현재 상황
- **라우트:** `GET /api/recommendations`, `POST /api/recommendations/generate` ✅ 존재
- **런타임:** ⚠️ 500 Internal Server Error
- **원인:** Gemini API 호출 실패 또는 사용자 학습 데이터 부족
- **FE 대응:** 추천 화면 UI는 준비되어 있으나 호출 코드 위치 미확인

#### 요구사항

**1) 추천 조회 - HTTP 200 (권장사항 있을 때)**
```http
GET /api/recommendations
Authorization: Bearer {token}

HTTP/1.1 200 OK
{
  "success": true,
  "message": "직무 추천 조회 성공",
  "data": {
    "userId": 1,
    "jobRecommendation": "백엔드 개발자",
    "reason": "데이터베이스(정답률 85%), 자료구조(정답률 90%) 실력이 우수합니다. 따라서...",
    "requiredCompetencies": [
      "Database Design",
      "API Development",
      "System Architecture"
    ],
    "recommendedResources": [
      "우아한 RDBMS 설계",
      "RESTful API 설계 원칙"
    ],
    "generatedAt": "2026-05-15T10:00:00Z"
  }
}
```

**2) 추천 조회 - HTTP 200 (데이터 부족할 때, Graceful)**
```http
GET /api/recommendations
Authorization: Bearer {token}

HTTP/1.1 200 OK
{
  "success": true,
  "message": "추천 데이터 부족",
  "data": {
    "jobRecommendation": null,
    "reason": "더 많은 문제를 풀어주세요. 최소 20문제 이상 필요합니다.",
    "requiredCompetencies": [],
    "recommendedResources": []
  }
}
```

**3) 추천 생성**
```http
POST /api/recommendations/generate
Authorization: Bearer {token}

HTTP/1.1 200 OK
{
  "success": true,
  "message": "직무 추천 생성 완료",
  "data": {
    "userId": 1,
    "jobRecommendation": "클라우드 아키텍트",
    "reason": "시스템 설계 능력이 탁월합니다...",
    "requiredCompetencies": [...],
    "recommendedResources": [...],
    "generatedAt": "2026-05-17T14:30:00Z"
  }
}
```

**4) 에러 처리 - Gemini API 호출 실패 시**
```http
POST /api/recommendations/generate
Authorization: Bearer {token}

HTTP/1.1 200 OK  // 상태 200 유지, 하지만 fallback 메시지
{
  "success": true,
  "message": "현재 추천 서비스가 일시적으로 이용할 수 없습니다. 잠시 후 다시 시도해주세요.",
  "data": {
    "jobRecommendation": null,
    "reason": "서비스 점검 중",
    "requiredCompetencies": [],
    "recommendedResources": [],
    "retryAfter": 3600  // 1시간 후 재시도
  }
}
```

#### 체크사항
- [ ] Gemini API 호출 로그 확인 (요청/응답/에러 메시지)
- [ ] 사용자 학습 데이터 (문제 정답률) 수집 로직 확인
- [ ] 최소 데이터 임계값 설정 (예: 20문제 이상)
- [ ] API 호출 실패 시 HTTP 500이 아닌 HTTP 200 + fallback 메시지
- [ ] 응답 필드명 확인 (`jobRecommendation`, `reason`, `requiredCompetencies`, `recommendedResources`)

---

## 📌 P2 - 주요 개선 사항 (2-3주)

### P2-1: 이어하기 API 구현

#### 현재 상황
- **라우트:** `GET /api/learning-sessions/resume` ❌ **미구현**
- **FE 호출:** `FE/src/services/learningSession.js` → `getResumeSession()`
- **FE 사용:** `ContinueStudy.jsx` 컴포넌트
- **Fallback:** 로컬 저장소 `continueStudy` 스냅샷 사용
- **문제:** 로컬 저장소 손상/초기화 시 복구 불가

#### 요구사항

**1) 엔드포인트 생성**
```http
GET /api/learning-sessions/resume
Authorization: Bearer {token}

HTTP/1.1 200 OK
```

**2) 진행중 세션이 있을 때**
```json
{
  "success": true,
  "message": "진행 중 세션 조회 성공",
  "data": {
    "sessionId": 456,
    "subjectCode": "DATABASE",
    "difficulty": "HARD",
    "studyMode": "PRACTICE",
    "totalProblemCount": 20,
    "solvedProblemCount": 5,
    "currentProblemOrder": 6,
    "remainingSeconds": 3600,
    "elapsedSeconds": 300,
    "createdAt": "2026-05-17T10:00:00Z",
    "lastAccessedAt": "2026-05-17T10:05:00Z"
  }
}
```

**3) 진행중 세션이 없을 때 (완료되었거나 없음)**
```json
{
  "success": true,
  "message": "진행 중 세션 없음",
  "data": null
}
```

또는 빈 객체:
```json
{
  "success": true,
  "message": "진행 중 세션 없음",
  "data": {
    "sessionId": null
  }
}
```
*(FE와 협의 필요)*

**4) 에러 응답 (인증 실패)**
```http
HTTP/1.1 401 Unauthorized
{
  "success": false,
  "message": "인증 실패"
}
```

#### 구현 고려사항
- **세션 상태 정의:**
  - `IN_PROGRESS`: 시작했으나 아직 완료되지 않음
  - `COMPLETED`: 완료된 세션 (응답에서 제외)
  - `ABANDONED`: 포기된 세션 (응답에서 제외)
  
- **반환할 필드:**
  - `sessionId`: 세션 고유ID
  - `subjectCode`: 과목 코드 (OS, DS, DB)
  - `difficulty`: 난이도 (EASY, MEDIUM, HARD)
  - `studyMode`: 학습 모드 (PRACTICE, REVIEW, ...)
  - `totalProblemCount`: 전체 문제 수
  - `solvedProblemCount`: 푼 문제 수
  - `currentProblemOrder`: 현재 문제 번호 (1-based)
  - `remainingSeconds`: 남은 시간 (초 단위)
  - `elapsedSeconds`: 경과 시간 (초 단위)
  - `createdAt`: 세션 생성 시각
  - `lastAccessedAt`: 마지막 접근 시각

#### 체크사항
- [ ] 인증된 사용자의 진행중 세션만 조회
- [ ] 진행중 세션이 없으면 명확한 응답 (null 또는 비어있는 구조)
- [ ] 응답 필드명 FE 기대값과 일치 확인

---

### P2-2: 학습 통계 API 추가 (선택사항)

#### 현재 상황
- **FE 현황:** `FE/src/services/studyHistory.js`에서 로컬 저장소만 사용
- **문제:** 다중 기기에서 통계 미동기, localStorage 손실 시 데이터 손실
- **기대:** 서버에서 조회 가능한 통계 API

#### 기대 스펙 (예시)

**1) 일일 통계**
```http
GET /api/statistics/daily
Authorization: Bearer {token}

HTTP/1.1 200 OK
{
  "success": true,
  "data": {
    "todayProblemsCount": 10,
    "todayCorrectCount": 7,
    "todayWrongCount": 3,
    "todayCorrectRate": 70.0,
    "continuousDays": 5
  }
}
```

**2) 기간별 통계**
```http
GET /api/statistics?startDate=2026-05-01&endDate=2026-05-17
Authorization: Bearer {token}

HTTP/1.1 200 OK
{
  "success": true,
  "data": [
    {
      "date": "2026-05-17",
      "totalProblems": 10,
      "correctCount": 7,
      "wrongCount": 3,
      "correctRate": 70.0,
      "studyTime": 1800
    }
  ]
}
```

**3) 과목별 통계**
```http
GET /api/statistics/by-subject
Authorization: Bearer {token}

HTTP/1.1 200 OK
{
  "success": true,
  "data": {
    "OS": {
      "totalProblems": 45,
      "correctCount": 38,
      "wrongCount": 7,
      "correctRate": 84.4
    },
    "DS": {
      "totalProblems": 32,
      "correctCount": 29,
      "wrongCount": 3,
      "correctRate": 90.6
    },
    "DB": {
      "totalProblems": 28,
      "correctCount": 21,
      "wrongCount": 7,
      "correctRate": 75.0
    }
  }
}
```

#### 체크사항
- [ ] FE에서 필요한 필드 확인 후 스펙 확정
- [ ] 기존 학습 데이터 기반 통계 산출 (또는 새로운 로직)

---

## 🔄 API 응답 통일 포맷

모든 API가 다음 형식으로 응답하기를 권장:

```json
{
  "success": true,           // 성공 여부
  "message": "설명 메시지",   // 선택사항: 사용자 친화적 메시지
  "data": { ... }            // 실제 응답 데이터
}
```

에러 시:
```json
{
  "success": false,
  "message": "에러 설명",
  "data": null
}
```

---

## 📊 FE 통합 준비 상태

| API | BE 상태 | FE 준비 | 예상 통합 시점 |
|-----|--------|--------|--------------|
| POST /api/auth/* | ✅ 정상 | ✅ 완료 | 즉시 |
| GET /api/subjects | ✅ 정상 | ✅ 완료 | 즉시 |
| POST/GET /api/learning-sessions/* | ✅ 정상 | ✅ 완료 | 즉시 |
| GET /api/users/me | ✅ 정상 | ✅ 완료 | 즉시 |
| GET /api/wrong-notes | ⚠️ 500 | ✅ 준비 | P1-1 후 |
| GET /api/wrong-notes/{id} | ⚠️ 미검증 | ✅ 준비 | P1-1 후 |
| GET /api/recommendations | ⚠️ 500 | ✅ 준비 | P1-3 후 |
| POST /api/recommendations/generate | ⚠️ 500 | ✅ 준비 | P1-3 후 |
| GET /api/learning-sessions/resume | ❌ 미구현 | ✅ 준비 | P2-1 후 |
| GET /api/statistics/* | ❌ 미구현 | 📦 로컬 | P2-2 후 (선택) |

---

## 🚀 예상 일정

| 주차 | 작업 | 담당 | 예상 완료 |
|------|------|------|---------|
| 1주 | P1-1, P1-2, P1-3 | BE | 2026-05-24 |
| 2주 | P1 검증 + P2-1 구현 | FE + BE | 2026-05-31 |
| 3주 | P2-1 검증 + P2-2 (선택) | FE + BE | 2026-06-07 |

---

## 📞 커뮤니케이션

- **담당자:** FE-BE 통합 팀
- **검토 일정:** 매주 월요일 10:00
- **이슈 추적:** GitHub Issues (태그: `api-integration`, `priority:p1`, `priority:p2`)

---

**문서 작성:** 2026-05-17  
**최종 검토:** 필요
