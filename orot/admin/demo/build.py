"""체험판이 쓰는 두 파일을 다시 만든다. .pages.yml이나 orot/index.html을 고친 뒤 저장소 맨 위에서 실행:
  py orot/admin/demo/build.py   (pyyaml 필요)
"""
import json, yaml
from pathlib import Path
R = Path(__file__).resolve().parents[3]
D = Path(__file__).resolve().parent
cfg = yaml.safe_load((R / ".pages.yml").read_text(encoding="utf-8"))
(D / "schema.json").write_text(json.dumps(cfg["content"], ensure_ascii=False), encoding="utf-8", newline="\n")
t = (R / "orot/index.html").read_text(encoding="utf-8").split("---\n", 2)[2]
(D / "template.txt").write_text(t, encoding="utf-8", newline="\n")
