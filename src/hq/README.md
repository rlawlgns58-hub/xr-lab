# 고품질 화면 (sample.html, integrated.html)

실험의 규칙은 원래 파일(`src/chem`, `integrated.html`) 그대로이고 보이는 것만 다르다.

- 견본(몰질량 측정): `python3 src/hq/build.py` → `sample.html`
- 통합과학: `python3 src/hq/apply.py` → `integrated.html`의 HQ-BEGIN과 HQ-END 사이를 새로 넣는다. 그 사이는 직접 고치지 않는다. 여러 번 불러도 된다.

파일

- `hq.js` : 공통. 미리 계산한 과학실 불러오기, 반사(방 크기에 맞춘 환경 맵), 물건 둘레의 옅은 그늘, 유리·액체·가루·금속·장갑 재질, 기본 모양, 손가락에 닿게 잡기
- `chem.js` : 화학 기구의 겉모양 (저울, 시료 병, 약수저, 유산지)
- `int.js` : 통합과학 기구의 겉모양. `hqCommon`은 모든 실험의 유리·물·나무, `HQI[실험]`은 그 실험만의 기구(현미경, 핀셋, 내열 장갑, 테이프 등)
- `patch.py` : 엔진에서 한 번만 바꾸는 줄과 위 파일들을 끼워 넣는 일
- `room/` : 과학실을 만들고 빛을 계산하는 Blender 스크립트 (`pip install bpy pyoidn pillow`)
  1. `outdoor.py` 창밖 풍경 → outdoor.exr
  2. `env.py <글꼴>` 실험대에서 본 360도 빛 → out/env.exr
  3. `bake.py <글꼴> 4096 32` 자리에서 본 빛과 반사를 그림 두 장(near 가까운 곳, room 방)으로 → out/*.npy, 모양 → out/*_geo.npz
  4. `post.py 1.2` 잡티 없애기와 밝기, `pack.py` 저장소의 `hq/`로 옮기기
  글꼴은 병 이름표에만 쓰인다(Pretendard Bold, OFL).
- `/hq` : 결과 파일. 방·풍경·기구는 모두 직접 만든 것이라 사용 제한이 없다. `hq/hand`의 손 모형은 WebXR Input Profiles(MIT)의 것이다.

기기에서 끊기지 않는 것이 먼저다. 헤드셋에서는 방의 그림 두 장이 화면 대부분이고 빛 계산이 없다.
