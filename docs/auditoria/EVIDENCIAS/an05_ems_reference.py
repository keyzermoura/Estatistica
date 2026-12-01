#!/usr/bin/env python3
"""Independent, standard-library reference for the balanced AN-05 EMS design.

This is an audit/reference calculator, not production software. It intentionally
accepts only the complete balanced design: Day; Part nested in Day; the same
Analysts crossed with every Part; and r >= 2 replicates per Day-Part-Analyst cell.
"""
import csv
import json
import math
import sys
from collections import defaultdict
from statistics import fmean


def mean(values):
    values = list(values)
    if not values:
        raise ValueError("empty mean")
    return fmean(values)


def calculate(path):
    cells = defaultdict(list)
    part_days = {}
    days, analysts = set(), set()
    with open(path, newline="", encoding="utf-8") as stream:
        for row in csv.DictReader(stream):
            day = row["dia"].strip()
            part = row["peca"].strip()
            analyst = row["analista"].strip()
            replicate = int(row["replica"])
            value = float(row["valor_mm"])
            if not day or not part or not analyst or not math.isfinite(value):
                raise ValueError(f"invalid row: {row}")
            if part in part_days and part_days[part] != day:
                raise ValueError(f"part {part} belongs to more than one day")
            part_days[part] = day
            days.add(day)
            analysts.add(analyst)
            cells[(day, part, analyst)].append((replicate, value))

    days = sorted(days)
    analysts = sorted(analysts)
    parts_by_day = {d: sorted(p for p, owner in part_days.items() if owner == d) for d in days}
    if len(days) < 2 or len(analysts) < 2:
        raise ValueError("at least two days and two analysts are required")
    p_counts = {len(parts_by_day[d]) for d in days}
    if len(p_counts) != 1:
        raise ValueError("unbalanced number of parts per day")
    p = p_counts.pop()
    reps_counts = {len(v) for v in cells.values()}
    if len(reps_counts) != 1:
        raise ValueError("unbalanced replicates per cell")
    r = reps_counts.pop()
    if r < 2:
        raise ValueError("at least two replicates per cell are required")

    expected = {(d, part, a) for d in days for part in parts_by_day[d] for a in analysts}
    if set(cells) != expected:
        raise ValueError("not every analyst measured every part on its assigned day")

    y = {}
    for key, observations in cells.items():
        labels = [rep for rep, _ in observations]
        if len(set(labels)) != len(labels):
            raise ValueError(f"duplicate replicate label in cell {key}")
        y[key] = [value for _, value in sorted(observations)]

    d, a = len(days), len(analysts)
    grand = mean(v for values in y.values() for v in values)
    day_mean = {day: mean(v for part in parts_by_day[day] for analyst in analysts for v in y[(day, part, analyst)]) for day in days}
    part_mean = {(day, part): mean(v for analyst in analysts for v in y[(day, part, analyst)]) for day in days for part in parts_by_day[day]}
    analyst_mean = {analyst: mean(v for day in days for part in parts_by_day[day] for v in y[(day, part, analyst)]) for analyst in analysts}
    day_analyst_mean = {(day, analyst): mean(v for part in parts_by_day[day] for v in y[(day, part, analyst)]) for day in days for analyst in analysts}
    cell_mean = {key: mean(values) for key, values in y.items()}

    ss_day = a * p * r * sum((day_mean[day] - grand) ** 2 for day in days)
    ss_part_day = a * r * sum((part_mean[(day, part)] - day_mean[day]) ** 2 for day in days for part in parts_by_day[day])
    ss_analyst = d * p * r * sum((analyst_mean[analyst] - grand) ** 2 for analyst in analysts)
    ss_day_analyst = p * r * sum((day_analyst_mean[(day, analyst)] - day_mean[day] - analyst_mean[analyst] + grand) ** 2 for day in days for analyst in analysts)
    ss_part_day_analyst = r * sum((cell_mean[(day, part, analyst)] - part_mean[(day, part)] - day_analyst_mean[(day, analyst)] + day_mean[day]) ** 2 for day in days for part in parts_by_day[day] for analyst in analysts)
    ss_error = sum((value - cell_mean[key]) ** 2 for key, values in y.items() for value in values)
    ss_total = sum((value - grand) ** 2 for values in y.values() for value in values)

    dfs = {
        "day": d - 1,
        "part_within_day": d * (p - 1),
        "analyst": a - 1,
        "day_by_analyst": (d - 1) * (a - 1),
        "part_within_day_by_analyst": d * (p - 1) * (a - 1),
        "error": d * p * a * (r - 1),
    }
    ss = {
        "day": ss_day,
        "part_within_day": ss_part_day,
        "analyst": ss_analyst,
        "day_by_analyst": ss_day_analyst,
        "part_within_day_by_analyst": ss_part_day_analyst,
        "error": ss_error,
    }
    ms = {key: ss[key] / dfs[key] for key in ss}
    components = {
        "day": (ms["day"] - ms["day_by_analyst"] - ms["part_within_day"] + ms["part_within_day_by_analyst"]) / (a * p * r),
        "part_within_day": (ms["part_within_day"] - ms["part_within_day_by_analyst"]) / (a * r),
        "analyst": (ms["analyst"] - ms["day_by_analyst"]) / (d * p * r),
        "day_by_analyst": (ms["day_by_analyst"] - ms["part_within_day_by_analyst"]) / (p * r),
        "part_within_day_by_analyst": (ms["part_within_day_by_analyst"] - ms["error"]) / r,
        "repeatability": ms["error"],
    }
    df_total = sum(dfs.values())
    identity_error = ss_total - sum(ss.values())
    return {
        "design": {"days": d, "parts_per_day": p, "analysts": a, "replicates_per_cell": r, "n": d * p * a * r},
        "degrees_of_freedom": dfs,
        "sum_of_squares": ss | {"total": ss_total},
        "mean_squares": ms,
        "raw_variance_components": components,
        "checks": {
            "df_total": df_total,
            "expected_df_total": d * p * a * r - 1,
            "ss_identity_error": identity_error,
            "ss_identity_pass": abs(identity_error) <= 1e-9 * max(1.0, abs(ss_total)),
        },
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: python an05_ems_reference.py AN05_C01_BALANCED_MULTI_ANALYST.csv")
    print(json.dumps(calculate(sys.argv[1]), ensure_ascii=False, indent=2))
