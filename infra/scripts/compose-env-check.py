#!/usr/bin/env python3
"""Checks that infra/docker-compose.prod.yml passes every KAZUIST_* variable the services read at run time.

Usage (CI, after `docker compose ... config --format json > compose.json`):
    python3 infra/scripts/compose-env-check.py compose.json [launch.json]
    python3 infra/scripts/compose-env-check.py --hesapsiz hesapsiz.json     # HESAPSIZ_ENV and hesapsiz_problems below

With the rendered infra/docker-compose.launch.yml as the second file it also checks that the launch stack has not
drifted from the full one: every shared service is equal except for LAUNCH_DIFF, every service has a memory limit that
includes swap, no service refers to one that is missing, and the running services stay within LAUNCH_MEMORY_LIMIT.
Render both files with the same project name and env file.

The rendered JSON is used so that the check sees what Docker sees. Locally a YAML file works as well when PyYAML is
installed. Sources of truth:
  - worker-py: env.get("KAZUIST_..."), environ.get(...), env[...] in services/worker-py (tests excluded), plus one
    kill switch per docs/kaynaklar/<kaynak>.md (core/sources.py env_switch: KAZUIST_SOURCE_<NAME>).
  - web and worker-node: env.KAZUIST_... and env['KAZUIST_...'] in apps/<app>/src and packages/*/src (tests excluded).
Only variable names are printed, never values.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# Read by code but deliberately not passed in production, with the reason.
NOT_PASSED = {
    "KAZUIST_ARAMA_KAYNAGI": "test fixture source, never on a server",
    "KAZUIST_FIKSTUR_URETIMDE": "test fixture override, never on a server",
    "KAZUIST_IT_DATABASE_URL": "integration tests only",
    "KAZUIST_IT_VALKEY_URL": "integration tests only",
    "KAZUIST_LIVE_SMOKE": "live smoke test only",
    "KAZUIST_SOURCES_DIR": "fixed in the worker-py image",
    "KAZUIST_HEALTH_HOST": "image default 127.0.0.1, the healthcheck relies on it",
    "KAZUIST_HEALTH_PORT": "image default 8000, the healthcheck relies on it",
    "KAZUIST_ANTHROPIC_KEY_FILE": "ANTHROPIC_API_KEY is passed instead",
}

# infra/docker-compose.launch.yml against the full file: what may differ, by service and key.
LAUNCH_ABSENT = {"worker-py"}
LAUNCH_DIFF = {
    "postgres": {"command", "shm_size", "mem_limit", "memswap_limit"},
    "web": {"environment.WORKER_PY_URL", "environment.KAZUIST_INTERNAL_TOKEN", "environment.KAZUIST_MODULLER"},
}
# docs/uzmanlik/altyapi.md: everything on the server together stays below 5 GB in the rehearsal.
LAUNCH_MEMORY_LIMIT = 5 * 1024**3

PY_READ = re.compile(r"\b(?:env|_env|env_map|environ)(?:\.get\(|\[)\s*[\"'](KAZUIST_[A-Z0-9_]+)[\"']")
TS_READ = re.compile(r"\benv(?:\.|\[\s*['\"])(KAZUIST_[A-Z0-9_]+)")
SOURCE_NAME = re.compile(r"^kaynak:\s*(\S+)\s*$", re.M)


def is_test(path: Path) -> bool:
    parts = set(path.parts)
    return bool(parts & {"tests", "test", "node_modules", ".venv", "_kanit"}) or ".test." in path.name


def worker_py_reads() -> set[str]:
    found: set[str] = set()
    for p in (ROOT / "services" / "worker-py").rglob("*.py"):
        if not is_test(p.relative_to(ROOT)):
            found.update(PY_READ.findall(p.read_text(encoding="utf-8")))
    for p in sorted((ROOT / "docs" / "kaynaklar").glob("*.md")):
        if p.name == "README.md":
            continue
        m = SOURCE_NAME.search(p.read_text(encoding="utf-8"))
        if m:
            found.add("KAZUIST_SOURCE_" + m.group(1).upper().replace("-", "_"))
    return found


def ts_reads(app: str) -> set[str]:
    found: set[str] = set()
    roots = [ROOT / "apps" / app / "src", *sorted((ROOT / "packages").glob("*/src"))]
    for root in roots:
        for p in root.rglob("*"):
            if p.suffix in {".ts", ".tsx", ".mts"} and not is_test(p.relative_to(ROOT)):
                found.update(TS_READ.findall(p.read_text(encoding="utf-8")))
    return found


def load(path: str) -> dict:
    text = Path(path).read_text(encoding="utf-8")
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        import yaml  # local use on the raw file

        return yaml.safe_load(text)


def passed(compose: dict, service: str) -> set[str]:
    env = compose["services"][service].get("environment") or {}
    if isinstance(env, list):
        return {e.split("=", 1)[0] for e in env}
    return set(env)


def size(value: object) -> int:
    """Bytes of a rendered limit ("2147483648") or of a raw YAML one ("2g")."""
    m = re.fullmatch(r"(\d+)([kmg]?)b?", str(value or 0).lower())
    return int(m[1]) * 1024 ** " kmg".index(m[2] or " ") if m else 0


def launch_problems(full: dict, launch: dict) -> list[str]:
    a, b = full["services"], launch["services"]
    out = [f"{n}: in the full file only" for n in sorted(set(a) - set(b) - LAUNCH_ABSENT)]
    out += [f"{n}: in the launch file only" for n in sorted(set(b) - set(a))]
    out += [f"{n}: must not be in the launch file" for n in sorted(set(b) & LAUNCH_ABSENT)]
    for name in sorted(set(a) & set(b)):
        x, y = ({k: v for k, v in s.items() if k != "environment"} for s in (a[name], b[name]))
        for side, s in ((x, a[name]), (y, b[name])):
            side.update({f"environment.{k}": v for k, v in (s.get("environment") or {}).items()})
        for key in sorted(set(x) | set(y)):
            if x.get(key) != y.get(key) and key not in LAUNCH_DIFF.get(name, set()):
                out.append(f"{name}: {key} differs from the full file")  # the name only, values can be secrets
    for name, s in b.items():
        limit = size(s.get("mem_limit"))
        if not limit or limit != size(s.get("memswap_limit")):
            out.append(f"{name}: no memory limit that includes swap")
        out += [f"{name}: depends on missing {d}" for d in s.get("depends_on") or {} if d not in b]
        out += [
            f"{name}: environment.{k} points to missing {gone}"
            for k, v in (s.get("environment") or {}).items()
            for gone in LAUNCH_ABSENT
            if gone in str(v)
        ]
    total = sum(size(s.get("mem_limit")) for s in b.values())
    print(f"launch: {len(b)} services, memory limits together {total // 1024**2} MB (migrate included)")
    if total > LAUNCH_MEMORY_LIMIT:
        out.append(f"memory limits exceed {LAUNCH_MEMORY_LIMIT // 1024**2} MB")
    return out


# infra/docker-compose.hesapsiz.yml (ADR-0049): everything it may set. A secret or an address of another service has no
# name here, so it cannot slip in.
HESAPSIZ_ENV = {"NODE_ENV", "NODE_OPTIONS", "KAZUIST_ENV", "KAZUIST_HESAP", "KAZUIST_KAZU_YORUM", "KAZUIST_MODULLER", "KAZUIST_DIZIN", "APP_URL"}

# Every key a service may have. Anything else (ports, volumes, privileged, network_mode, command ...) is a problem, so a
# key nobody thought of is one too. `docker compose config` writes command, entrypoint and networks by itself.
HESAPSIZ_KEYS = {
    "image", "pull_policy", "restart", "labels", "expose", "environment", "mem_limit", "memswap_limit",
    "cap_drop", "security_opt", "healthcheck", "logging",
}  # fmt: skip


def hesapsiz_problems(compose: dict) -> list[str]:
    services = compose["services"]
    out = [f"unexpected service {n}" for n in sorted(set(services) ^ {"web", "maintenance"})]
    if compose.get("volumes"):
        out.append("a volume: there is nothing to keep")
    for name, s in services.items():
        if set(s.get("networks") or {}) == {"default"}:
            s = {k: v for k, v in s.items() if k != "networks"}
        out += [f"{name}: {k} is not allowed" for k in sorted(s) if s[k] is not None and k not in HESAPSIZ_KEYS]
        if s.get("cap_drop") != ["ALL"] or s.get("security_opt") != ["no-new-privileges:true"]:
            out.append(f"{name}: must drop every capability and forbid new privileges")
        if not s.get("mem_limit") or s.get("mem_limit") != s.get("memswap_limit"):
            out.append(f"{name}: no memory limit that includes swap")
        out += [f"{name}: {k} is not on the list" for k in sorted(passed(compose, name) - HESAPSIZ_ENV)]
    if (services.get("web", {}).get("environment") or {}).get("KAZUIST_HESAP") != "0":
        out.append("web: KAZUIST_HESAP must be the fixed value 0")
    return out


def main(argv: list[str]) -> int:
    if len(argv) == 3 and argv[1] == "--hesapsiz":
        found = hesapsiz_problems(load(argv[2]))
        for line in found:
            print(f"hesapsiz: {line}")
        print(f"hesapsiz: {len(found)} problems")
        return 1 if found else 0
    if len(argv) not in (2, 3):
        print(__doc__)
        return 2
    compose = load(argv[1])
    problems = 0
    for service, reads in (
        ("worker-py", worker_py_reads()),
        ("web", ts_reads("web")),
        ("worker-node", ts_reads("worker-node")),
    ):
        missing = sorted(reads - passed(compose, service) - set(NOT_PASSED))
        for name in missing:
            print(f"{service}: {name} is read by the code but not passed")
        problems += len(missing)
        print(f"{service}: {len(reads)} KAZUIST_* names read, {len(missing)} missing")
    # Kill switches must match the source files exactly: a stale switch for a removed source is an error too.
    want = {n for n in worker_py_reads() if n.startswith("KAZUIST_SOURCE_")}
    have = {n for n in passed(compose, "worker-py") if n.startswith("KAZUIST_SOURCE_")}
    for name in sorted(have - want):
        print(f"worker-py: {name} has no docs/kaynaklar file")
        problems += 1
    print(f"worker-py: {len(want)} source switches")
    if len(argv) == 3:
        drift = launch_problems(compose, load(argv[2]))
        for line in drift:
            print(f"launch: {line}")
        problems += len(drift)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
