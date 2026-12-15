"""Referência externa experimental por QR e decomposição espectral, sem ler o motor."""
import json
import sys
from pathlib import Path
import numpy as np
from scipy.optimize import minimize_scalar

TARGET = Path(__file__).resolve().parents[1] / "docs/auditoria/VM_REML_ref_v1.json"


def dataset(design, blocks):
    rows = []
    for analyst, day, values in blocks:
        for label, value in values:
            key = {"partId": label} if design == "crossed" else {
                "sample": label, "specimen": "CP" + str(len(rows) + 1)}
            rows.append(dict(analyst=analyst, day=day, lot="L1", value=value, **key))
    return rows


def fit(design, rows):
    fixed = [(r["analyst"], r["day"], r["lot"]) for r in rows]
    groups = [r["partId"] if design == "crossed" else
              (r["analyst"], r["lot"], r["sample"]) for r in rows]
    x = np.array([[int(a == b) for b in sorted(set(fixed))] for a in fixed])
    z = np.array([[int(a == b) for b in sorted(set(groups))] for a in groups])
    k = np.linalg.qr(x, mode="complete")[0][:, x.shape[1]:]
    eig, vectors = np.linalg.eigh(k.T @ z @ z.T @ k)
    eig[np.abs(eig) < 1e-12] = 0
    assert eig.max() - eig.min() > 1e-8
    sq = (vectors.T @ k.T @ [r["value"] for r in rows]) ** 2

    def objective(h):
        denom = (1 - h) + h * eig
        if min(denom) <= 0:
            return np.inf
        return np.log(denom).sum() + len(eig) * np.log(np.mean(sq / denom))

    opt = minimize_scalar(objective, bounds=(0, 1), method="bounded", options={"xatol": 1e-13})
    assert opt.success
    h = min([0., 1., opt.x], key=objective)
    scale = np.mean(sq / ((1 - h) + h * eig))
    return dict(groupVariance=float(h * scale), residualVariance=float((1 - h) * scale),
                df=len(eig), boundary="group" if h == 0 else "residual" if h == 1 else None)


def cases():
    ab = [("A", "1", list(zip("aabbcc", [2, 3, 6, 8, 10, 11]))),
          ("B", "1", list(zip("aabbcc", [4, 6, 8, 9, 11, 14])))]
    for design in ["crossed", "nested"]:
        for name, blocks in [
            ("balanced", ab),
            ("missing", [ab[0], ("B", "1", ab[1][2][1:-1])]),
            ("days", ab + [("A", "2", [("a", 1), ("c", 9), ("c", 10)])]),
            ("zero_group", [("A", "1", list(zip("aabb", [1, 3, 1, 3])))])]:
            yield design + "_" + name, design, dataset(design, blocks)
        rows = []
        for lot in range(2):
            for operator in range(3):
                for day in range(2 if design == "crossed" else 3):
                    for sample in range(6 if design == "crossed" else 4):
                        for rep in range(2):
                            i = len(rows)
                            identity = ({"partId": f"P{lot}-{sample}"} if design == "crossed"
                                        else {"sample": str(sample), "specimen": f"CP{i}"})
                            y = 50 + operator - day + lot + 2 * sample + ((i * 13 + rep * 3) % 11) / 10
                            rows.append(dict(analyst=str(operator), lot=str(lot), day=str(day),
                                             value=y, **identity))
        assert len(rows) == 144
        yield design + "_144", design, rows
    yield "zero_residual", "crossed", dataset("crossed", [
        ("A", "1", [("a", 3), ("b", 1)]), ("B", "1", [("a", 5), ("c", 3)])])


if __name__ == "__main__":
    data = [dict(name=name, design=d, rows=rows, expected=fit(d, rows)) for name, d, rows in cases()]
    if "--write" in sys.argv:
        TARGET.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
    else:
        previous = json.loads(TARGET.read_text(encoding="utf-8"))
        assert len(previous) == len(data)
        for old, new in zip(previous, data):
            a, b = old.pop("expected"), new.pop("expected")
            assert old == new and a["df"] == b["df"] and a["boundary"] == b["boundary"]
            for key in ("groupVariance", "residualVariance"):
                assert np.isclose(a[key], b[key], atol=1e-6, rtol=1e-5)
        print(len(data), "referências REML reproduzidas")
