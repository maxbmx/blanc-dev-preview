#!/usr/bin/env python3
"""Import WordPress REST API exports of ageno.pl into src/data/ageno/*.json.

Usage: python3 scripts/import-ageno-content.py <pages-raw.json> <posts-raw.json>

Cleaning (only what collides with the Blanc layout):
- removes <style> and <script> blocks and WordPress block comments (<!-- wp:... -->),
- rewrites absolute ageno.pl links to known pages/posts to staging routes,
- decodes HTML entities in titles and excerpts (they are rendered as text).
Body HTML is otherwise kept verbatim.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'ageno')
HOME = 'strona-glowna'


def clean(markup, page_map, post_map):
    markup = re.sub(r'<style\b[^>]*>.*?</style>', '', markup, flags=re.S | re.I)
    markup = re.sub(r'<script\b[^>]*>.*?</script>', '', markup, flags=re.S | re.I)
    markup = re.sub(r'<!--\s*/?wp:.*?-->', '', markup, flags=re.S)

    def rewrite(match):
        path = match.group(1).strip('/')
        if path == '':
            return 'href="/ageno/"'
        if path in post_map:
            return f'href="/ageno/blog/{path}/"'
        if path in page_map:
            return f'href="/ageno/{path}/"'
        return match.group(0)

    return re.sub(r'href="https?://(?:www\.)?ageno\.pl/?([^"#?]*)[^"]*"', rewrite, markup)


def text(value):
    return html.unescape(re.sub(r'<[^>]+>', '', value or '')).strip()


def main():
    pages_raw, posts_raw = sys.argv[1], sys.argv[2]
    with open(pages_raw, encoding='utf-8') as f:
        pages = json.load(f)
    with open(posts_raw, encoding='utf-8') as f:
        posts = json.load(f)

    page_map = {p['slug'] for p in pages if p['slug'] != HOME}
    post_map = {p['slug'] for p in posts}

    out_pages = []
    for p in pages:
        out_pages.append({
            'slug': p['slug'],
            'title': text(p['title']['rendered']),
            'html': clean(p['content']['rendered'], page_map, post_map),
        })
    out_posts = []
    for p in sorted(posts, key=lambda x: x['date'], reverse=True):
        out_posts.append({
            'slug': p['slug'],
            'date': p['date'][:10],
            'title': text(p['title']['rendered']),
            'excerpt': text(p['excerpt']['rendered']),
            'html': clean(p['content']['rendered'], page_map, post_map),
        })

    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'pages.json'), 'w', encoding='utf-8') as f:
        json.dump(out_pages, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, 'posts.json'), 'w', encoding='utf-8') as f:
        json.dump(out_posts, f, ensure_ascii=False, indent=1)
    print(f'pages={len(out_pages)} posts={len(out_posts)} -> {os.path.normpath(OUT)}')


if __name__ == '__main__':
    main()
