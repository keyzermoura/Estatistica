"""Independent integer elimination for the 512 subsets of a 3 x 3 design."""
import json
from pathlib import Path

def rank(rows):
    pivots = {}
    for row in rows:
        for j in range(len(row)):
            if row[j] == 0:
                continue
            if j not in pivots:
                pivots[j] = row
                break
            p = pivots[j]
            row = [p[j]*a - row[j]*b for a, b in zip(row, p)]
    return len(pivots)

def reference(mask):
    cells = [i for i in range(9) if mask & (1 << i)]
    additive = [[int(j in (i//3, 3+i%3)) for j in range(6)] for i in cells]
    saturated = [[int(i == j) for j in range(9)] for i in cells]
    r = rank(additive)
    contrasts = [[1,-1,0,0,0,0], [1,0,-1,1,0,-1]]
    return [r,rank(saturated)] + [rank(additive+[c]) == r for c in contrasts]

if __name__ == '__main__':
    target = Path(__file__).resolve().parents[1] / 'src/stats/__tests__/pe08-ranks.json'
    target.write_bytes(('[' + ',\n'.join(json.dumps(reference(i)) for i in range(512)) + ']\n').encode())
