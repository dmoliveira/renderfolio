"""One ephemeral CLI turn, retaining aggregate token counts as the model works.

Use the host Codex CLI over standard input/output. Only emit measurements and
control events. Never persist reasoning, raw RPC messages or account details.
"""

import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path


def emit(event, **details):
    print(json.dumps({"type": event, **details}), flush=True)


def main(model, asset=None):
    # The recorder and its child share a monotonic clock. Keep the clock
    # origin out of the model process and only log relative measurements.
    start = os.environ.pop("RENDERFOLIO_MONOTONIC_START", None)

    def timing():
        if start is None:
            return {}
        return {"elapsedSeconds": round(time.monotonic() - float(start), 2)}

    prompt = Path("../prompt.txt").read_text()
    proc = subprocess.Popen(
        [
            "codex",
            "app-server",
            "--stdio",
            "--disable",
            "multi_agent",
            "--disable",
            "multi_agent_v2",
            "--disable",
            "memories",
            "-c",
            'web_search="disabled"',
        ],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        text=True,
    )

    def send(**message):
        proc.stdin.write(json.dumps(message) + "\n")
        proc.stdin.flush()

    def messages():
        for line in proc.stdout:
            msg = json.loads(line)
            if "method" in msg and "id" in msg:
                # Benchmarks run unattended. Do not authorize any escalations.
                send(
                    id=msg["id"],
                    error={"code": -32601, "message": "Interactive requests disabled"},
                )
                continue
            yield msg
        raise RuntimeError("Codex CLI disconnected")

    def call(seq, method, **params):
        send(id=seq, method=method, params=params)
        for msg in messages():
            if msg.get("id") == seq:
                if "error" in msg:
                    raise RuntimeError(
                        str(msg["error"].get("message", "CLI error"))[:500]
                    )
                return msg["result"]

    try:
        server = call(
            1,
            "initialize",
            clientInfo={
                "name": "renderfolio",
                "title": "Renderfolio",
                "version": "1.0",
            },
        )
        version = re.match(
            r"[^/]+/(\d+\.\d+\.\d+(?:[-.][a-zA-Z0-9]+)*)", server.get("userAgent", "")
        )
        send(method="initialized")
        result = call(
            2,
            "thread/start",
            model=model,
            cwd=str(Path.cwd()),
            ephemeral=True,
            sandbox="workspace-write",
            approvalPolicy="never",
            config={"model_reasoning_effort": "xhigh", "web_search": "disabled"},
        )
        if result["model"] != model or result.get("reasoningEffort") != "xhigh":
            raise ValueError("Model or effort mismatch")
        tid = result["thread"]["id"]
        emit(
            "thread.started",
            thread_id=tid,
            model=result["model"],
            agent_version=version.group(1) if version else None,
            effort=result["reasoningEffort"],
        )
        inputs = [{"type": "text", "text": prompt}]
        if asset:
            inputs.insert(0, {"type": "localImage", "path": str(Path(asset).resolve())})
        call(3, "turn/start", threadId=tid, model=model, effort="xhigh", input=inputs)
        emit("turn.started", **timing())
        usage = {}
        for msg in messages():
            name = msg.get("method")
            data = msg.get("params", {})
            if data.get("threadId") != tid:
                continue
            if name == "thread/tokenUsage/updated":
                total = data["tokenUsage"]["total"]
                usage = {
                    "input_tokens": total["inputTokens"],
                    "cached_input_tokens": total["cachedInputTokens"],
                    "output_tokens": total["outputTokens"],
                    "reasoning_output_tokens": total["reasoningOutputTokens"],
                    "total_tokens": total["totalTokens"],
                }
                emit("turn.usage", usage=usage, **timing())
            elif name == "item/completed":
                kind = data["item"]["type"]
                if kind in (
                    "commandExecution",
                    "fileChange",
                    "mcpToolCall",
                    "dynamicToolCall",
                    "imageView",
                ):
                    emit("item.completed", item={"type": "tool_call", "action": kind})
            elif name == "turn/completed":
                turn = data["turn"]
                if turn["status"] == "completed":
                    emit("turn.completed", usage=usage)
                    return 0
                emit("turn.failed", message=str(turn.get("error", "Turn failed"))[:600])
                return 1
            elif name == "error":
                emit("error", message=str(data.get("error", "CLI error"))[:600])
    except (OSError, ValueError, KeyError, RuntimeError, TypeError) as error:
        emit("turn.failed", message=str(error)[:600])
        return 1
    finally:
        proc.stdin.close()
        try:
            proc.wait(timeout=2)
        except subprocess.TimeoutExpired:
            proc.terminate()
            proc.wait(timeout=3)


if __name__ == "__main__":
    raise SystemExit(main(*sys.argv[1:]))
