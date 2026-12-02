#!/usr/bin/env python3
"""Import WordPress REST API exports of ageno.pl into src/data/ageno/*.json.

Usage: python3 scripts/import-ageno-content.py <pages-raw.json> <posts-raw.json> <uncode-blocks-raw.json>

The third file is the public WordPress list of Uncode blocks (wp/v2/uncodeblock):
[uncode_block id=N] shortcodes are replaced with the block's rendered content.

Cleaning (only what collides with the Blanc layout):
- removes <style> and <script> blocks and WordPress block comments (<!-- wp:... -->),
- replaces [uncode_block id=N] with the rendered content of that block,
- removes the remaining Visual Composer shortcode tags ([vc_row] ...) and keeps their inner text; a page whose only content was such blocks gets an
  explicit note instead of an empty article,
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
# Shortcody WordPress (np. [vc_row], [uncode_block id="2499"]): tylko nazwy małymi literami,
# żeby nie ruszać zwykłego tekstu w nawiasach, np. [PRZYKŁADY].
SHORTCODE = r'\[/?[a-z_][a-z0-9_-]*(?:\s[^\]]*)?\]'
STATS = {'shortcodes_removed': 0, 'blocks_resolved': 0, 'blocks_missing': 0}
EMPTY_NOTE = ('<p>Treść tej strony nie została przeniesiona: w eksporcie WordPress była zapisana '
              'wyłącznie w blokach Visual Composer/Uncode (identyfikatory bloków bez treści).</p>')


def visible_text(markup):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', markup))).strip()


def finish(markup):
    if not visible_text(markup):
        return EMPTY_NOTE
    return markup


UNCODE_BLOCK = r'\[uncode_block\s+id=(?:&#\d+;|[^\d\]]*)(\d+)[^\]]*\]'
BLOCKS = {}


def resolve_blocks(markup, depth=0):
    def repl(match):
        block = BLOCKS.get(match.group(1))
        STATS['blocks_resolved'] += 1 if block else 0
        if block is None or depth >= 3:
            STATS['blocks_missing'] += 1
            return ''
        return resolve_blocks(block['content']['rendered'], depth + 1)
    return re.sub(UNCODE_BLOCK, repl, markup)


def clean(markup, page_map, post_map):
    # Bloki najpierw, żeby ich <style>/<script> też zostały usunięte.
    markup = resolve_blocks(markup)
    markup = re.sub(r'<style\b[^>]*>.*?</style>', '', markup, flags=re.S | re.I)
    markup = re.sub(r'<script\b[^>]*>.*?</script>', '', markup, flags=re.S | re.I)
    markup = re.sub(r'<!--\s*/?wp:.*?-->', '', markup, flags=re.S)
    markup, dropped = re.subn(SHORTCODE, '', markup)
    STATS['shortcodes_removed'] += dropped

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
    if len(sys.argv) > 3:
        with open(sys.argv[3], encoding='utf-8') as f:
            BLOCKS.update({str(b['id']): b for b in json.load(f)})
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
            'html': finish(clean(p['content']['rendered'], page_map, post_map)),
        })
    out_posts = []
    for p in sorted(posts, key=lambda x: x['date'], reverse=True):
        out_posts.append({
            'slug': p['slug'],
            'date': p['date'][:10],
            'title': text(p['title']['rendered']),
            'excerpt': text(p['excerpt']['rendered']),
            'html': finish(clean(p['content']['rendered'], page_map, post_map)),
        })

    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'pages.json'), 'w', encoding='utf-8') as f:
        json.dump(out_pages, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, 'posts.json'), 'w', encoding='utf-8') as f:
        json.dump(out_posts, f, ensure_ascii=False, indent=1)
    empty = [p['slug'] for p in out_pages if p['html'] == EMPTY_NOTE]
    print(f"pages={len(out_pages)} posts={len(out_posts)} shortcodes_removed={STATS['shortcodes_removed']} "
          f"blocks_resolved={STATS['blocks_resolved']} blocks_missing={STATS['blocks_missing']} "
          f"empty_pages={empty} -> {os.path.normpath(OUT)}")


if __name__ == '__main__':
    main()
