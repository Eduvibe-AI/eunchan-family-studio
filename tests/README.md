# 자동 테스트

브라우저 없이 핵심 동작을 확인하는 테스트입니다. 저장소 루트에서 실행하세요.

```
node tests/baduk_test.js     # 바둑/오목: 무르기, 쉼, AI 타이머, 활동 기록
node tests/client_test.js    # 도장 동기화, 폴링, 중복 방지, 호칭
python tests/server_test.py  # 서버: 인증, 터널 차단, 도장/확인 API, 동시 요청
```

서버 테스트는 임시 폴더에 DB를 만들어 쓰므로 `data/family_db.json`을 건드리지 않습니다.