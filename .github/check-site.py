#!/usr/bin/env python3
"""Check the pages of a build of the site: .github/check-site.py public

The documentation pages are not articles: their dates are in the sitemap only, and their Open Graph type is
`website`, which themes and Hugo's own templates do not give them. Each page also needs a description, and
a title that no other page has. Its structured data (JSON-LD) must parse, and the version of the software on
the home page, when there is one, is a release number. Exits with 1 when a page fails.
"""

import json
import pathlib
import re
import sys
from html.parser import HTMLParser


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.title = None
        self.meta = {}  # name, property or http-equiv, in lower case -> contents
        self.itemprops = set()
        self.structured_data = ''
        self.structured_blocks = []  # the text of each JSON-LD script
        self._in = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = {name: value or '' for name, value in attrs}
        self._in = tag
        if 'itemprop' in attrs:
            self.itemprops.add(attrs['itemprop'])
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self._in = 'ld+json'
            self.structured_blocks.append('')
        if tag == 'meta':
            for key in ('name', 'property', 'http-equiv'):
                if key in attrs:
                    self.meta.setdefault(attrs[key].lower(), []).append(attrs.get('content', '').strip())

    def handle_data(self, data):
        if self._in == 'title' and self.title is None:
            self.title = data.strip()
        if self._in == 'ld+json':
            self.structured_data += data
            self.structured_blocks[-1] += data

    def handle_endtag(self, tag):
        self._in = None


def graph(page):
    """The nodes of the page's JSON-LD, or a problem for each block that does not parse."""
    nodes, found = [], []
    for block in page.structured_blocks:
        try:
            data = json.loads(block)
        except ValueError as error:
            found.append(f'has structured data that does not parse: {error}')
            continue
        nodes.extend(data.get('@graph', [data]) if isinstance(data, dict) else data)
    return nodes, found


def problems(page, home=False):
    og_type = page.meta.get('og:type')
    if og_type != ['website']:
        yield f'og:type is {og_type}, not "website" once'
    for name in sorted(page.meta):
        if name.startswith('article:'):
            yield f'has the tag {name}'
    for name in sorted(page.itemprops):
        if name.startswith('date'):
            yield f'has a date, itemprop {name}'
    for found in re.findall(r'"date\w+"|"\w*Article"|"BlogPosting"', page.structured_data):
        yield f'has {found} in its structured data'
    if not page.title:
        yield 'has no title'
    if not any(page.meta.get('description', [])):
        yield 'has no description'
    if any('noindex' in content for content in page.meta.get('robots', [])):
        yield 'is closed to search engines (noindex)'
    nodes, found = graph(page)
    yield from found
    if home:
        # Written only when the site is built from a release tag (layouts/_partials/schema.html).
        for node in nodes:
            version = node.get('softwareVersion')
            if version is not None and not re.fullmatch(r'\d+\.\d+\.\d+', str(version)):
                yield f'gives softwareVersion {version!r}, not a release number'


def main(root):
    failed = False
    titles = {}
    for file in sorted(root.rglob('*.html')):
        page = Page(file.read_text(encoding='utf-8'))
        # Neither the page for an unknown address nor the ones that lead to a new address.
        if file == root / '404.html' or 'refresh' in page.meta:
            continue
        name = file.relative_to(root)
        found = list(problems(page, home=file == root / 'index.html'))
        if page.title and page.title in titles:
            found.append(f'has the title of {titles[page.title]}: {page.title}')
        titles.setdefault(page.title, name)
        for problem in found:
            failed = True
            print(f'{name}: {problem}')
    if not titles:
        sys.exit(f'no page in {root}')
    if failed:
        sys.exit(1)
    print(f'{len(titles)} pages checked')


main(pathlib.Path(sys.argv[1]))
