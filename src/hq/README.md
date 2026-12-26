# 고품질 견본 (sample.html)

몰질량 측정 실험 하나를 할 수 있는 한 실제처럼 만든 견본이다. 실험의 규칙은 `src/chem`(kit.js, cmole.js) 그대로이고 보이는 것만 다르다.

만드는 법: `python3 src/hq/build.py` → `sample.html` (chemistry.html 등 다른 페이지는 바꾸지 않는다)

- `hq.js` : 미리 계산한 과학실 불러오기, 반사(방 크기에 맞춘 환경 맵), 물건 둘레의 옅은 그늘, 유리·액체·가루·금속·장갑 재질, 기구 모양, 손가락에 닿게 잡기
- `room/` : 과학실을 만들고 빛을 계산하는 Blender 스크립트 (`pip install bpy pyoidn pillow`)
  1. `outdoor.py` 창밖 풍경 → outdoor.exr
  2. `env.py <글꼴>` 실험대에서 본 360도 빛 → out/env.exr
  3. `bake.py <글꼴> 4096 64 (또는 고친 부분만: 4096 32 front,room)` 자리에서 본 빛과 반사를 그림 세 장으로 → out/*.npy, 모양 → out/*_geo.npz
  4. `post.py` 잡티 없애기와 밝기, `pack.py` 저장소의 `hq/`로 옮기기
  글꼴은 병 이름표에만 쓰인다(Pretendard Bold, OFL).
- `/hq` : 결과 파일. 방·풍경·기구는 모두 직접 만든 것이라 사용 제한이 없다. `hq/hand`의 손 모형은 WebXR Input Profiles(MIT)의 것이다.
