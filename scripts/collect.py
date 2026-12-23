"""Re-create a pinned release. Network access is optional with --cache."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def read_source(item, cache):
    if cache:
        content = (cache / item['file']).read_bytes()
    else:
        with urllib.request.urlopen(item['url'], timeout=90) as response:
            content = response.read(50_000_000)
    if hashlib.sha256(content).hexdigest() != item['sha256']:
        raise ValueError(f"Changed source. Review the edition and checksum for {item['url']}")
    return content


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'sources.json').read_text())
    items = manifest['sources']
    results = prepare(items, args.cache)
    results['edition'] = manifest['edition']
    args.output.write_text(json.dumps(results, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')


# Select organizations conservatively. Unclassified rows stay in the original PDF.
ORG = re.compile(r"\b(INC|INCORPORATED|LTD|LIMITED|LLP|CORP|CORPORATION|ASSOCIATION|SOCIETY|COOPERATIVE|UNION|UNIVERSITY|AUTHORITY|MUNICIPALITY|CITY OF|DISTRICT OF|PROVINCE OF|MINISTRY OF|FOUNDATION|PARTNERSHIP|COLLEGE|SCHOOL DISTRICT|LP|LLC|COUNCIL|GOVERNMENT|VANCOUVER REGIONAL DISTRICT|BC HYDRO|MICROSOFT LICENSING|COMPANY|CREDIT UNION|BANK OF|FRASER HEALTH|FRASER VALLEY REGIONAL LIBRARY|GREATER VANCOUVER WATER DISTRICT)\b", re.I)


def prepare(items, cache):
    import subprocess
    results, documents = [], []
    for index, item in enumerate(items):
        data = read_source(item, cache)
        pages = subprocess.run(['pdftotext', '-layout', '-', '-'], input=data,
                               stdout=subprocess.PIPE, check=True).stdout.decode().split('\f')
        first, last = item['pages']
        extracted = []
        for page in range(first, last + 1):
            body = pages[page-1]
            marker = 'SCHEDULE OF PAYMENTS FOR PROVISION' if item['city']=='Surrey' else 'Schedule of Suppliers of Goods and Services'
            if marker not in body:
                raise ValueError(f'Unexpected page {page}')
            body = re.split(r'Consolidated Total Paid|VENDOR ACCOUNTS >', body)[0]
            for line in body.splitlines():
                m = re.fullmatch(r'\s*(.+?)\s+\$?\s*([0-9,]+,\d{3})\s*',line)
                if m:
                    amount = int(m[2].replace(',',''))
                    if amount <= 25000:
                        raise ValueError('Unexpected threshold')
                    extracted.append([index, page, ' '.join(m[1].split()), amount])
        delta = sum(r[3] for r in extracted) - item['subtotal']
        if len(extracted) != item['count'] or abs(delta)>25 or f"{item['subtotal']:,}" not in pages[last-1]:
            raise ValueError(f"Reconcile {item['file']} before publication")
        selected = [r for r in extracted if ORG.search(r[2])]
        results.extend(selected)
        documents.append(dict(city=item['city'], year=item['year'], url=item['url'], subtotal=item['subtotal'],
                              count=len(extracted), shown=len(selected), delta=delta, page=last))
    return dict(rows=results, documents=documents)


if __name__ == '__main__':
    main()
