"""Verify completed benchmark attempts before importing their unmodified artifacts."""

import argparse
import base64
import concurrent.futures
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from html.parser import HTMLParser
from pathlib import Path

from catalog import build, extract, prompts
from record import (
    ENGINE_HASH,
    FREE_RESERVE,
    ITERATION,
    PRIVATE,
    ROOT,
    instructions,
    models,
)

# Some entries set a second restrictive policy on their own inline content.
# Exempt only this narrow, local form from the meta refresh screening below.
# Both policies still run during verification and playback.
LOCAL_POLICY = re.compile(
    r"""<meta\s+http-equiv="Content-Security-Policy"\s+content="default-src 'none'"""
    r"""(?:;\s*(?:(?:script|style)-src 'unsafe-inline'|(?:base-uri|form-action|connect-src) 'none'))*;?"\s*/?>""",
    re.IGNORECASE,
)
RESTRICTED = re.compile(
    r"/Users/|192\.168\.|127\.0\.0\.1|localhost|BEGIN PRIVATE KEY|ghp_[a-zA-Z0-9]{30}|"
    r"\b(?:sendBeacon|WebSocket|XMLHttpRequest)\s*\(|<script\b[^>]*src\s*=\s*[\"']https?:|"
    r"<(?:iframe|object|embed|base)(?=[\s/>])|<meta\b[^>]*http-equiv|"
    r"\b(?:parent|top)\.location|document\.cookie|\b(?:localStorage|sessionStorage)\b",
    re.IGNORECASE,
)


class ScriptClosure(HTMLParser):
    """Detect scripts cut off before the browser can execute them."""

    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.open_script = False

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            self.open_script = True

    def handle_startendtag(self, tag, attrs):
        # HTML does not treat <script /> as a self-closing element.
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag == "script":
            self.open_script = False


def has_incomplete_script(source):
    parser = ScriptClosure()
    parser.feed(source)
    # An interrupted opening tag is still buffered before close().
    unfinished_tag = re.match(r"<script(?:\s|/|$)", parser.rawdata, re.IGNORECASE)
    parser.close()
    return parser.open_script or bool(unfinished_tag)


def expected_prompt_hash(task, data):
    extended = data.get("protocol") == "benchmark-10m-v1"
    if extended and (ITERATION < 2 or task["rules"] != "benchmark"):
        raise ValueError(f"Invalid extended protocol {task['id']}")
    prompt = instructions(task["id"], extended) if extended else task["text"]
    if extended and data.get("promptText") != prompt:
        raise ValueError(f"Extended prompt mismatch {task['id']}")
    return hashlib.sha256(prompt.encode()).hexdigest()


def disk_reserve_available():
    """Keep the same free-space reserve on both source and capture volumes."""
    try:
        return all(
            shutil.disk_usage(path).free >= FREE_RESERVE * 1024**3
            for path in (ROOT, PRIVATE.parent)
        )
    except OSError:
        return False


def defer_for_disk(num, key):
    print("defer", num, key, "low disk space", flush=True)


def verify_in_browser(folder, num):
    """Give Playwright a chance to close its own browser on capture timeout."""
    argv = ["node", "scripts/verify-run.mjs", str(folder), num]
    with (
        (folder / "browser.log").open("w") as log,
        subprocess.Popen(argv, cwd=ROOT, stdout=log, stderr=log) as process,
    ):
        try:
            code = process.wait(timeout=180)
        except subprocess.TimeoutExpired:
            # A hard kill skips Playwright's SIGTERM handler and can leave a
            # detached Chromium running. Keep the capture failure even if
            # shutting down the browser happens to produce a zero exit code.
            process.terminate()
            try:
                process.wait(timeout=15)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
            raise
        if code:
            raise subprocess.CalledProcessError(code, argv)


def check(folder, task, key, refresh):
    num = task["id"]
    dest = ROOT / "public/runs" / num / key / f"{ITERATION:02d}"
    if dest.exists():
        return
    file = folder / "work/index.html"
    if not file.is_file() or file.is_symlink() or not file.stat().st_size:
        return
    if not disk_reserve_available():
        return defer_for_disk(num, key)
    data = extract(folder, key)
    prompt_hash = expected_prompt_hash(task, data)
    if data["model"] != models[key] or data["promptHash"] != prompt_hash:
        raise ValueError(f"Run identity mismatch {num}/{key}")
    if data.get("assetHash") != task.get("assetHash"):
        raise ValueError(f"Asset mismatch {num}/{key}")
    raw = file.read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    validation = folder / "validation.json"

    def hold(reason):
        (folder / "held.json").write_text(
            json.dumps({"reason": reason, "sha256": digest})
        )
        print("hold", num, key, reason, flush=True)

    if data.get("interruption") == "Low disk space":
        return hold("interrupted: low disk space")

    expected = {
        folder / "prompt.txt": prompt_hash,
        folder / "work/three.js": ENGINE_HASH,
    }
    if task.get("asset"):
        expected[folder / "work" / Path(task["asset"]).name] = task["assetHash"]
    for candidate, pinned in expected.items():
        if (
            candidate.is_symlink()
            or not candidate.is_file()
            or hashlib.sha256(candidate.read_bytes()).hexdigest() != pinned
        ):
            return hold("changed input")
    data["engineHash"] = ENGINE_HASH
    try:
        text = raw.decode()
    except UnicodeDecodeError:
        return hold("invalid UTF-8")
    if RESTRICTED.search(LOCAL_POLICY.sub("", text)):
        return hold("source review")
    if has_incomplete_script(text):
        return hold("incomplete script")
    source = text
    inspect_embedded = False
    if task.get("asset"):
        asset = ROOT / "public" / task["asset"]
        content = asset.read_bytes()
        if hashlib.sha256(content).hexdigest() != task["assetHash"]:
            raise ValueError(f"Input has changed {num}")
        encoded = base64.b64encode(content).decode("ascii")
        if encoded in text:
            source = {"assetBase64Parts": text.split(encoded)}
            data["inputMode"] = "Exact input embedded"
        elif asset.name not in text:
            if asset.suffix == ".png" and "data:image/png;base64," in text:
                inspect_embedded = True
            else:
                return hold("asset reference")
    if (
        refresh
        or not validation.exists()
        or validation.stat().st_mtime < file.stat().st_mtime
    ):
        try:
            verify_in_browser(folder, num)
        except (subprocess.TimeoutExpired, subprocess.CalledProcessError):
            if not disk_reserve_available():
                return defer_for_disk(num, key)
            return hold("browser capture")
    if not disk_reserve_available():
        return defer_for_disk(num, key)
    report = json.loads(validation.read_text())
    if report["errors"]:
        return hold("browser errors")
    if inspect_embedded:
        if not report.get("embedded"):
            return hold("asset reference")
        data["inputMode"] = report["embedded"]
    if data["exit"] and not data.get("interruption"):
        return hold("CLI interrupted")
    if file.read_bytes() != raw:
        raise RuntimeError("Source changed during capture")
    data.update(
        company="OpenAI",
        agent="Codex",
        name=key.title(),
        id=f"{num}/{key}/{ITERATION:02d}",
        iteration=ITERATION,
        bytes=len(raw),
        lines=len(raw.splitlines()),
        sha256=digest,
        test=report["test"],
    )
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=ROOT / ".private") as staging:
        output = Path(staging) / "run"
        output.mkdir()
        (output / "metadata.json").write_text(json.dumps(data, indent=2) + "\n")
        (output / "source.json").write_text(json.dumps(source))
        shutil.copyfile(folder / "preview.jpg", output / "preview.jpg")
        output.rename(dest)
    (folder / "held.json").unlink(missing_ok=True)
    print("verified", num, key, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="*")
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args()
    os.umask(0o077)
    (ROOT / ".private").mkdir(exist_ok=True)
    if (
        hashlib.sha256((ROOT / "public/three.js").read_bytes()).hexdigest()
        != ENGINE_HASH
    ):
        raise ValueError("Rebuild the pinned Three.js runtime before capture")
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        jobs = []
        for task in prompts:
            if args.ids and task["id"] not in args.ids:
                continue
            for key in ("luna", "terra", "sol", "astra"):
                folder = PRIVATE / task["id"] / key
                if (folder / "record.json").exists() and (
                    args.refresh or not (folder / "held.json").exists()
                ):
                    jobs.append(pool.submit(check, folder, task, key, args.refresh))
        for job in jobs:
            job.result()
    build()
    from progress import snapshot

    snapshot()
