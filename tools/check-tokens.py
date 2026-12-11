"""Design rule A2 (#170): FAIL when a page or component hard-codes a colour, a font size,
a font or any numeric screen breakpoint (@media width, matchMedia, innerWidth compare) outside the theme file shared/tokens.css.

Checked: every .css, .html and .js file under shared/, features/ and the root index.html
(tools/ test pages are not product code). Comments are stripped first, so decision
numbers like "#137" are never counted; in .html only <style> blocks and style="" count.
Prints "FAIL file:line rule: text" per finding, or one "PASS" line. Exit 1 on any FAIL."""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THEME = os.path.join("shared", "tokens.css")
NAMED = r"(?:black|white|red|green|blue|yellow|orange|purple|grey|gray|pink|brown|navy|teal|silver|maroon|olive|lime|aqua|fuchsia|cyan|magenta)"
COLOR_PROPS = r"(?:color|background|background-color|border|border-color|border-top|border-bottom|border-left|border-right|outline|fill|stroke|box-shadow|text-shadow)"
RULES = [
    ("raw hex colour", re.compile(r"(?:[:\s,(]|^)#[0-9a-fA-F]{3,8}\b(?![\w-])")),
    ("raw rgb()/hsl() colour", re.compile(r"\b(?:rgba?|hsla?)\(\s*\d")),
    ("named colour", re.compile(r"\b" + COLOR_PROPS + r"\s*:\s*[^;\"'{}]*\b" + NAMED + r"\b", re.I)),
    ("fixed font-size", re.compile(r"font-size\s*:\s*[\d.]+\s*(?:px|rem|em|pt)\b", re.I)),
    ("fixed font", re.compile(r"font-family\s*:\s*(?!var\(|inherit)[\"'\w]", re.I)),
    ("breakpoint outside the theme", re.compile(r"@media[^{]*(?:min|max)-(?:width|height)\s*:\s*[\d.]|matchMedia\([^)]*\d|mappWide\(\d|innerWidth\s*[<>]=?\s*\d{3,4}\b")),   # #171: no number in any @media
]
JS_HEX = re.compile(r"[\"':\s]#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?[\"';]")


def keep_lines(m):
    return "\n" * m.group(0).count("\n")


def prepare(text, ext):
    text = re.sub(r"/\*.*?\*/", keep_lines, text, flags=re.S)
    if ext == ".html":
        text = re.sub(r"<!--.*?-->", keep_lines, text, flags=re.S)
        lines = text.split("\n")
        out = [" ".join(re.findall(r"style\s*=\s*\"[^\"]*\"|style\s*=\s*'[^']*'", l)) for l in lines]
        for m in re.finditer(r"<style[^>]*>(.*?)</style>", text, re.S):
            start = text[:m.start(1)].count("\n")
            for k, l in enumerate(m.group(1).split("\n")):
                out[start + k] += " " + l
        text = "\n".join(out)
    if ext == ".js":
        text = re.sub(r"(?<![:\\\"'])//[^\n]*", "", text)
    return text


def scan(rel, text, ext):
    found = []
    for n, line in enumerate(text.split("\n"), 1):
        for name, rx in RULES:
            if ext == ".js" and name == "raw hex colour":
                rx = JS_HEX   # in JS only a quoted colour value counts ("#addBtn" ids never do)
            if rx.search(line):
                found.append("FAIL %s:%d %s: %s" % (rel.replace(os.sep, "/"), n, name, line.strip()[:110]))
    return found


def main():
    files = [os.path.join(ROOT, "index.html")]
    for top in ("shared", "features"):
        for d, _, fs in os.walk(os.path.join(ROOT, top)):
            files += [os.path.join(d, f) for f in fs if f.endswith((".css", ".html", ".js"))]
    fails, n = [], 0
    for p in sorted(files):
        rel = os.path.relpath(p, ROOT)
        if rel == THEME:
            continue
        n += 1
        ext = os.path.splitext(p)[1]
        fails += scan(rel, prepare(open(p, encoding="utf-8").read(), ext), ext)
    for f in fails:
        print(f)
    if not fails:
        print("PASS %d files: no hard-coded colour, font size, font or breakpoint outside shared/tokens.css" % n)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
