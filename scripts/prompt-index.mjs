import fs from "node:fs";
import { fileURLToPath } from "node:url";
const site = "https://dmoliveira.github.io/renderfolio/";
const escape = (value) => String(value).replaceAll("|", "&#124;");
export function promptDirectory(prompts) {
  const count = prompts.filter((p) => p.asset).length;
  const lines = [
    "# Prompt directory",
    "",
    "Each row links a brief to its shared rules, original input and [online kit](" +
      site +
      "?tab=Prompts). Open the kit page and choose **Download kit** for the combined prompt, checksums, offline viewer, Three.js and any required PNG or WAV. All " +
      prompts.length +
      " prompts use the same [pinned engine](engine.json). " +
      count +
      " use separate media files.",
    "",
    "For a manual trial, join the raw UTF-8 brief and rules with one additional newline. Preserve both trailing newlines. Supply only the named input and the local engine. Panel numbers are one-based, counted from the top left of the full sheet. Inline tasks carry their data in the brief. Read the [reproduction guide](../docs/reproducing.md) for the complete procedure.",
    "",
    "[All metadata](index.json) · [Visual references](../docs/reference-sheets.md) · [Audio sources](../docs/fixtures/README.md) · [Compare results](" +
      site +
      ")",
    "",
  ];
  for (const area of new Set(prompts.map((p) => p.class))) {
    const group = prompts.filter((p) => p.class === area);
    lines.push(
      "<details>",
      "<summary><strong>" +
        area.replaceAll("&", "&amp;") +
        "</strong> · " +
        group.length +
        " prompts</summary>",
      "",
    );
    for (const topic of new Set(group.map((p) => p.subclass))) {
      lines.push(
        "### " + topic,
        "",
        "| ID | Brief | Shared rules | Input | Kit |",
        "| --- | --- | --- | --- | --- |",
      );
      for (const p of group.filter((p) => p.subclass === topic)) {
        const input = p.asset
          ? "[" +
            p.asset.split("/").pop() +
            "](../public/" +
            p.asset +
            ")" +
            (p.panel ? " · row " + p.panel[0] + ", col " + p.panel[1] : "")
          : "Inline";
        lines.push(
          "| " +
            p.id +
            " | [" +
            escape(p.name) +
            "](" +
            p.id +
            ".md) | [" +
            p.rules +
            "](" +
            p.rules +
            ".md) | " +
            input +
            " | [Open ↗](" +
            site +
            "?prompt=" +
            p.id +
            "&detail=prompt) |",
        );
      }
      lines.push("");
    }
    lines.push("</details>", "");
  }
  return lines.join("\n");
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const tasks = JSON.parse(fs.readFileSync("prompts/index.json"));
  fs.writeFileSync("prompts/README.md", promptDirectory(tasks));
}
