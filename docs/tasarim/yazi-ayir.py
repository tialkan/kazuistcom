"""Splits the two preloaded web fonts by unicode-range: letters of Turkish text, and the rest of the character set.

Only the first file is needed to paint a page, so less has to arrive before the first screen. Run on the complete files
(git history, before 25 December 2026), from the repository root; afterwards the ranges below go into
packages/ui/src/fonts.css:
    uv run --no-project --with fonttools --with brotli python docs/tasarim/yazi-ayir.py <folder with the complete files>
"""

import subprocess
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

OUT = Path("apps/web/public/fonts")
TEMEL = (
    set(range(0x20, 0x7F))
    | {ord(c) for c in "ÂÇÎÖÛÜâçîöûüĞğİıŞş"}
    | {0xA0, 0xA7, 0xA9, 0xAB, 0xB7, 0xBB, 0x2013, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026}
)


def araliklar(kodlar):
    out = []
    for k in sorted(kodlar):
        if out and out[-1][1] == k - 1:
            out[-1][1] = k
        else:
            out.append([k, k])
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in out)


kaynak = Path(sys.argv[1])
for ad in ("SourceSerif4", "KzSans"):
    tam = set(TTFont(kaynak / f"{ad}.woff2").getBestCmap())
    for ek, kodlar in (("", TEMEL & tam), ("-ek", tam - TEMEL)):
        subprocess.run(
            [
                "pyftsubset",
                str(kaynak / f"{ad}.woff2"),
                f"--unicodes={araliklar(kodlar).replace(' ', '')}",
                "--layout-features=kern,liga,ccmp,locl,mark,mkmk",
                "--flavor=woff2",
                f"--output-file={OUT / f'{ad}{ek}.woff2'}",
            ],
            check=True,
        )
        print(f"{ad}{ek}: {araliklar(kodlar)}")
