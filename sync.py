"""로컬 원본 폴더 -> 허브 폴더로 복사한다.

원본 위치는 sources.local.json(공개 저장소에 올리지 않음)에 적는다.
"replace": [["원래 글자", "공개판 글자"], ...] 를 적으면 복사 뒤 공개판에서만 바꾼다.
  py sync.py            # 전부
  py sync.py earth-orbit # 하나만
복사만 하고 커밋·푸시는 하지 않는다.
"""
import json, re, shutil, sys
from pathlib import Path

HUB = Path(__file__).resolve().parent
SKIP_ALWAYS = {".git", "__pycache__", "node_modules", ".claude"}


def copy_tree(src: Path, dst: Path, exclude: set[str]) -> int:
    n = 0
    for p in src.rglob("*"):
        rel = p.relative_to(src)
        if any(part in SKIP_ALWAYS or part in exclude for part in rel.parts):
            continue
        if p.is_file():
            out = dst / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, out)
            n += 1
    return n


def apply_replace(dst: Path, pairs: list[list[str]]) -> None:
    """공개판에서만 바꿀 글자 (예: 사는 도시). 모든 쌍을 한 번에 바꾼다 (A->B, B->C 꼬임 없음)."""
    if not pairs:
        return
    table = dict(pairs)
    pat = re.compile("|".join(re.escape(k) for k in sorted(table, key=len, reverse=True)))
    for f in dst.rglob("*.html"):
        t = f.read_text(encoding="utf-8")
        new = pat.sub(lambda m: table[m.group(0)], t)
        if new != t:
            f.write_text(new, encoding="utf-8", newline="")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    cfg = json.loads((HUB / "sources.local.json").read_text(encoding="utf-8"))
    only = set(sys.argv[1:])
    for item in cfg:
        if only and item["folder"] not in only:
            continue
        src = Path(item["source"])
        if not src.exists():
            print(f"!! 원본 없음: {item['folder']} <- {src}")
            continue
        dst = HUB / item["folder"]
        if src.is_file():
            dst.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst / "index.html")
            n = 1
        else:
            n = copy_tree(src, dst, set(item.get("exclude", [])))
        apply_replace(dst, item.get("replace", []))
        print(f"OK {item['folder']}: 파일 {n}개")


if __name__ == "__main__":
    main()
