"""Download the latest OpenPowerlifting bulk CSV into data/raw/.

    python3 -m pipeline.download                    # full dataset (~165 MB zip)
    python3 -m pipeline.download --dataset openipf  # IPF affiliates only (~66 MB zip)
    python3 -m pipeline.download --zip ~/Downloads/openpowerlifting-latest.zip
                                                   # use a zip you downloaded yourself
"""
from __future__ import annotations

import argparse
import json
import shutil
import ssl
import sys
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from . import config


def _ssl_context() -> ssl.SSLContext:
    # python.org builds on macOS sometimes ship without root certificates; certifi fixes that.
    try:
        import certifi

        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()


def _download(url: str, dest) -> None:
    request = urllib.request.Request(url, headers={"User-Agent": "powerlifting-meet-explorer"})
    with urllib.request.urlopen(request, context=_ssl_context()) as response, open(dest, "wb") as out:
        size = int(response.headers.get("Content-Length") or 0)
        done = 0
        while chunk := response.read(1 << 20):
            out.write(chunk)
            done += len(chunk)
            if size:
                sys.stdout.write(f"\r  {done / 1e6:6.1f} / {size / 1e6:.1f} MB ({done / size:4.0%})")
            else:
                sys.stdout.write(f"\r  {done / 1e6:6.1f} MB")
            sys.stdout.flush()
    print()


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dataset", choices=sorted(config.DATASETS), default=config.DEFAULT_DATASET)
    parser.add_argument("--keep-zip", action="store_true", help="keep the downloaded zip after extracting")
    parser.add_argument("--zip", type=Path, metavar="PATH",
                        help="extract a zip you already downloaded instead of downloading (the zip is left in place)")
    args = parser.parse_args(argv)

    url = config.DATASETS[args.dataset]
    config.RAW_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = config.raw_csv(args.dataset)

    if args.zip:
        zip_path = args.zip.expanduser().resolve()
        if not zip_path.is_file():
            raise SystemExit(f"{zip_path} not found.")
        url = f"local file: {zip_path.name}"
    else:
        zip_path = config.RAW_DIR / f"{args.dataset}-latest.zip"
        print(f"Downloading {url}")
        _download(url, zip_path)

    with zipfile.ZipFile(zip_path) as zf:
        members = [m for m in zf.infolist() if m.filename.endswith(".csv")]
        if not members:
            raise SystemExit(f"No CSV found inside {zip_path.name}")
        member = max(members, key=lambda m: m.file_size)  # the data file, not a small extra
        print(f"Extracting {member.filename} -> {csv_path.relative_to(config.ROOT)} ...")
        with zf.open(member) as src, open(csv_path, "wb") as dst:
            shutil.copyfileobj(src, dst, 1 << 20)

    # Sidecar so the build step can record exactly which release it used.
    sidecar = csv_path.with_suffix(".source.json")
    sidecar.write_text(
        json.dumps(
            {
                "dataset": args.dataset,
                "url": url,
                "release": member.filename.rsplit("/", 1)[-1].removesuffix(".csv"),
                "downloaded_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            },
            indent=2,
        )
    )

    if not args.zip and not args.keep_zip:
        zip_path.unlink()
    flag = " --ipf" if args.dataset == "openipf" else ""
    print(f"Done. Next: python3 -m pipeline build{flag}")


if __name__ == "__main__":
    main()
