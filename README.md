# 내신 계산기

학기별 성적을 넣으면 평균, 학년·학기·교과 조합별 비교, 추이, 예측, 목표에 필요한 등급, 9등급 환산을 한 페이지에서 보여주는 웹앱입니다. 5등급제 고등학생을 위해 만들었습니다.

주소: https://milky-cute.github.io/naesin-calculator/

## 성적은 어디에 저장되나요

이 기기의 브라우저에만 저장됩니다. 서버, 로그인, 분석 도구가 없고 성적을 밖으로 보내지 않습니다. 링크를 공유해도 성적은 함께 가지 않습니다.

브라우저가 데이터를 지울 수 있으니 가끔 "저장과 백업"의 내보내기로 백업하세요. 다른 기기에서는 불러오기로 옮길 수 있습니다.

## 알아 둘 점

- 평균은 학점 가중평균입니다. 미입력과 "등급 없음" 과목은 뺍니다.
- 9등급 환산은 공식 환산이 아닌 참고값입니다.

## 실행

Node.js 24에서 확인했습니다.

```bash
npm install
npm run dev
```

## 테스트

```bash
npm test
npm run build
```

계산은 `src/lib/`의 순수 함수에 있고, 테스트는 같은 폴더의 `*.test.ts`에 있습니다. 테스트에는 가상 성적만 씁니다.

## 배포

`main` 브랜치에서 변경을 모두 커밋한 뒤 실행합니다. 테스트, 빌드, 커밋 이메일 검사를 통과해야 `gh-pages` 브랜치에 push합니다.

```bash
npm run deploy -- --dry-run   # push 직전까지만
npm run deploy
```

## 라이선스

글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)이며 [SIL Open Font License 1.1](https://github.com/orioncactus/pretendard/blob/main/LICENSE)을 따릅니다.
