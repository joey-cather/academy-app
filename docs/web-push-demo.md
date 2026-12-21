# 배포 환경에서 Web Push 테스트

## 배포 환경 변수

배포 환경에 다음 서버 환경 변수를 설정한다. 기존 테스트 키가 있으면 같은 값을 사용한다.

- `VAPID_PUBLIC_KEY`와 `VAPID_PRIVATE_KEY`는 `npx --no-install web-push generate-vapid-keys`로 생성한다.
- `VAPID_SUBJECT`는 연락 가능한 `mailto:` 주소다.
- `PUSH_DEMO_ADMIN_TOKEN`은 공지 등록 화면에 입력할 관리자 테스트 키다.

현재 데모는 공지와 구독을 `.push-demo/state.json`에 저장한다. 배포 환경에는 서버 프로세스 한 대와 쓰기 가능한 영구 저장 공간이 필요하다. 배포 플랫폼에서 요청마다 서버가 바뀌거나 파일이 유지되지 않으면 공지와 구독을 공용 저장소에 연결해야 한다.

## 공지 한 건 발송

1. PC와 휴대폰 두 대에서 배포된 **같은 HTTPS 주소**의 `/notices`를 연다. iPhone에서는 Safari의 **홈 화면에 추가** 후 홈 화면 아이콘으로 실행한다.
2. 세 기기에서 **알림 켜기**를 누르고 구독 등록 메시지를 확인한다.
3. PC의 `/notices/admin`에서 관리자 테스트 키와 공지 제목·본문을 입력하고 발송한다.
4. **푸시 서비스 접수 3대**를 확인하고, 각 기기에 실제 알림이 표시되는지 확인한다. 알림을 열면 해당 공지로 이동한다.

기존 모의 API는 MSW가 처리하고 Web Push 워커는 `/push-worker/` 스코프를 사용한다.

[Next.js Web Push 가이드](https://nextjs.org/docs/app/guides/progressive-web-apps) · [iPhone Web Push 안내](https://webkit.org/blog/13878/)
