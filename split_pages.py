#!/usr/bin/env python3
"""Split the single-page THALVORIX GEODE site into separate pages.

Reads site/index.html and produces:
  styles.css, js/gallery.js, js/checker.js
  index.html (hero), collection.html, how.html, whitelist.html,
  xcampaign.html, faq.html
All internal #anchor links are rewritten to the matching .html page.
"""
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent  # site/
SRC = SITE / "index.html"
html = SRC.read_text(encoding="utf-8")

# ---------- extract CSS ----------
css = re.search(r"<style>\n(.*?)\n</style>", html, re.S).group(1)
(SITE / "styles.css").write_text(css.rstrip() + "\n", encoding="utf-8")

# ---------- extract inline JS (the last <script> block, no src) ----------
m = re.search(r"<script>\n(.*?)</script>", html, re.S)
inline_js = m.group(1)
marker = "/* ================= WHITELIST CHECKER ================= */"
gallery_js, checker_js = inline_js.split(marker, 1)
checker_js = marker + checker_js
(SITE / "js").mkdir(exist_ok=True)
(SITE / "js" / "gallery.js").write_text(gallery_js.rstrip() + "\n", encoding="utf-8")
(SITE / "js" / "checker.js").write_text(checker_js.rstrip() + "\n", encoding="utf-8")

# ---------- extract body sections ----------
def section(start_marker, end_marker):
    s = html.index(start_marker)
    e = html.index(end_marker, s)
    return html[s:e].rstrip() + "\n"

hero = section("<!-- ============ HERO", "<!-- ============ COLLECTION")
collection = section("<!-- ============ COLLECTION", "<!-- ============ HOW IT WORKS")
how = section("<!-- ============ HOW IT WORKS", "<!-- ============ WHITELIST CHECKER")
whitelist = section("<!-- ============ WHITELIST CHECKER", "<!-- ============ X CAMPAIGN")
xcampaign = section("<!-- ============ X CAMPAIGN", "<!-- ============ FAQ")
faq = section("<!-- ============ FAQ", "</main>")
lightbox = section('<div class="lb" id="lightbox"', '<script src="vendor/three.min.js">')

# ---------- fix internal links inside sections ----------
hero = hero.replace('href="#xcampaign"', 'href="xcampaign.html"')
hero = hero.replace('href="#collection"', 'href="collection.html"')
xcampaign = xcampaign.replace('href="#whitelist"', 'href="whitelist.html"')
# FAQ "Whitelist Checker above" -> link to the whitelist page (no longer above it)
faq = faq.replace(
    "Paste your address in the Whitelist Checker above to see how many you earn.",
    'Paste your address in the <a href="whitelist.html" style="color:var(--gold)">Whitelist Checker</a> to see how many you earn.',
)

NAV = """<header>
  <div class="wrap nav">
    <a class="brand" href="index.html">THALVORIX <span>GEODE</span></a>
    <nav class="nav-links">
      <a href="collection.html">Collection</a>
      <a href="how.html">How it works</a>
      <a href="whitelist.html">Whitelist</a>
      <a href="faq.html">FAQ</a>
    </nav>
    <a class="btn small" href="xcampaign.html">X Campaign</a>
  </div>
</header>"""

FOOTER = """<footer>
  <div class="wrap foot">
    <div><b>THALVORIX GEODE</b><br>7,777 Bitcoin RGB UDA geode stones.<br>Public face. Private face.</div>
    <div><b>Links</b><br><a href="xcampaign.html">X Campaign</a><br><a href="collection.html">Collection</a><br><a href="faq.html">FAQ</a></div>
    <div><b>Supply</b><br>7,777 total &middot; 277 reserve</div>
  </div>
</footer>"""

def page(title, body_html, scripts=""):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<meta name="description" content="THALVORIX GEODE — 7,777 realistic geode stones as Bitcoin RGB UDAs on SatSea. Every stone hides a crystal world inside. Public face, private crystal face.">
<link rel="stylesheet" href="styles.css">
</head>
<body>
{NAV}

<main>
{body_html}</main>

{FOOTER}

{scripts}</body>
</html>
"""

pages = {
    "index.html": page(
        "THALVORIX GEODE — 7,777 Bitcoin RGB UDA Geode Stones",
        hero,
    ),
    "collection.html": page(
        "Collection — THALVORIX GEODE",
        collection,
        lightbox
        + '<script src="vendor/three.min.js"></script>\n'
        + '<script src="split3d.js"></script>\n'
        + '<script src="js/gallery.js"></script>\n',
    ),
    "how.html": page("How It Works — THALVORIX GEODE", how),
    "whitelist.html": page(
        "Whitelist Checker — THALVORIX GEODE",
        whitelist,
        '<script src="js/checker.js"></script>\n',
    ),
    "xcampaign.html": page("X Campaign — THALVORIX GEODE", xcampaign),
    "faq.html": page("FAQ — THALVORIX GEODE", faq),
}

for name, content in pages.items():
    (SITE / name).write_text(content, encoding="utf-8")
    print("wrote", name, len(content), "bytes")

print("styles.css", len(css), "bytes; gallery.js", len(gallery_js),
      "bytes; checker.js", len(checker_js), "bytes")
