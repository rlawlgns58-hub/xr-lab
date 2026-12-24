# 화학 실험 원본

`chemistry.html`, `reaction.html`, `matter.html`은 여기서 만든 결과물입니다. 직접 고치지 말고 원본을 고친 뒤 다시 만드세요.

    python3 src/chem/build.py

- 실험대, 손과 컨트롤러, 안내판 같은 공통 부분은 만들 때마다 저장소의 `earth.html`에서 가져옵니다. 공통 부분을 고쳤다면 `earth.html`에 넣고 위 명령을 한 번 실행하면 됩니다.
- `kit.js`: 비커, 스포이트, 약숟가락, 전자저울, 뷰렛, 측정기, 입자 모형 같은 화학 기구.
- `<실험 이름>.js`: 실험 하나. 첫 줄의 META에 제목, 단원 표시, 두 단계 설명, 그림이 있습니다.
- `subjects.json`: 교과와 단원, 실험 순서. 파일이 없는 실험은 건너뜁니다.
- `index.html`의 `CHEM-BEGIN`과 `CHEM-END` 사이도 이 명령이 채웁니다.
