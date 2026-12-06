import pathlib

d = pathlib.Path(r"C:\Users\32131\.doubao\chats\2026-12-06\new-chat\photo-site")
html = (d / "index.html").read_text(encoding="utf-8")
css = (d / "style.css").read_text(encoding="utf-8")
js = (d / "script.js").read_text(encoding="utf-8")

html = html.replace('<link rel="stylesheet" href="style.css">', "<style>\n" + css + "\n</style>")
html = html.replace('<script src="script.js"></script>', "<script>\n" + js + "\n</script>")

m = {
    "images/blossom.jpg": "https://aka.doubaocdn.com/s/ZcaUvvh2cC",
    "images/ferris.jpg": "https://aka.doubaocdn.com/s/kjTh772D93",
    "images/flower.jpg": "https://aka.doubaocdn.com/s/Rlua5IpZmb",
    "images/dragonfly.jpg": "https://aka.doubaocdn.com/s/UPoPM53pEY",
    "images/riverside.jpg": "https://aka.doubaocdn.com/s/5ytv63FGJN",
    "images/geese.jpg": "https://aka.doubaocdn.com/s/xguM289dBp",
}
for k, v in m.items():
    html = html.replace(k, v)

(d / "preview.html").write_text(html, encoding="utf-8")
print("size:", (d / "preview.html").stat().st_size)
print("left relative img refs:", html.count("images/"))