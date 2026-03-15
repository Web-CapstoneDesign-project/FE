# CSTime FE

컴퓨터공학 학습 지원 서비스 프론트엔드 프로젝트입니다.

## 도메인
[CSTIME](https://study-app-sigma-lemon.vercel.app/)

## 📋 목차

- [프로젝트 소개](#프로젝트-소개)
- [주요 기능](#주요-기능)
- [실행 환경](#실행-환경)
- [설치 및 실행 방법](#설치-및-실행-방법)
- [백엔드 연동](#백엔드-연동)
- [프로젝트 구조](#프로젝트-구조)
- [기술 스택](#기술-스택)
- [최근 업데이트](#최근-업데이트)

## 프로젝트 소개

학습자를 위한 문제 풀이 및 학습 관리 플랫폼입니다. 과목 선택, 세션 기반 문제 풀이, 오답 노트, 학습 분석, 직무 추천 기능을 제공합니다.

## 주요 기능

- **인증 플로우**: 로그인/회원가입, 토큰 기반 인증, 401/403 시 refresh 1회 자동 재시도
- **문제 풀이**: 운영체제(OS), 자료구조(DS), 데이터베이스(DB) 과목별 학습 세션
- **이어서 학습**: 서버 resume API 우선 + 로컬 스냅샷 fallback
- **오답 노트**: 서버 wrong-notes API 우선 + 로컬 fallback
- **학습 분석**: 학습 진도, 과목별 정답률, 최근 활동 시각화
- **직업 추천**: 추천 조회 후 데이터가 없으면 생성 API 순차 시도
- **다크/라이트 테마**: 사용자 선호에 따른 테마 지원

## 실행 환경

### 필수 요구사항

- **Node.js**: v18.0.0 이상
- **npm**: v9.0.0 이상 (Node.js 설치 시 함께 설치됨)
- **운영체제**: Windows, macOS, Linux 모두 지원
- **브라우저**: 최신 버전의 Chrome, Firefox, Safari, Edge

### 권장 사양

- **Node.js**: v20.0.0 이상
- **메모리**: 최소 4GB RAM
- **디스크 공간**: 500MB 이상의 여유 공간

## 설치 및 실행 방법

### 1. 저장소 클론

```bash
git clone https://github.com/Web-CapstoneDesign-project/FE.git
cd FE
```

### 2. 의존성 설치

프로젝트에 필요한 모든 패키지를 설치합니다:

```bash
npm install
```

### 3. 개발 서버 실행

다음 명령어로 개발 서버를 실행합니다:

```bash
npm run dev
```

개발 서버가 실행되면 브라우저에서 다음 주소로 접속합니다:
```
http://localhost:5173
```

### 4. 프로덕션 빌드

프로덕션용 빌드를 생성하려면:

```bash
npm run build
```

빌드된 파일은 `dist` 폴더에 생성됩니다.

### 5. 프로덕션 미리보기

빌드된 프로덕션 파일을 로컬에서 미리 확인:

```bash
npm run preview
```

### 6. 코드 린팅

ESLint를 실행하여 코드 품질을 확인:

```bash
npm run lint
```

## 백엔드 연동

- 기본 API 경로: `/api/*`
- 개발 환경에서는 Vite 프록시를 통해 `http://localhost:8080` 백엔드로 전달됩니다.
- 프로덕션에서는 `VITE_API_BASE_URL` 환경변수로 백엔드 주소를 지정할 수 있습니다.

예시:

```bash
VITE_API_BASE_URL=http://localhost:8080
```

## 프로젝트 구조

```
FE/
├── public/                 # 정적 파일
│   └── data/               # 문제 데이터(JSON)
│       └── problems/
│           ├── ds.json
│           ├── os.json
│           └── web.json
├── src/
│   ├── assets/
│   │   └── cslogo.svg
│   ├── components/
│   ├── pages/
│   ├── contexts/
│   ├── services/
│   │   ├── apiClient.js
│   │   ├── localAuth.js
│   │   ├── learningSession.js
│   │   ├── studyHistory.js
│   │   ├── userProfile.js
│   │   ├── wrongNotesApi.js
│   │   └── wrongProblems.js
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
├── package.json
├── vite.config.js
├── tailwind.config.js
├── eslint.config.js
└── README.md
```

## 기술 스택

### Frontend

- **React** (v19.1.1) - UI 라이브러리
- **React Router DOM** (v7.8.2) - 라우팅

### Styling

- **Tailwind CSS** (v4.1.13) - 유틸리티 기반 CSS 프레임워크
- **PostCSS** (v8.5.6) - CSS 후처리

### Build Tools

- **Vite** (v7.1.2) - 빌드 도구 및 개발 서버
- **ESLint** (v9.33.0) - 코드 품질 관리

### Storage

- **LocalStorage** - 사용자 데이터 및 오답 노트 저장

## 트러블슈팅

### 포트가 이미 사용 중인 경우

5173 포트가 이미 사용 중이면 다른 포트가 자동으로 할당됩니다. 터미널에 표시되는 URL을 확인하세요.

### 의존성 설치 오류

```bash
# 캐시 삭제 후 재설치
rm -rf node_modules package-lock.json
npm install
```

Windows에서는:
```powershell
Remove-Item -Recurse -Force node_modules, package-lock.json
npm install
```

### 빌드 오류

Node.js 버전을 확인하세요:
```bash
node --version
```

v18.0.0 이상이어야 합니다.

## 라이선스

이 프로젝트는 공용 저장소입니다.

## 기여

이 프로젝트는 Learning-support-service 팀에서 관리합니다.

## 최근 업데이트

### 2026-03-15

- 인증 자동복구(401/403 → refresh 1회 재시도 → 실패 시 로그인 유도) 적용
- 문제 풀이 API 기반 흐름(`start/current/submit/next/finish/result`) 정리
- 이어하기/오답노트 API 우선 + 로컬 fallback 구조 정비
- 레거시/고아 파일 정리
- 홈 헤더 브랜드 로고(`src/assets/cslogo.svg`) 적용 및 아이콘 크기 동기화
- 통합/보완 문서 추가
	- `1차_통합_문서.md`
	- `BE_미구현_및_보완요청_정리.md`
