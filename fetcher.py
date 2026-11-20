
import subprocess, hashlib, os, re, html, json

CACHE = os.path.join(os.environ.get("TMPDIR","."), "webcache")
os.makedirs(CACHE, exist_ok=True)

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

def _raw(url):
    h = hashlib.sha1(url.encode()).hexdigest()[:16]
    p = os.path.join(CACHE, h + ".html")
    if not os.path.exists(p) or os.path.getsize(p) < 200:
        r = subprocess.run(["curl","-sS","-L","-m","45","-A",UA,url,"-o",p],
                           capture_output=True, text=True)
    return p

def text(url):
    p = _raw(url)
    with open(p, encoding="utf-8", errors="ignore") as f:
        s = f.read()
    s = re.sub(r"<script[^>]*>.*?</script>", " ", s, flags=re.S|re.I)
    s = re.sub(r"<style[^>]*>.*?</style>", " ", s, flags=re.S|re.I)
    s = re.sub(r"<!--.*?-->", " ", s, flags=re.S)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n\s*\n+", "\n", s)
    return s.strip()

def find(url, *needles, ctx=0):
    t = text(url)
    out = []
    for n in needles:
        for m in re.finditer(re.escape(n), t, flags=re.I):
            a = max(0, m.start()-ctx); b = min(len(t), m.end()+ctx)
            out.append(t[a:b])
        if not out:
            out.append("(NOT FOUND: %r)" % n)
    return "\n---\n".join(out)
