"""Tiny local accessibility scanner API. Uses only Python's standard library."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from html.parser import HTMLParser
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import ipaddress
import json
import socket


class AuditParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.issues = []
        self.stack = []
        self.labels = set()
        self.inputs = []
        self.title = ""
        self.in_title = False
        self.images = 0
        self.contrast_checked = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        style = dict((part.split(":", 1)[0].strip().lower(), part.split(":", 1)[1].strip()) for part in a.get("style", "").split(";") if ":" in part)
        fg, bg = color(style.get("color")), color(style.get("background-color") or a.get("bgcolor"))
        if fg and bg:
            self.contrast_checked += 1
            ratio = contrast(fg, bg)
            if ratio < 4.5:
                self.add("Text contrast may be too low", "serious" if ratio < 3 else "moderate", f"This inline text and background combination has an estimated contrast ratio of {ratio:.1f}:1. Normal text generally needs 4.5:1 to stay readable for more people.", tag, a, "1.4.3 Contrast (Minimum)", "Choose a darker text color or a lighter background, then check the final rendered colors.")
        if tag == "title": self.in_title = True
        if tag == "label":
            if a.get("for"): self.labels.add(a["for"])
            self.stack.append({"tag": "label", "text": "", "for": a.get("for")})
        if tag == "img":
            self.images += 1
            if "alt" not in a or not a.get("alt", "").strip():
                self.add("Images need text alternatives", "critical", "Images without useful alternative text are invisible to people using screen readers. Add a concise description, or alt=\"\" when the image is decorative.", tag, a, "1.1.1 Non-text Content", "Add an alt attribute that describes the image's purpose.")
        if tag in ("input", "select", "textarea") and not (tag == "input" and a.get("type", "text") in ("hidden", "submit", "button", "reset", "image")):
            self.inputs.append((tag, a))
            if any(item["tag"] == "label" for item in self.stack): return
            if a.get("id") and a["id"] in self.labels: return
            if a.get("aria-label") or a.get("aria-labelledby") or a.get("title"): return
            self.add("Form field has no accessible name", "serious", "People who use screen readers need a name that explains what to enter. Connect a visible label with for/id, or add an aria-label.", tag, a, "4.1.2 Name, Role, Value", "Add a <label for=\"field-id\"> and match it to the field's id.")
        if tag == "button" and a.get("aria-label") == "":
            self.add("Button has an empty label", "serious", "Give the button a name that describes its action.", tag, a, "4.1.2 Name, Role, Value", "Add visible text or a descriptive aria-label.")
        if tag == "a" and a.get("href") == "#":
            self.add("Link destination is unclear", "moderate", "This link points nowhere. Give it a meaningful destination or use a button for an action.", tag, a, "2.4.4 Link Purpose", "Use a real href or replace the link with a button.")
        if tag == "html" and a.get("lang") is None:
            self.add("Page language is missing", "moderate", "Screen readers use the page language to pronounce content. Set the document language on the html element.", tag, a, "3.1.1 Language of Page", "Add lang=\"en\" (or the page's primary language) to <html>.")

    def handle_endtag(self, tag):
        if tag == "title": self.in_title = False
        if tag == "label":
            for item in reversed(self.stack):
                if item["tag"] == "label":
                    self.stack.remove(item)
                    if item["text"].strip() and item["for"] is None:
                        # Wrapped controls are recognized in post-processing by their own markup only approximately.
                        pass
                    break

    def handle_data(self, data):
        if self.in_title: self.title += data
        for item in self.stack:
            if item["tag"] == "label": item["text"] += data

    def add(self, title, severity, description, tag, attrs, wcag, fix):
        attr_text = " ".join(f'{k}="{v}"' for k, v in list(attrs.items())[:4])
        snippet = f"<{tag}{(' ' + attr_text) if attr_text else ''}>"
        self.issues.append({"title": title, "severity": severity, "description": description, "snippet": snippet, "wcag": wcag, "fix": fix})


def color(value):
    if not value: return None
    value = value.strip().lower()
    names = {"black": "#000000", "white": "#ffffff", "red": "#ff0000", "blue": "#0000ff", "green": "#008000", "gray": "#808080", "grey": "#808080"}
    value = names.get(value, value)
    if value.startswith("#") and len(value) in (4, 5, 7, 9):
        hx = value[1:]
        if len(hx) in (3, 4): hx = "".join(ch * 2 for ch in hx[:3])
        try: return tuple(int(hx[i:i+2], 16) for i in (0, 2, 4))
        except ValueError: return None
    m = __import__("re").fullmatch(r"rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*[\d.]+)?\s*\)", value)
    return tuple(map(int, m.groups())) if m else None


def contrast(fg, bg):
    def luminance(rgb):
        vals = [c / 255 for c in rgb]
        vals = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in vals]
        return .2126 * vals[0] + .7152 * vals[1] + .0722 * vals[2]
    light, dark = sorted((luminance(fg), luminance(bg)), reverse=True)
    return (light + .05) / (dark + .05)


class Handler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/api/scan": return self.send_error(404)
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            url = body.get("url", "").strip()
            parsed = urlparse(url)
            if parsed.scheme not in ("http", "https") or not parsed.hostname: raise ValueError("Enter a complete http:// or https:// address.")
            for info in socket.getaddrinfo(parsed.hostname, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM):
                if not ipaddress.ip_address(info[4][0]).is_global: raise ValueError("For safety, scans are limited to publicly reachable websites.")
            req = Request(url, headers={"User-Agent": "A11yScout/1.0 (local accessibility audit)"})
            with urlopen(req, timeout=15) as response:
                if response.status >= 400: raise ValueError(f"The site returned HTTP {response.status}.")
                html = response.read(2_500_000).decode(response.headers.get_content_charset() or "utf-8", errors="replace")
                final_url = response.geturl()
            parser = AuditParser(); parser.feed(html)
            payload = {"url": final_url, "title": parser.title.strip() or parsed.hostname, "scannedAt": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(), "issues": parser.issues, "stats": {"images": parser.images, "fields": len(parser.inputs), "contrast": parser.contrast_checked}}
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.end_headers(); self.wfile.write(json.dumps(payload).encode())
        except Exception as e:
            self.send_response(400); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(json.dumps({"error": str(e)}).encode())

    def log_message(self, *_): pass


if __name__ == "__main__":
    print("A11yScout is ready at http://localhost:8000")
    ThreadingHTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
