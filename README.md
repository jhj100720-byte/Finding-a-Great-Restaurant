# AI 스마트 음식 추천기

React + Vite + Tailwind CSS 기반 음식 추천 웹 애플리케이션입니다. 음식 도감, 검색·분류, 선호도 기반 룰렛, 알레르기 필터, 식단 정보, Gemini 음식 사진 분석 기능을 제공합니다.

## 주요 기능

- 한식·일식·중식·양식·동남아 음식 데이터베이스
- 음식 검색 및 카테고리 필터
- 좋아요·조회수 기반 음식 룰렛
- 알레르기 정보 확인 및 필터링
- 음식 사진 AI 분석 및 분석 결과 직접 수정
- 음식 총중량·1인분 기준 중량 입력
- 영양 정보 추정치 표시 및 알레르기 확인 안내
- 음식 데이터 JSON 가져오기·내보내기

## Vercel 배포 방법

1. ZIP 파일을 압축 해제합니다.
2. 프로젝트 폴더 안의 파일과 폴더 전체를 GitHub 저장소 루트에 업로드합니다. `package.json`, `index.html`, `src/`, `api/`가 저장소 최상위에 있어야 합니다.
3. Vercel에서 **Add New → Project**를 선택하고 해당 GitHub 저장소를 가져옵니다.
4. Framework Preset은 **Vite**로 설정합니다. Build Command는 `npm run build`, Output Directory는 `dist`입니다. 보통 Vercel이 자동으로 감지합니다.
5. Vercel 프로젝트의 **Settings → Environment Variables**에서 다음 환경변수를 추가합니다.

   - Name: `GEMINI_API_KEY`
   - Value: Google AI Studio에서 발급한 Gemini API 키
   - 적용 환경: Production 및 필요한 Preview/Development 환경

6. **Deploy**를 누릅니다. 환경변수를 나중에 추가하거나 변경했다면 새 배포를 실행해야 적용됩니다.

중요: `VITE_GEMINI_API_KEY`를 사용하지 마세요. Gemini API 키는 브라우저에 노출되지 않도록 `GEMINI_API_KEY`라는 서버 전용 환경변수로 저장합니다. 실제 키를 코드나 GitHub에 올리지 마세요.

## 로컬 실행

일반적인 Vite 개발 서버는 프론트엔드만 실행하며 `/api/analyze-food` 서버리스 함수는 실행하지 않습니다. API까지 함께 시험하려면 Vercel CLI를 사용하세요.

```bash
npm install
npm install -g vercel
vercel dev
```

프로젝트 루트의 `.env.local`에 아래 내용을 저장하고 Git에 커밋하지 마세요.

```env
GEMINI_API_KEY=여기에_발급받은_API_키
```

## AI 음식 사진 분석 안내

- JPG, PNG, WEBP 이미지를 지원하며 이미지 데이터는 3MB 이하로 제한합니다.
- 사용자가 입력한 총중량과 1인분 기준 중량을 바탕으로 영양 정보를 추정합니다.
- 분석 결과는 측정값이나 의학적 판단이 아닌 참고용 추정치입니다.
- 사진만으로 조리법, 소스 양, 보이지 않는 재료 및 실제 알레르기 유발 성분을 확정할 수 없습니다.
- 알레르기가 있다면 제품 포장지의 원재료명·알레르기 표시, 식당의 공식 원재료 정보 및 조리 담당자에게 반드시 별도로 확인하세요.
- AI 응답은 서버에서 JSON 파싱, 필수 항목 및 자료형 검증을 거친 뒤 화면에 전달됩니다.

## 프로젝트 구조

```text
.
├── api/
│   └── analyze-food.js   # Vercel 서버리스 Gemini API
├── src/
│   ├── data/
│   │   └── foodDatabase.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```
