#!/usr/bin/env python3
"""Check cc-page and creator-profile URLs, keeping an incremental JSON report."""
from __future__ import annotations

import argparse
import json
import os
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
DEFAULT_REPORT = ROOT / "reports" / "cc-links-report.json"
LINK_KINDS = {"cc-page", "creator-profile"}
HEAD_REFUSED = {403, 405, 501}
BLOCKED_STATUSES = {401, 402, 403, 407, 418, 429, 451}
USER_AGENT = "CC-Swiper-link-check/1.0 (catalogue link availability check)"


class NoRedirect(HTTPRedirectHandler):
    """Keep the first redirect status in the report instead of hiding it."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def now_utc() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def catalogue_links(assets: Path = ASSETS) -> list[dict[str, str]]:
    links: list[dict[str, str]] = []
    for path in sorted(assets.glob("catalogue-[0-9][0-9].ndjson")):
        with path.open(encoding="utf-8") as handle:
            for line_no, line in enumerate(handle, 1):
                if not line.strip():
                    continue
                try:
                    item = json.loads(line)
                except json.JSONDecodeError as exc:
                    raise ValueError(f"{path.name}:{line_no}: {exc}") from exc
                for link in item.get("links", []):
                    if isinstance(link, dict) and link.get("kind") in LINK_KINDS and link.get("url"):
                        links.append({"id": str(item.get("id", "")), "kind": link["kind"], "url": link["url"]})
    return links


def classify(status: int | None, error: str | None = None) -> str:
    if error:
        return "error"
    if status is None:
        return "error"
    if 200 <= status < 300:
        return "ok"
    if 300 <= status < 400:
        return "redirect"
    if status in BLOCKED_STATUSES:
        return "blocked"
    if status in {404, 410}:
        return "dead"
    return "error"


def _request(url: str, method: str, timeout: float) -> tuple[int, str | None]:
    request = Request(url, method=method, headers={"User-Agent": USER_AGENT, "Accept": "text/html,*/*;q=0.8"})
    opener = build_opener(NoRedirect())
    try:
        with opener.open(request, timeout=timeout) as response:
            if method == "GET":
                response.read(1)
            return response.status, response.headers.get("Location")
    except HTTPError as exc:
        return exc.code, exc.headers.get("Location") if exc.headers else None


def check_url(url: str, timeout: float = 12.0) -> dict:
    checked_at = now_utc()
    method = "HEAD"
    try:
        status, location = _request(url, method, timeout)
        if status in HEAD_REFUSED:
            method = "GET"
            status, location = _request(url, method, timeout)
        result = {
            "status": status,
            "checked_at": checked_at,
            "method": method,
            "location": location,
            "classification": classify(status),
            "error": None,
        }
    except (URLError, TimeoutError, OSError, ValueError) as exc:
        reason = getattr(exc, "reason", exc)
        result = {
            "status": None,
            "checked_at": checked_at,
            "method": method,
            "location": None,
            "classification": "error",
            "error": f"{type(reason).__name__}: {reason}",
        }
    return result


def save_report(path: Path, results: dict[str, dict], links: list[dict[str, str]]) -> None:
    entries = []
    for link in links:
        if link["url"] not in results:
            continue
        result = results[link["url"]]
        entries.append({**link, **result})
    report = {
        "updated_at": now_utc(),
        "summary": summarize(entries),
        "links": entries,
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=f".{path.name}.", dir=path.parent, text=True)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(report, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


def summarize(entries: list[dict]) -> dict[str, int]:
    by_url = {entry["url"]: entry for entry in entries if entry.get("url")}
    categories = [entry.get("classification", "error") for entry in by_url.values()]
    return {
        "links": len(entries),
        "urls_tested": len(by_url),
        "ok": categories.count("ok"),
        "redirects": categories.count("redirect"),
        "dead": categories.count("dead"),
        "blocked": categories.count("blocked"),
        "errors_or_unknown": categories.count("error"),
    }


def load_previous(path: Path) -> dict[str, dict]:
    if not path.is_file():
        return {}
    try:
        report = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise SystemExit(f"Impossible de lire le rapport {path}: {exc}") from exc
    results: dict[str, dict] = {}
    for entry in report.get("links", []):
        if entry.get("url") and entry.get("classification"):
            results.setdefault(entry["url"], {key: entry.get(key) for key in (
                "status", "checked_at", "method", "location", "classification", "error"
            )})
    return results


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Contrôle HTTP reprenable des liens du catalogue.")
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT, help=f"rapport JSON (défaut : {DEFAULT_REPORT.relative_to(ROOT)})")
    parser.add_argument("--timeout", type=float, default=12.0, help="délai maximal de chaque requête HTTP en secondes (défaut : 12)")
    parser.add_argument("--pause", type=float, default=0.2, help="pause entre URLs uniques en secondes (défaut : 0,2)")
    parser.add_argument("--refresh", action="store_true", help="recontrôle aussi les URLs déjà présentes dans le rapport")
    args = parser.parse_args(argv)
    if args.timeout <= 0 or args.pause < 0:
        parser.error("--timeout doit être positif et --pause ne peut pas être négative")

    links = catalogue_links()
    results = {} if args.refresh else load_previous(args.report)
    unique_urls = list(dict.fromkeys(link["url"] for link in links))
    pending = [url for url in unique_urls if url not in results or results[url].get("classification") == "error"]
    print(f"Liens catalogue : {len(links)} ({len(unique_urls)} URL uniques), {len(pending)} URL à contrôler.", flush=True)

    save_report(args.report, results, links) if not pending else None
    for index, url in enumerate(pending, 1):
        results[url] = check_url(url, timeout=args.timeout)
        save_report(args.report, results, links)
        entry = results[url]
        detail = entry["error"] or (f"HTTP {entry['status']}" + (f" → {entry['location']}" if entry.get("location") else ""))
        print(f"[{index}/{len(pending)}] {entry['classification']}: {url} ({detail})", flush=True)
        if index < len(pending):
            time.sleep(args.pause)

    save_report(args.report, results, links)
    summary = summarize([{**link, **results[link["url"]]} for link in links])
    print("\nRésumé du contrôle")
    print(f"Liens catalogue : {summary['links']}")
    print(f"URL uniques testées : {summary['urls_tested']}")
    print(f"OK : {summary['ok']}")
    print(f"Redirections : {summary['redirects']}")
    print(f"Morts : {summary['dead']}")
    print(f"Bloqués par le site : {summary['blocked']}")
    print(f"Erreurs ou statut indéterminé : {summary['errors_or_unknown']}")
    print(f"Rapport : {args.report}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
