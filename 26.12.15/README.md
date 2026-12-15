# 12월 15일 Gemini 수업 실습

- [AI 기능 후보](ai/my-ideas.md)
- [3줄 해설 지시문과 시험 결과](ai/my-feature.md)
- [Gemini 연습 페이지](ai-practice/)
- [리온에게 물어보기](mvp/) · 옛 전남도청 전시관 한 곳으로 시험하는 수업용 예시

3줄 해설을 시험한 뒤, 방문자가 궁금한 점을 직접 적는 방식으로 바꿨어요. 리온은 현재 장소의 소개와 관람 팁을 바탕으로 답해요.

## 로컬 실행

Node.js 22 이상이 필요해요. `ai-practice/.env.local`에 본인 키를 `GEMINI_API_KEY=...` 형식으로 적어요. 아래 명령은 이 폴더에서 실행해요.

```sh
(cd ai-practice && npm run dev)
(cd mvp && node --env-file=../ai-practice/.env.local dev.mjs)
```

연습 페이지는 [3137번 포트](http://127.0.0.1:3137), 리온 질문 예시는 [3139번 포트](http://127.0.0.1:3139)에서 열려요. 둘 다 켜려면 터미널 탭을 두 개 사용해요.
