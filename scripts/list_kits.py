"""Detect and list kits from the catalogue.

A kit = multiple records sharing the same (creator, cc-page URL) pair.

Produces:
- List of kits with creator, page URL, number of packages
- Which previously-"no-page" records are now kit-covered
- List of doubtful cases (could not be proven as kit)
"""

import json
import re
from pathlib import Path
from collections import defaultdict

ROOT = Path("scripts").resolve().parents[1]
ASSETS = ROOT / "assets"

# ── Helpers ──────────────────────────────────────────────────────────────

def strip_accents(value):
    """Remove accents from a string."""
    import unicodedata
    return "".join(ch for ch in unicodedata.normalize("NFKD", str(value or "")) if not unicodedata.combining(ch))


def has_cc_page(record):
    """Check if record has a cc-page link."""
    return any(link.get("kind") == "cc-page" for link in record.get("links", []))


def main():
    """Main entry point."""
    # Load all records
    records = []
    for path in sorted(ASSETS.glob("catalogue-*.ndjson")):
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line:
                records.append(json.loads(line))

    # Build (creator, URL) -> [records] map
    creator_url_to_records = defaultdict(list)
    for record in records:
        creator = record.get("creator", "")
        for link in record.get("links", []):
            if link.get("kind") == "cc-page" and link.get("url"):
                key = (creator, link["url"])
                creator_url_to_records[key].append(record["id"])

    # Find (creator, URL) pairs with 2+ records (these are kits)
    kits = []
    kit_covered_ids = set()
    previously_no_page_covered = set()

    for (creator, url), ids in creator_url_to_records.items():
        if len(ids) >= 2:
            kits.append({
                "creator": creator,
                "url": url,
                "count": len(ids),
                "method": "shared-page",
                "ids": ids,
            })
            # Mark these as kit-covered
            kit_covered_ids.update(ids)
            # Check if any were previously "no-page"
            for rec_id in ids:
                # Find the original record
                orig = next((r for r in records if r["id"] == rec_id), None)
                if orig and not has_cc_page(orig):
                    previously_no_page_covered.add(rec_id)

    # Sort kits by count descending
    kits.sort(key=lambda k: k["count"], reverse=True)

    # ── Output ────────────────────────────────────────────────────────────

    print(f"=== Kits détectés : {len(kits)} ===\n")

    # Show top kits
    for i, kit in enumerate(kits[:30], 1):
        print(f"Kit {i}: {kit['count']} packages — {kit['creator']}")
        url_display = kit["url"][:70] + "..." if kit["url"] and len(kit["url"]) > 70 else kit["url"] or "(title-prefix)"
        print(f"  Page: {url_display}")
        print()

    # Show all kit counts
    print(f"Tous les kits (count >= 2):")
    for kit in kits:
        print(f"  {kit['count']:3} packages: {kit['creator'][:20]} — {kit['url'][:50] if kit['url'] else ''}")

    # ── Previously no-page records now covered by kits ────────────────────
    print(f"\n=== Anciens fiches sans page désormais couvertes par un kit : {len(previously_no_page_covered)} ===")
    for rec_id in sorted(previously_no_page_covered):
        rec = next((r for r in records if r["id"] == rec_id), None)
        if rec:
            print(f"  - {rec_id}: {rec.get('creator', 'Non identifié')} — {rec.get('filename', '')[:50]}")

    # ── Doubtful cases: records not in any proven kit ────────────────────
    all_record_ids = {record["id"] for record in records}
    unidentified = all_record_ids - kit_covered_ids

    # Focus on named creators
    named_records = [r for r in records if r.get("creator") and r.get("creator") != "Non identifié"]
    named_ids = {record["id"] for record in named_records}
    unidentified_named = unidentified & named_ids

    print(f"\n=== Cas douteux (non rattachés à un kit prouvé) : {len(unidentified_named)} fiches nommées ===")
    # Sample first 30
    sample = list(unidentified_named)[:30]
    for record_id in sample:
        rec = next((r for r in records if record_id == rec["id"]), None)
        if rec:
            print(f"  - {record_id}: {rec.get('creator', 'Non identifié')} — {rec.get('filename', '')[:50]} — titre: {rec.get('title', '')[:50]}")

    # ── Summary ─────────────────────────────────────────────────────────
    print(f"\n=== RÉSUMÉ ===")
    print(f"Total fiches: {len(records)}")
    print(f"Fiches avec page CC: {sum(1 for r in records if has_cc_page(r))}")
    print(f"Kits détectés: {len(kits)}")
    print(f"Fiches dans kits: {len(kit_covered_ids)}")
    print(f"Anciennes fiches sans page maintenant couverts par kit: {len(previously_no_page_covered)}")
    print(f"Cas douteux (nommés, pas de kit prouvé): {len(unidentified_named)}")
    print(f"Non identifié total: {sum(1 for r in records if r.get('creator') == 'Non identifié')}")

    # Save detailed kit list
    output = {
        "total_records": len(records),
        "kits": kits,
        "kit_covered_ids": sorted(kit_covered_ids),
        "previously_no_page_covered": sorted(previously_no_page_covered),
        "unidentified_named": sorted(unidentified_named),
    }
    output_path = Path("scripts/kit-detection-results.json")
    output_path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nRésultats sauvegardés dans {output_path}")


if __name__ == "__main__":
    main()