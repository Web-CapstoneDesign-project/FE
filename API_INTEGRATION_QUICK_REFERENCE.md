# FE-BE API 연동 상태 - 빠른 참조

| 항목 | 상태 | 파일 | 비고 |
|------|------|------|------|
| **로그인/회원가입** | ✅ 정상 | `localAuth.js` | JWT 토큰 관리 포함 |
| **과목 조회** | ✅ 정상 | `learningSession.js` | GET /api/subjects |
| **학습 세션 (핵심)** | ✅ 정상 | `learningSession.js` | 시작→문제→제출→완료 |
| **사용자 정보** | ✅ 정상 | `userProfile.js` | 이름만 수정 가능 |
| **사용자 설정** | ✅ 정상 | `userProfile.js` | 테마/알림 등 |
| **오답노트 목록** | ⚠️ API 500 | `wrongNotesApi.js` | Fallback: 로컬 저장소 |
| **오답노트 상세** | ⚠️ API 500 | `wrongNotesApi.js` | 목록 API 해결 필요 |
| **직무 추천** | ⚠️ API 500 | 미구현 | Gemini AI 호출 실패 |
| **이어하기** | ❌ 미구현 | `learningSession.js` | Fallback: continueStudy (로컬) |
| **학습 이력** | 📦 로컬 전용 | `studyHistory.js` | 통계/차트용 (서버 없음) |
| **로컬 오답** | 📦 로컬 전용 | `wrongProblems.js` | 로컬 저장소 전용 관리 |

---

## 🚨 핵심 문제 3가지

### 1️⃣ 이어하기 기능 미구현
- **API:** `GET /api/learning-sessions/resume` ❌ 미구현
- **영향:** 세션 중단 후 복구 불가 (로컬 스냅샷만 사용)
- **FE 준비:** ✅ 호출 준비됨 (`learningSession.getResumeSession()`)
- **BE 작업:** 엔드포인트 구현 필요

### 2️⃣ 오답노트 API 불안정
- **API:** `GET /api/wrong-notes` ⚠️ 500 에러
- **영향:** 오답 목록을 로컬 저장소에서만 조회 (기기 간 미동기)
- **FE 상황:** API 우선 + 로컬 Fallback (혼합 상태)
- **BE 작업:** 500 원인 파악 및 수정 필요

### 3️⃣ 직무 추천 API 불안정
- **API:** `GET /api/recommendations`, `POST /api/recommendations/generate` ⚠️ 500 에러
- **영향:** 직무 추천 기능 불가능
- **원인 추정:** Gemini AI 호출 실패 또는 데이터 부족
- **BE 작업:** 에러 로그 확인 및 Graceful 처리 필요

---

## 🔄 FE의 Fallback 전략 (현상)

```
오답노트 화면:
  1. GET /api/wrong-notes 시도
     ↓ 성공 → 서버 데이터 표시
     ↓ 실패 → localStorage 오답 표시

이어하기 화면:
  1. GET /api/learning-sessions/resume 시도
     ↓ 실패 → continueStudy (로컬 스냅샷) 사용

학습 통계:
  1. 로컬 studyHistory 데이터만 사용 (API 없음)
```

---

## 📋 BE 우선순위 체크리스트

### 🔴 긴급 (주 1주일)
- [ ] `GET /api/wrong-notes` 500 에러 해결
  - 오답 없을 때: `200 + {wrongCount: 0, problems: []}`
  - 사용자 인증 확인
  
- [ ] `GET /api/recommendations`, `POST /api/recommendations/generate` 500 에러 해결
  - Gemini API 호출 에러 로깅
  - 데이터 부족 시 friendly message

### 🟡 중요 (주 2-3주)
- [ ] `GET /api/learning-sessions/resume` 구현
  - 진행중 세션 없음: `200 + {sessionId: null}`
  - 진행중 세션 있음: `200 + 세션 정보`

### 🟢 선택 (월 1-2개월)
- [ ] 통계 API 추가 (예: `GET /api/statistics`)
- [ ] 프로필 확장 (이메일/비밀번호 변경)

---

## 📦 로컬 저장소 현황

| 키 | 용도 | 위험도 | 대체 API |
|----|------|--------|----------|
| `be_study_history` | 학습 이력 | 🔴 높음 | `GET /api/statistics` (미구현) |
| `wrongProblems` | 오답 목록 | 🔴 높음 | `GET /api/wrong-notes` (500 에러) |
| `continueStudy` | 이어하기 | 🔴 높음 | `GET /api/learning-sessions/resume` (미구현) |
| `studyapp_access_token` | 접근 토큰 | 🟡 중간 | 토큰 관리 시스템 정상 |
| `studyapp_current_user` | 사용자 캐시 | 🟡 중간 | `GET /api/users/me` (정상) |

---

## 🧪 즉시 테스트 가능한 API

```bash
# 1. 로그인 (토큰 획득)
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"1234"}'
# 응답: tokenData { accessToken, refreshToken }

# 2. 과목 조회
curl http://localhost:8080/api/subjects

# 3. 학습 세션 시작
curl -X POST http://localhost:8080/api/learning-sessions \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"subjectCode":"OS","difficulty":"MEDIUM","studyMode":"PRACTICE"}'

# 4. 사용자 정보
curl -H "Authorization: Bearer {token}" \
  http://localhost:8080/api/users/me

# 5. ⚠️ 문제가 있는 API들
# GET /api/wrong-notes → 500
# GET /api/learning-sessions/resume → 없음
# GET /api/recommendations → 500
```

---

## 🎯 FE 관점의 영향 분석

### 심각도: 🔴 높음 (사용자 체험 저하)
1. **이어하기 불가능**
   - 학습 중단 후 복구 실패
   - 로컬 스냅샷 손상 시 모든 정보 손실

2. **오답 기기 간 미동기**
   - PC에서 오답 표시 → 태블릿에서 안 보임
   - 로컬/서버 데이터 혼재 혼란

3. **추천 기능 미제공**
   - "당신에게 맞는 직무" 화면 빈 상태
   - UX 완성도 저하

### 영향도: 🟡 중간 (데이터 일관성)
4. **학습 통계 다중 기기 미지원**
   - 각 기기의 로컬 통계만 표시
   - 전체 학습 시간/정답률 파악 어려움

---

## 📞 개선 후 기대 효과

| 개선 항목 | Before | After |
|----------|--------|-------|
| **이어하기** | ❌ 로컬만 | ✅ 모든 기기 동기화 |
| **오답 확인** | ⚠️ 기기별로 다름 | ✅ 통일된 목록 |
| **추천** | ❌ 없음 | ✅ AI 기반 직무 제시 |
| **통계** | 📦 로컬만 | ✅ 서버 기준 |
| **다중 기기** | ❌ 미지원 | ✅ 완전 지원 |

---

## 💡 임시 해결책 (FE에서 가능)

### Workaround 1: 오답 양방향 동기화
```javascript
// 현재: API 실패 시 로컬만 사용
// 개선: API 실패 시에도 로컬 오답을 서버에 POST 시도 (배치)

// 예:
async function syncWrongProblems() {
  const localWrongs = wrongProblemsService.getAll();
  for (const wrong of localWrongs) {
    try {
      await recordWrongProblemOnServer(wrong); // 서버에 기록 시도
    } catch (e) {
      // 실패해도 로컬 유지
    }
  }
}
```

### Workaround 2: 이어하기 클라우드 백업
```javascript
// 현재: continueStudy만 로컬 저장
// 개선: 세션 중단 시 서버에도 스냅샷 저장 요청
// (BE에서 임시 저장 엔드포인트 추가 필요)

async function saveSessionSnapshot(sessionId, snapshot) {
  try {
    await request('/api/learning-sessions/' + sessionId + '/snapshot', {
      method: 'POST',
      body: JSON.stringify(snapshot),
    });
  } catch (e) {
    // 실패해도 로컬 유지
  }
}
```

---

## 🔗 관련 파일

### FE 서비스
- `FE/src/services/apiClient.js` - HTTP 클라이언트
- `FE/src/services/learningSession.js` - 학습 세션 API
- `FE/src/services/wrongNotesApi.js` - 오답노트 API
- `FE/src/services/wrongProblems.js` - 로컬 오답
- `FE/src/services/studyHistory.js` - 로컬 학습 이력
- `FE/src/services/userProfile.js` - 사용자 정보

### BE 컨트롤러
- `BE/src/main/java/com/cstime/auth/controller/AuthController.java`
- `BE/src/main/java/com/cstime/session/controller/LearningSessionController.java`
- `BE/src/main/java/com/cstime/wrongnote/controller/WrongNoteController.java`
- `BE/src/main/java/com/cstime/recommendation/controller/RecommendationController.java`
- `BE/src/main/java/com/cstime/user/controller/UserController.java`

---

**마지막 검토:** 2026-05-17  
**상태:** FE-BE 80% 연동 (3개 API 불안정/미구현)
