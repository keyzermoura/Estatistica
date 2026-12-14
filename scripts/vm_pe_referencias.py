"""VM-C/D 1.0. Referências sintéticas externas ao motor, sem dependências."""

from fractions import Fraction
from hashlib import sha256
from itertools import product
import json
from pathlib import Path
import sys

BASE = Path(__file__).resolve().parents[1]
FIXTURE = BASE / 'docs/auditoria/VM_CD_PE06_09_v1.json'


def rank(rows):
    """Escalonamento com aritmética racional exata."""
    a = [list(map(Fraction, row)) for row in rows]
    k = 0
    for col in range(len(a[0])):
        pivot = next((i for i in range(k, len(a)) if a[i][col]), None)
        if pivot is None:
            continue
        a[k], a[pivot] = a[pivot], a[k]
        for i in range(k + 1, len(a)):
            factor = a[i][col] / a[k][col]
            a[i] = [x - factor * y for x, y in zip(a[i], a[k])]
        k += 1
    return k


def estimable(design, contrast):
    return rank(design) == rank(design + [contrast])


def contrasts(cells):
    # Indicadores A/B e 1/2. A segunda coordenada pode indicar dia ou lote.
    additive = [(1, a, b) for a, b in cells]
    saturated = [(1, a, b, a * b) for a, b in cells]
    return {
        'posto_aditivo': rank(additive),
        'posto_interacao': rank(saturated),
        'B_menos_A_aditivo': estimable(additive, (0, 1, 0)),
        'B2_menos_A1_aditivo': estimable(additive, (0, 1, 1)),
        'media_B2_interacao': estimable(saturated, (1, 1, 1, 1)),
        'interacao': estimable(saturated, (0, 0, 0, 1)),
    }


def covariance(sources):
    """Posto dos três núcleos de covariância antes de projetar efeitos fixos."""
    data = list(product(range(2), range(2), range(sources), range(2)))
    rows = []
    for x, y in product(data, repeat=2):
        rows.append([int(x[:2] == y[:2]), int(x[:3] == y[:3]), int(x == y)])
    return rank(rows)


def one_way(groups):
    """Momentos da ANOVA balanceada de um fator aleatório. Sem truncamento."""
    n = len(groups[0])
    means = [Fraction(sum(g), n) for g in groups]
    center = sum(means) / len(groups)
    between = n * sum((m - center) ** 2 for m in means) / (len(groups) - 1)
    within = sum((v - m) ** 2 for g, m in zip(groups, means) for v in g)
    within /= len(groups) * (n - 1)
    return [str(between), str(within), str((between - within) / n)]


def reference_ids(nested):
    # Enumeração por origem, sem importar o gerador ou reproduzir o embaralhamento.
    ids, origins, units = [], set(), set()
    for source in range(24 if nested else 12):
        lot = 1 + source // (12 if nested else 6)
        operators = [1 + (source // 4) % 3] if nested else [1, 2, 3]
        origins.add(source)
        for operator, day, replicate in product(operators, range(1, 4 if nested else 3), [1, 2]):
            if nested:
                cp = 6 * source + 2 * (day - 1) + replicate
                unit = f'CP-{cp:03}'
            else:
                unit = f'P{source + 1}'
            units.add(unit)
            prefix = 'AN' if nested else 'RR'
            ids.append(f'{prefix}/L{lot}/Op{operator}/AM-{source+1:03}/{unit}/D{day}/R{replicate}')
    canonical = '\n'.join(sorted(ids)).encode('utf-8')
    return dict(execucoes=len(ids), ids=len(set(ids)), origens=len(origins),
                unidades=len(units), sha256=sha256(canonical).hexdigest())


def calculate():
    cells = [(0, 0), (0, 1), (1, 0), (1, 1)]
    # A peça aparece duas vezes. Um corpo consumido aparece uma vez.
    def unit_rank(labels):
        return rank([(int(a == b), int(i == j))
                     for i, a in enumerate(labels) for j, b in enumerate(labels)])

    return {
        'versao': 'VM-CD-ref/1',
        'X': reference_ids(False), 'N': reference_ids(True),
        'completo': contrasts(cells),
        'sem_B2': contrasts(cells[:-1]),
        'operador_dia': contrasts([cells[0], cells[3]] * 2),
        'operador_lote': contrasts([cells[0], cells[3]]),
        'posto_origem': [covariance(1), covariance(2)],
        'posto_unidade_erro': [unit_rank('aabb'), unit_rank('abcd')],
        'momentos_regular': one_way([[1, 3], [5, 7]]),
        'momentos_fronteira': one_way([[1, 3], [3, 3]]),
        'momentos_negativo': one_way([[1, 3], [1, 3]]),
        'momentos_constante': one_way([[2, 2], [2, 2]]),
    }


if __name__ == '__main__':
    observed = calculate()
    if sys.argv[1:] == ['--show']:
        print(json.dumps(observed, indent=2, ensure_ascii=False))
    else:
        expected = json.loads(FIXTURE.read_text(encoding='utf-8'))
        if observed != expected:
            for key in sorted(set(observed) | set(expected)):
                if observed.get(key) != expected.get(key):
                    print(key, 'esperado', expected.get(key), 'calculado', observed.get(key))
            raise SystemExit('Divergência na referência congelada. Revisar a diferença.')
        print('VM-CD-ref/1 · 12 casos reproduzidos por igualdade exata.')
