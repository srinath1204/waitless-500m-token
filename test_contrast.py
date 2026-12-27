#!/usr/bin/env python3
"""Rapid Dine v5.10.0 contrast test.

Parses the light (:root) and dark (html[data-theme="dark"]) CSS variable
blocks in index.html and asserts every text/background pair passes WCAG
contrast >= 4.5 (large bold >= 3), that no variable is self-referential
(the v5.2.0 black-on-dark bug), and that no hardcoded dark text colour
remains in the stylesheet outside the logo tile / white QR card.
Run: python3 test_contrast.py
"""
import re, sys, pathlib

html = (pathlib.Path(__file__).parent / "index.html").read_text()
css = html[html.index("<style>"):html.index("</style>")]

def vars_of(selector):
    m = re.search(re.escape(selector) + r"\{(.*?)\}", css, re.S)
    assert m, f"missing {selector}"
    return dict(re.findall(r"--([\w-]+):\s*([^;]+);", m.group(1)))

light = vars_of(":root")
dark = vars_of('html[data-theme="dark"]')
fails = []

for name, v in (("light", light), ("dark", dark)):
    for k, val in v.items():
        if f"var(--{k})" in val:
            fails.append(f"{name} --{k} is self-referential: {val}")
        if val.strip().startswith("var("):
            fails.append(f"{name} --{k} is not a literal value: {val}")

def lum(h):
    h = h.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    r, g, b = (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def cr(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)

# (foreground var, background var, minimum) — headings, brand, chips,
# pills, labels, inputs, hotel names, token number, owner console,
# tables, bottom nav, toast, alert, privacy shield, footer, rating.
PAIRS = [
    ("text", "bg", 4.5), ("text", "card", 4.5), ("text", "chip", 4.5),
    ("text2", "card", 4.5), ("text2", "chip", 4.5),
    ("muted", "bg", 4.5), ("muted", "card", 4.5), ("muted", "chip", 4.5),
    ("faint", "card", 4.5),                      # placeholders
    ("on-pill", "pill", 4.5),                    # selected pills/toast/avatar
    ("mint-text", "mint", 4.5), ("mint-text", "mint-soft", 4.5),
    ("amber-text", "amber-bg", 4.5), ("amber-text", "card", 4.5),
    ("coral-text", "coral-bg", 4.5), ("coral-text", "card", 4.5),
    ("alert-text", "amber-bg", 4.5), ("alert-text", "mint-soft", 4.5),
    ("footer", "bg", 4.5),
    ("text", "tcard-free", 4.5), ("text", "tcard-occ", 4.5),
    ("muted", "tcard-free", 4.5), ("muted", "tcard-occ", 4.5),
    ("mint-text", "tcard-free", 4.5),
    # v5.4.0 restaurant boxes (search, filter chips, hotel cards) + nav
    ("text", "rest-card", 4.5), ("muted", "rest-card", 4.5),
    ("faint", "rest-card", 4.5), ("text2", "rest-card", 4.5),
    ("mint-text", "rest-card", 4.5), ("amber-text", "rest-card", 4.5),
    ("coral-text", "rest-card", 4.5),
    # v5.4.0 colour accents: gold labels, peach wash/chips, mint +91
    ("label", "card", 4.5), ("label", "bg", 4.5), ("label", "wash", 4.5),
    ("text", "wash", 4.5), ("muted", "wash", 4.5),
    ("text", "peach", 4.5), ("muted", "peach", 4.5),
    ("coral-text", "peach", 4.5),
    # v5.8/v5.9 account icon + Customer Care support surfaces
    ("acct-fg", "acct-bg", 4.5), ("text", "mint-soft", 4.5),
    ("muted", "mint-soft", 4.5),
]
# v5.10.0 Midnight Blue-Grey dark theme (Srinath option 1): exact
# background/card, blue-grey borders, and no old cream/brown dark tokens.
for k, want in (("bg", "#0B1220"), ("card", "#162033"),
                ("rest-card", "#162033"), ("border", "#35506E"),
                ("chip-border", "#35506E"), ("rest-border", "#3B5878")):
    if dark.get(k, "").upper() != want:
        fails.append(f"dark --{k} is {dark.get(k)}, want {want}")
for old in ("#171008", "#2A1A10", "#33271E", "#A67C52", "#403226",
            "#E4D6C2", "#C9BBA6", "#C0AB90", "#6B5138", "#4A3826",
            "#7A5F40"):
    if old in {v.upper() for v in dark.values()}:
        fails.append(f"old cream/brown dark token remains: {old}")
if "rgba(51,39,30" in dark.get("nav-bg", ""):
    fails.append("old brown dark nav background remains")

results = []
for mode, v in (("light", light), ("dark", dark)):
    for fg, bg, need in PAIRS:
        # alert-bg is a gradient; its ends are mint-soft/amber-bg (light)
        # and dark equivalents — pairs above cover both ends.
        ratio = cr(v[fg], v[bg])
        results.append((mode, fg, bg, ratio, need))
        if ratio < need:
            fails.append(f"{mode} {fg} on {bg}: {ratio:.2f} < {need}")

# White text on hardcoded button/status backgrounds (both modes).
for sel in (".btn-primary", ".btn-warm", ".btn-teal",
            ".tstate.free", ".tstate.occupied", ".seg button.on.warn",
            ".step.s1 .num", ".step.s2 .num", ".step.s3 .num",
            ".filter-chip.on.veg", ".filter-chip.on.nonveg"):
    m = re.search(re.escape(sel) + r"\{([^}]*)\}", css)
    assert m, sel
    for hexcol in re.findall(r"#[0-9A-Fa-f]{6}", m.group(1)):
        ratio = cr("#FFFFFF", hexcol)
        results.append(("both", "white", f"{sel} {hexcol}", ratio, 4.5))
        if ratio < 4.5:
            fails.append(f"white on {sel} {hexcol}: {ratio:.2f} < 4.5")

# No hardcoded dark text colours in CSS outside allowed exceptions:
# .payqr-cap (white QR card in both modes). Logo tile uses background.
for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
    sel, body = m.groups()
    for d in re.findall(r"(?:^|;)\s*color\s*:\s*([^;]+)", body):
        d = d.strip().lower()
        if d in ("#1e2226", "#101214", "#000", "#000000", "black") \
                and ".payqr-cap" not in sel:
            fails.append(f"hardcoded dark text {d} in {sel.strip()[-60:]}")

# Key classes must use theme variables (brand, hero, chips, pills, nav).
for sel, needle in ((".brand h1", "color:var(--text)"),
                    (".hero-line", "color:var(--text)"),
                    (".shieldchip", "color:var(--text)"),
                    (".modechip", "color:var(--text)"),
                    (".roleseg button.on", "color:var(--on-pill)"),
                    (".tabs button.on", "color:var(--on-pill)"),
                    (".theme-seg button.on", "color:var(--on-pill)"),
                    ("nav.bottom button.on", "color:var(--text)"),
                    (".bignum", "color:var(--text)"),
                    (".hotelhead h3", "color:var(--text)"),
                    (".brandname", "color:var(--text)"),
                    (".locmain b", "color:var(--text)"),
                    (".locmain small", "color:var(--muted)"),
                    (".searchbox input", "color:var(--text)"),
                    (".filter-chip", "color:var(--text)")):
    m = re.search(re.escape(sel) + r"\{([^}]*)\}", css)
    if not m or needle not in m.group(1):
        fails.append(f"{sel} does not use {needle}")

for mode, fg, bg, ratio, need in results:
    print(f"{mode:5} {fg:12} on {bg:28} {ratio:5.2f} (>= {need})")
if fails:
    print("\nFAIL:")
    [print(" -", f) for f in fails]
    sys.exit(1)
print(f"\nPASS: {len(results)} contrast pairs, both modes, "
      "no self-referential vars, no hardcoded dark text.")
