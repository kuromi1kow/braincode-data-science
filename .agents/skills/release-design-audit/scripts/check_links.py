"""Check files and HTML fragment targets reachable from a static site's entry page."""

import argparse
from collections import deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.references = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a" and "name" in attrs:
            self.ids.add(attrs["name"])
        for key in ("href", "src", "data-moved-to"):
            if attrs.get(key):
                self.references.append(attrs[key])


def inspect(root):
    entry = root / "index.html"
    queue = deque([entry])
    pages = {}
    fragments = []
    errors = []
    count = 0
    while queue:
        current = queue.popleft()
        if current in pages:
            continue
        page = pages[current] = Page(current)
        for ref in page.references:
            url = urlsplit(ref)
            if url.scheme or url.netloc:
                continue
            path = unquote(url.path)
            if path.startswith("/"):
                target = root / path.lstrip("/")
            else:
                target = current.parent / path if path else current
            target = target.resolve()
            if target.is_dir():
                target = target / "index.html"
            count += 1
            if not target.is_relative_to(root) or not target.is_file():
                errors.append((current.relative_to(root), ref))
                continue
            if target.suffix.lower() in {".htm", ".html"}:
                queue.append(target)
                if url.fragment:
                    fragments.append((current, ref, target, unquote(url.fragment)))
    for current, ref, target, fragment in fragments:
        if fragment not in pages[target].ids and fragment.lower() != "top":
            errors.append((current.relative_to(root), ref))
    for path in sorted(pages):
        print(path.relative_to(root))
    for page, ref in errors:
        print(f"Unresolved in {page}: {ref}")
    print(f"{len(pages)} pages, {count} local references, {len(fragments)} fragments, {len(errors)} unresolved")
    return bool(errors)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    raise SystemExit(inspect(parser.parse_args().root.resolve()))
