"""The Low-Poly Simple Nature Pack's assets (package 162153) in the Asset
Library CLI's search output (JSON or NDJSON, its shape not documented): one
asset ID a line, those that name the pack's package or its publisher, trees,
bushes and rocks first."""
import json
import sys

PACKAGE = ("162153", "low-poly-simple-nature-pack", "simple nature pack", "justcreate")
KINDS = ("tree", "pine", "fir", "bush", "rock", "stone")


def records(text):
    try:
        data = json.loads(text)
        stack = [data]
    except ValueError:
        stack = [json.loads(line) for line in text.splitlines() if line.strip().startswith("{")]
    while stack:
        node = stack.pop()
        if isinstance(node, dict):
            yield node
            stack.extend(v for v in node.values() if isinstance(v, (dict, list)))
        elif isinstance(node, list):
            stack.extend(node)


def main(path):
    text = open(path, encoding="utf-8").read()
    picked = []
    for rec in records(text):
        ident = rec.get("assetId") or rec.get("id") or rec.get("ID")
        if not isinstance(ident, (str, int)):
            continue
        blob = json.dumps(rec).lower()
        if not any(p in blob for p in PACKAGE):
            continue
        rank = 0 if any(k in blob for k in KINDS) else 1
        picked.append((rank, str(ident)))
    seen = set()
    for _, ident in sorted(picked):
        if ident not in seen:
            seen.add(ident)
            print(ident)


if __name__ == "__main__":
    main(sys.argv[1])
