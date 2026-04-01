# e음편지 고객 설문조사 웹

서비스 기획 단계에서 사용할 수 있는 **정적 설문조사 웹 샘플**입니다.

## 포함된 기능
- e음편지 서비스 기준의 임시 설문 문항
- 반응형 UI
- 필수 항목 진행도 표시
- 임시 저장(localStorage)
- Firebase 미연동 시 로컬 저장 테스트
- Firebase Firestore 연동 자리 포함
- 로컬 테스트 응답 JSON 내보내기

## 파일 구성
- `index.html` : 설문 화면
- `style.css` : 스타일
- `app.js` : 설문 로직, 유효성 검사, 저장 처리
- `firebase-config.js` : 실제 Firebase 설정값 입력 파일
- `firebase-config.sample.js` : 설정 예시
- `firestore.rules` : 최소 보안 규칙 예시
- `.nojekyll` : GitHub Pages 정적 배포용

## 1) 로컬에서 먼저 테스트하기
별도 설치 없이 파일을 열어도 화면은 보입니다.
다만 브라우저 환경에 따라 ES Module 보안 정책 때문에 로컬 파일 실행보다 간단한 로컬 서버 실행을 권장합니다.

예시:
```bash
python -m http.server 5500
```
그 다음 브라우저에서 `http://localhost:5500` 접속

## 2) Firebase 연결하기
1. Firebase 프로젝트 생성
2. Firestore 데이터베이스 생성
3. 웹 앱 등록
4. Firebase 콘솔에서 웹 앱 설정값 복사
5. `firebase-config.js` 파일 수정

### `firebase-config.js` 예시
```js
window.__ENABLE_FIREBASE__ = true;
window.__FIREBASE_CONFIG__ = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

## 3) Firestore 컬렉션
현재 코드는 아래 컬렉션으로 저장합니다.
- `surveyResponses`

## 4) GitHub Pages 배포하기
1. GitHub 저장소 생성
2. 이 폴더 안 파일 전체 업로드
3. Repository `Settings` → `Pages`
4. Branch를 `main`, Folder를 `/(root)` 로 선택
5. 저장 후 배포된 주소 확인

## 5) 문항 수정 포인트
- 질문 문구 수정: `index.html`
- 필수 항목 진행도/직렬화 로직 수정: `app.js`
- 색상/레이아웃 수정: `style.css`

## 6) 실제 운영 전 체크
- 개인정보 수집 문구 추가
- 응답자 식별 정보 수집 여부 검토
- Firestore 보안 규칙 적용
- 테스트 응답과 실제 응답 컬렉션 분리 고려
- 관리자 조회 화면 필요 시 별도 페이지 추가
