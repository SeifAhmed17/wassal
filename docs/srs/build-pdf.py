"""Makes docs/SRS.pdf from docs/SRS.md: the markdown becomes an HTML page, and Chrome (or Edge) prints it.

Run from anywhere:  py docs/srs/build-pdf.py
Needs the markdown package once:  py -m pip install --user markdown
"""
import pathlib
import subprocess
import tempfile

import markdown

DOCS = pathlib.Path(__file__).resolve().parents[1]  # the docs folder, where SRS.md lives
BROWSERS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]

CSS = """
@page {
  size: A4;
  margin: 16mm 17mm 18mm;
  @bottom-left { content: "Wassal · Software Requirements Specification · v2.0"; font: 8pt 'Segoe UI', sans-serif; color: #6b7280; }
  @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt 'Segoe UI', sans-serif; color: #6b7280; }
}
body { font: 10pt/1.5 'Segoe UI', Inter, Arial, sans-serif; color: #1f2937; }
h1 { font-size: 22pt; margin: 0 0 4pt; color: #115e59; }
h1 + p { color: #4b5563; margin-top: 0; }
h2 { font-size: 15pt; color: #115e59; border-bottom: 1.5pt solid #99f6e4; padding-bottom: 3pt; margin: 18pt 0 8pt; break-after: avoid; }
h3 { font-size: 11.5pt; margin: 12pt 0 4pt; break-after: avoid; }
p, li { orphans: 3; widows: 3; }
ul, ol { padding-left: 18pt; margin: 4pt 0 8pt; }
li { margin: 2pt 0; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 9pt; }
th, td { border: 0.75pt solid #d1d5db; padding: 4pt 6pt; text-align: left; vertical-align: top; }
th { background: #f0fdfa; color: #115e59; }
tr { break-inside: avoid; }
code { font: 8.5pt Consolas, monospace; background: #f3f4f6; padding: 0 2pt; border-radius: 2pt; }
pre { background: #f3f4f6; padding: 6pt 8pt; border-radius: 4pt; white-space: pre-wrap; break-inside: avoid; }
pre code { padding: 0; }
p:has(> img) { text-align: center; margin: 4pt 0 8pt; break-inside: avoid; }
img { width: 100%; max-width: 165mm; }
strong { color: #111827; }
"""


def main() -> None:
    text = (DOCS / "SRS.md").read_text(encoding="utf-8")
    body = markdown.markdown(text, extensions=["tables", "fenced_code", "sane_lists"])
    page = (
        f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">'
        f'<base href="{DOCS.as_uri()}/"><title>Wassal — Software Requirements Specification</title>'
        f"<style>{CSS}</style></head><body>{body}</body></html>"
    )
    browser = next((b for b in BROWSERS if pathlib.Path(b).exists()), None)
    if browser is None:
        raise SystemExit("Chrome or Edge is needed to print the PDF.")

    with tempfile.TemporaryDirectory() as tmp:
        html = pathlib.Path(tmp) / "srs.html"
        html.write_text(page, encoding="utf-8")
        subprocess.run(
            [browser, "--headless", "--disable-gpu", "--no-pdf-header-footer",
             f"--user-data-dir={tmp}", f"--print-to-pdf={DOCS / 'SRS.pdf'}", html.as_uri()],
            check=True, capture_output=True,
        )
    print("Wrote", DOCS / "SRS.pdf")


if __name__ == "__main__":
    main()
