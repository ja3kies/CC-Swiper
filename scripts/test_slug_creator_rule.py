"""Test that cc-page is only added by filename slug match if creator name appears in URL."""

import json
import re
from pathlib import Path
from urllib.parse import urlparse


def url_slug(url):
    """Extract the last path segment from a URL as the slug."""
    parts = [p for p in urlparse(str(url or '')).path.split('/') if p]
    return parts[-1] if parts else ''


def creator_in_page_url(record, page_url):
    """Check if the record's creator name appears in the page URL."""
    # Get creator from record links (creator-profile or creator-downloads)
    creator = None
    for link in record.get('links', []):
        if link.get('kind') in ('creator-profile', 'creator-downloads'):
            creator = link.get('url', '')
            break
    if creator and page_url:
        return creator.lower() in page_url.lower()
    return False


def test_slug_only_if_creator_in_url():
    """Vrai si aucune fiche ne reçoit de cc-page par slug sans que le créateur
    apparaisse dans l'URL de la page. Doit échouer s'il y a des faux positifs."""
    ASSETS = Path('scripts').resolve().parents[1] / 'assets'
    SCRIPTS = Path('scripts').resolve()

    # Load all records
    records = []
    for path in sorted(ASSETS.glob('catalogue-*.ndjson')):
        for line in path.read_text(encoding='utf-8').splitlines():
            line = line.strip()
            if line:
                records.append(json.loads(line))

    # Load existing cc-page URLs from cc-pages files
    page_urls = set()
    for pfile in ['cc-pages-found.json', 'cc-pages.json']:
        fp = SCRIPTS / pfile
        if fp.exists():
            for entry in json.loads(fp.read_text(encoding='utf-8')):
                if entry.get('url'):
                    page_urls.add(entry['url'])

    # Also add from catalogue cc-page links
    for record in records:
        for link in record.get('links', []):
            if link.get('kind') == 'cc-page' and link.get('url'):
                page_urls.add(link['url'])

    # Build slug -> [record ids] map for records WITHOUT cc-page
    no_page = [r for r in records if not any(l.get('kind') == 'cc-page' for l in r.get('links', []))]
    slug_to_records = {}
    for r in no_page:
        fname = r['filename']
        # Extract slug from filename (remove extension, creator prefix, etc.)
        name = fname.replace('.package', '').replace('.ts4script', '')
        name = name.split('] - ')[-1] if '] - ' in name else name
        name = name.split('] ')[-1] if '] ' in name else name
        name = re.sub(r'^\[.*?\]\s*', '', name)
        name = re.sub(r'^【[^】]+】\s*', '', name)
        # Get potential slug tokens
        tokens = [t for t in name.split('_') + name.split('-') + name.split(' ') if t]
        for token in tokens:
            token_slug = url_slug(token)
            if len(token_slug) >= 4:
                if token_slug not in slug_to_records:
                    slug_to_records[token_slug] = []
                slug_to_records[token_slug].append(r['id'])

    # Check: for each slug-matched record without cc-page,
    # the creator must appear in the matching page URL
    import re
    failures = []
    for slug, ids in slug_to_records.items():
        # Find the matching page URL for this slug
        matching_pages = []
        for url in page_urls:
            if url_slug(url) == slug:
                matching_pages.append(url)

        for rec_id in ids:
            # Find the record
            record = None
            for r in records:
                if r['id'] == rec_id:
                    record = r
                    break
            if record is None:
                continue

            # Find which page URL was matched for this record
            # by checking filename slug against page slugs
            fname = record['filename']
            name = fname.replace('.package', '').replace('.ts4script', '')
            name = name.split('] - ')[-1] if '] - ' in name else name
            name = name.split('] ')[-1] if '] ' in name else name
            name = re.sub(r'^\[.*?\]\s*', '', name)
            name = re.sub(r'^【[^】]+】\s*', '', name)

            # Check each matching page
            for page_url in matching_pages:
                if not creator_in_page_url(record, page_url):
                    # This record got a page by slug without creator in URL = failure
                    failures.append({
                        'record_id': rec_id,
                        'filename': record['filename'],
                        'creator': record.get('creator', ''),
                        'page_url': page_url,
                        'issue': 'Creator name not in page URL but page was assigned by slug'
                    })

    if failures:
        print(f'FAILURES ({len(failures)}):')
        for f in failures[:10]:
            print(f"  Record {f['record_id']}: {f['filename']}")
            print(f"    Creator: {f['creator']}")
            print(f"    Page URL: {f['page_url']}")
            print(f"    ISSUE: {f['issue']}")
        return False
    else:
        print('PASS: All cc-page assignments by slug have creator name in page URL')
        return True


if __name__ == '__main__':
    import sys
    success = test_slug_only_if_creator_in_url()
    sys.exit(0 if success else 1)