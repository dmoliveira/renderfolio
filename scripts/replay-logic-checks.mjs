// Recheck the published Run 1 controls without editing the submitted pages.
// No expected result is sent into the sandbox.
import assert from "node:assert/strict";
import { isDeepStrictEqual as same } from "node:util";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { frame } from "../src/frame.js";
import { replayInputs, engine } from "./replay-inputs.mjs";
import {
  seating,
  wrongWitnesses,
  timeline,
  truthTable,
  classifiers,
} from "./logic-cases.mjs";

const showTime = (n) =>
  [Math.floor(n / 60), n % 60].map((n) => String(n).padStart(2, "0")).join(":");

async function chairs(view, model) {
  const [toggle, next, reset, stage, count] = {
    luna: ["label.switch", "#next", "label.switch", "#seats", "#statusText"],
    terra: ["#toggle", ".choice:not(.active)", "#toggle", "#seats", "#count"],
    sol: ["label.clue", "#other", "label.clue", "#seats", "#count"],
    astra: ["#less", "#swap", "#all", ".seats", "#count"],
  }[model];
  const at = (s) => view.locator(s).first();
  async function read() {
    const text = await at(stage).innerText();
    const order =
      text
        .match(/Ana|Ben|Cy|Dev|Eli/gi)
        ?.map((n) => n[0].toUpperCase() + n.slice(1).toLowerCase()) ?? [];
    return {
      order,
      count: Number((await at(count).innerText()).match(/\d+/)?.[0]),
    };
  }
  const opening = await read();
  await at(toggle).click();
  const first = await read();
  await at(next).click();
  const second = await read();
  await at(reset).click();
  const restored = await read();
  const ref = seating();
  const checks = {
    unique: opening.count === 1 && same([opening.order], ref.full),
    relaxed:
      first.count === 2 &&
      second.count === 2 &&
      same([first.order, second.order].sort(), ref.relaxed.slice().sort()),
    restored: restored.count === 1 && same([restored.order], ref.full),
  };
  return { observations: { opening, first, second, restored }, checks };
}

async function witnesses(view, model) {
  const choices = {
    luna: "#ira,#jo,#kit",
    terra: "#ira,#jo,#kit",
    sol: ".witnesses .flag",
    astra: ".evidence .status:not(.fixed)",
  };
  const time = view.locator(model === "sol" ? "output" : "#time");
  const read = async () => {
    const t = (await time.innerText()).trim();
    const states = await view
      .locator(choices[model])
      .evaluateAll((els) =>
        els.map((el) => el.getAttribute("aria-label") ?? el.innerText),
      );
    assert.equal(states.length, 3);
    const wrong = states.flatMap((state, i) => {
      assert(/matches|conflicts|true|false/i.test(state), state);
      return /conflicts|false/i.test(state) ? [["Ira", "Jo", "Kit"][i]] : [];
    });
    return { time: t, wrong };
  };
  const atMinute = {};
  for (let minute = 609; minute <= 613; minute++) {
    if (minute > 609) {
      if (model === "sol") await view.locator('[data-step="1"]').click();
      else if (model === "astra") await view.locator("#next").click();
      else await view.locator("#arrival").press("ArrowRight");
    }
    const v = await read();
    atMinute[minute] = v;
  }
  const right = (n) =>
    same(atMinute[n], { time: showTime(n), wrong: wrongWitnesses(n) });
  return {
    observations: atMinute,
    checks: {
      arrival: right(609),
      throughBell: [610, 611, 612].every(right),
      after: right(613),
    },
  };
}

async function show(view, model) {
  const all = await view.locator("body").innerText();
  const values = Object.values(timeline()).map(showTime);
  const present = values.filter((t) => all.includes(t));
  const overlap =
    /\b10 min(?:utes)?(?: of)? overlap\b|overlap for 10 minutes/i.test(all);
  const update = {};
  if (model === "luna" || model === "astra") {
    await view.locator(model === "luna" ? "#plus" : "#later").click();
    const guess = (
      await view.locator(model === "luna" ? "#trial" : "#start").innerText()
    ).trim();
    const finish = (
      await view.locator(model === "luna" ? "#status" : "#finish").innerText()
    ).match(/\d\d:\d\d/)?.[0];
    update.later = { guess, finish };
    if (model === "luna") await view.locator("#minus").click();
  }
  if (model !== "astra") {
    const start = view.locator("#start");
    if (model === "luna") await start.selectOption("5");
    else {
      await start.press("End");
      for (let i = 0; i < 4; i++) await start.press("ArrowLeft");
    }
    const label = await view
      .locator(
        model === "luna"
          ? "#status"
          : model === "terra"
            ? "#resultTitle"
            : ".result",
      )
      .innerText();
    update.overlap = Number(label.match(/(\d+) min/i)?.[1]);
  }
  const checks = { times: same(values, present), overlap };
  if (update.later)
    checks.later = same(update.later, {
      guess: showTime(timeline().curtain + 5),
      finish: "21:45",
    });
  if ("overlap" in update) checks.shorter = update.overlap === 5;
  return { observations: { present, ...update }, checks };
}

async function claims(view) {
  const rows = view.locator("tbody tr");
  assert.equal(await rows.count(), 4);
  const table = await rows.evaluateAll((els) =>
    els.map((row) => {
      const cells = Array.from(row.cells);
      // Sol and Astra put a radio button in its own column before P and Q.
      if (cells.length === 8 && cells[0].querySelector("input[type=radio]"))
        cells.shift();
      if (cells.length !== 7) throw Error("Unexpected truth table layout");
      const read = (e) => {
        const label =
          e.getAttribute("aria-label") ??
          e.querySelector('[role="img"]')?.getAttribute("aria-label") ??
          e.innerText;
        if (/^(1|true|t|✓)$/i.test(label.trim())) return "1";
        if (/^(0|false|f|×)$/i.test(label.trim())) return "0";
        throw Error("Unknown truth mark: " + label.slice(0, 30));
      };
      return {
        assignment: cells.slice(0, 2).map(read).join(""),
        truth: cells
          .slice(2, 6)
          .map((e, i) => (read(e) === "1" ? "ABCD"[i] : ""))
          .join(""),
        total: Number(cells[6].innerText.trim()),
      };
    }),
  );
  const conclusions = await view
    .locator("#winners .winner,.answer .solution,.answer .sets .set")
    .evaluateAll((sets) =>
      sets.map((el) => {
        const members = el.querySelector(".members,strong,.set");
        const subset = members?.innerText.match(/[A-D]/g)?.sort().join("");
        const match = el.innerText.match(
          /P\s*=\s*(1|0|true|false)[\s·,]+Q\s*=\s*(1|0|true|false)/i,
        );
        if (!subset || !match) throw Error("Unrecognized conclusion");
        const assignment = match
          .slice(1, 3)
          .map((x) => (/^(1|true)$/i.test(x) ? "1" : "0"))
          .join("");
        return { subset, witnesses: [assignment] };
      }),
    )
    .then((out) => out.sort((a, b) => a.subset.localeCompare(b.subset)));
  assert.equal(conclusions.length, 2);
  const selected = [];
  for (const n of [0, 1, 3, 2]) {
    await rows.nth(n).locator("td").nth(1).click();
    selected.push(
      await rows.evaluateAll((rs) =>
        rs.findIndex((r) => r.matches(".active,.selected,.chosen")),
      ),
    );
  }
  const ref = truthTable();
  const winners = table
    .filter((r) => r.total === Math.max(...table.map((t) => t.total)))
    .map((r) => ({ subset: r.truth, witnesses: [r.assignment] }));
  return {
    observations: { table, conclusions, selected },
    checks: {
      table: same(
        table,
        ref.rows.map((r) => ({ ...r, total: r.truth.length })),
      ),
      maxima: same(winners, ref.maxima) && same(conclusions, ref.maxima),
      selection: same(selected, [0, 1, 3, 2]),
    },
  };
}

async function hiddenRule(view, model) {
  const [options, cells] = {
    luna: ["#rules button", "#grid .tile"],
    terra: ["[data-rule]", "#grid .tile"],
    sol: [".rules button", ".numbers li"],
    astra: ["#choices label", "#examples li"],
  }[model];
  const ref = classifiers();
  const buttons = view.locator(options);
  assert.equal(await buttons.count(), 4);
  const observations = {};
  const checks = {};
  for (const [i, key] of Object.keys(ref).entries()) {
    const button = buttons.nth(i);
    assert.match(
      await button.innerText(),
      [/^odd/i, /^prime/i, /^odd prime/i, /^not divisible by 3/i][i],
    );
    await button.click();
    const marks = await view.locator(cells).evaluateAll((els) =>
      els.map((el) => ({
        n: Number(el.innerText.match(/\d+/)?.[0]),
        positive: el.matches(".positive,.pos"),
        error: el.matches(".miss,.wrong"),
      })),
    );
    assert.deepEqual(
      marks.map((m) => m.n),
      Array.from({ length: 12 }, (_, i) => i + 1),
    );
    const given = marks.filter((m) => m.positive).map((m) => m.n);
    const errors = marks.filter((m) => m.error).map((m) => m.n);
    observations[key] = { given, errors };
    checks[key] =
      same(given, ref.oddPrime.positives) && same(errors, ref[key].errors);
  }
  return { observations, checks };
}

const drivers = {
  744: chairs,
  745: witnesses,
  746: show,
  747: claims,
  748: hiddenRule,
};
const ids =
  process.argv.length > 2 ? process.argv.slice(2) : Object.keys(drivers);
assert(ids.every((id) => /^74[4-8](\/(luna|terra|sol|astra)\/01)?$/.test(id)));
const inputs = replayInputs(
  ids.flatMap((id) =>
    id.includes("/")
      ? [id]
      : ["luna", "terra", "sol", "astra"].map((m) => id + "/" + m + "/01"),
  ),
);
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const [id, { task, run, source }] of inputs) {
    assert(run.effort === "xhigh" && run.limitSeconds === 300 && !task.asset);
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
      serviceWorkers: "block",
    });
    const errors = [];
    try {
      page.setDefaultTimeout(20000);
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/*", (r) => r.abort());
      await page.setContent(
        '<style>*{margin:0;border:none}</style><iframe width="960" height="540" sandbox="allow-scripts"></iframe>',
      );
      const child = page.frames()[1];
      await page.locator("iframe").evaluate(
        (el, src) => {
          el.srcdoc = src;
        },
        frame(source, engine),
      );
      await child.waitForFunction(
        () =>
          location.href === "about:srcdoc" &&
          document.readyState === "complete",
      );
      const result = await drivers[task.id](child, id.split("/")[1]);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ id, sha256: run.sha256, ...result }));
    } catch (e) {
      console.error(id, e.message.slice(0, 420));
      process.exitCode = 1;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
