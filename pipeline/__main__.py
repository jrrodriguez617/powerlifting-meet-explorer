"""Project commands.

    python3 -m pipeline demo     synthetic demo data -> web/json/ (no download, a few seconds)
    python3 -m pipeline data     download the latest OpenPowerlifting CSV (~165 MB zip)
    python3 -m pipeline build    build web/json/ from the downloaded CSV
    python3 -m pipeline all      data, then build
    python3 -m pipeline serve    serve the page at http://localhost:8000

Add --ipf to data/build/all to use only IPF-affiliated meets (~66 MB zip).
Already downloaded the zip yourself? python3 -m pipeline all --zip ~/Downloads/openpowerlifting-latest.zip
Run the tests with: python3 -m pytest
"""
from __future__ import annotations

import argparse
import functools
import http.server

from . import build, config, download, synthetic


def serve(port: int) -> None:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(config.ROOT / "web"))
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        print(f"Serving the page at http://localhost:{port}  (Ctrl+C to stop)")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print()


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="python3 -m pipeline", description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["demo", "data", "build", "all", "serve"])
    parser.add_argument("--ipf", action="store_true", help="IPF-affiliated meets only (smaller download)")
    parser.add_argument("--zip", metavar="PATH", help="for data/all: use a zip you already downloaded")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args(argv)
    dataset = "openipf" if args.ipf else config.DEFAULT_DATASET

    if args.command in ("data", "all"):
        download.main(["--dataset", dataset] + (["--zip", args.zip] if args.zip else []))
    if args.command in ("build", "all"):
        build.main(["--input", str(config.raw_csv(dataset))])
    if args.command == "demo":
        synthetic.main([])
        build.main(["--input", str(config.raw_csv("synthetic"))])
    if args.command == "serve":
        serve(args.port)


if __name__ == "__main__":
    main()
