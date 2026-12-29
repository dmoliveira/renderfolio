import { HeldAttempts } from "./held-attempts";
import { Download, Equal, History, Timer } from "lucide-react";
import { families, type Matrix, type Run, type Prompt } from "./types";
import { comparableTiming } from "./timing.js";

export const playable = (run: Run) => !run.missing && !run.test?.errors;
const count = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 1 });
const dollars = (n: number) =>
  "≈ $" +
  n.toLocaleString("en-US", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
const hours = (s: number) =>
  s < 3600 ? count(s / 60) + " min" : count(s / 3600) + " h";
const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};
const sum = (runs: Run[], k: "total" | "cost" | "seconds") =>
  runs.reduce((s, r) => s + (r[k] ?? 0), 0);

export function matchedIDs(
  lookup: Map<string, Run>,
  prompts: Prompt[],
  matrix: Matrix,
) {
  const included = new Set<string>();
  for (const p of prompts) {
    const set = families.map((k) => lookup.get(p.id + "/" + k + "/01"));
    if (
      set.every(
        (r, i) =>
          r &&
          r.model === matrix.models[families[i]] &&
          r.effort === "xhigh" &&
          comparableTiming(r) &&
          (r.attempt ?? 1) === 1 &&
          r.exit === 0 &&
          !r.interruption &&
          !r.partialUsage &&
          r.cost != null &&
          r.total != null &&
          r.input != null &&
          r.output != null &&
          r.cached != null &&
          r.test?.errors === 0 &&
          playable(r) &&
          r.promptHash === p.hash &&
          r.assetHash === p.assetHash &&
          r.limitSeconds === set[0]?.limitSeconds &&
          r.capture === set[0]?.capture &&
          r.agent === set[0]?.agent,
      )
    )
      set.forEach((r) => included.add(r!.id));
  }
  return included;
}

function previousTries(run: Run, matrix: Matrix) {
  const prior = matrix.earlierAttempts?.[run.id];
  // Catalog and progress can briefly be from different deployments.
  return prior?.length && prior.length + 1 === run.attempt ? prior : undefined;
}

type AttemptMetrics = Pick<
  Run,
  "seconds" | "input" | "output" | "cost" | "partialUsage"
>;

function attemptTotals(rows: AttemptMetrics[]) {
  const add = (key: "input" | "output" | "cost") =>
    rows.every((r) => r[key] != null)
      ? Number(rows.reduce((n, r) => n + r[key]!, 0).toFixed(8))
      : null;
  return {
    seconds: Number(rows.reduce((n, r) => n + r.seconds, 0).toFixed(2)),
    input: add("input"),
    output: add("output"),
    cost: add("cost"),
    partialUsage: rows.some(
      (r) => r.partialUsage || r.input == null || r.output == null,
    ),
  };
}

export function AttemptHistory({ run, matrix }: { run: Run; matrix: Matrix }) {
  const prior = previousTries(run, matrix);
  if (!prior) return null;
  const tries = [...prior, { ...run, outcome: "Published" }];
  const total = attemptTotals(tries);
  const amount = (n: number | null) =>
    n == null ? "Cost unavailable" : "≈ $" + n.toFixed(4);
  return (
    <details className="retry-log" key={run.id}>
      <summary>
        <History size={15} aria-hidden="true" />
        {tries.length} attempts · {total.seconds.toFixed(2)} s combined
      </summary>
      <ol>
        {tries.map((item, i) => (
          <li key={i}>
            <strong>
              Try {i + 1} · {item.outcome}
            </strong>
            <span>{item.seconds.toFixed(2)} s</span>
            <span>
              {item.input == null || item.output == null
                ? "Token counts unavailable"
                : count(item.input) + " in · " + count(item.output) + " out"}
            </span>
            <span>
              {amount(item.cost)}
              {item.partialUsage && " · partial"}
            </span>
          </li>
        ))}
      </ol>
      <p>
        {total.cost != null
          ? "Estimated across attempts " +
            amount(total.cost) +
            (total.partialUsage ? " (partial)." : ".")
          : "Some attempts lack a cost estimate."}{" "}
        Measurements below cover the published attempt only.
      </p>
    </details>
  );
}

function exportRows(rows: Run[], tasks: Map<string, Prompt>, matrix: Matrix) {
  const fields: (keyof Run)[] = [
    "id",
    "prompt",
    "model",
    "company",
    "agent",
    "agentVersion",
    "capture",
    "effort",
    "started",
    "iteration",
    "attempt",
    "protocol",
    "variant",
    "limitSeconds",
    "seconds",
    "wallSeconds",
    "wallSecondsEstimated",
    "wallClockAdjusted",
    "timingComparable",
    "timingNote",
    "savedSeconds",
    "input",
    "cached",
    "output",
    "reasoning",
    "total",
    "calls",
    "usageReports",
    "turnAcceptedSeconds",
    "firstUsageSeconds",
    "lastUsageSeconds",
    "workerLimit",
    "hostCores",
    "hostLoad1",
    "hostLoad1Max",
    "hostLoadOverride",
    "partialUsage",
    "cost",
    "estimate",
    "interruption",
    "exit",
    "bytes",
    "lines",
    "promptHash",
    "engineHash",
    "assetHash",
    "sha256",
  ];
  const table = [
    [
      "title",
      "area",
      "topic",
      "playable",
      "browser_errors",
      "fps",
      "fps_reliable",
      "capture_mode",
      "checks",
      ...fields,
      "priorOutcomes",
      "priorSeconds",
      "priorInput",
      "priorOutput",
      "priorCost",
      "priorUsagePartial",
    ],
    ...rows.map((r) => {
      const p = tasks.get(r.prompt)!;
      const prior = previousTries(r, matrix);
      const extra = prior && attemptTotals(prior);
      return [
        p.name,
        p.class,
        p.subclass,
        playable(r),
        r.test?.errors,
        r.test?.performanceReliable === false ? null : r.test?.fps,
        r.test?.performanceReliable,
        r.test?.captureMode,
        r.test?.checks
          ?.map((check) => `${check.name}: ${check.status}`)
          .join("; "),
        ...fields.map((k) =>
          k === "attempt" && r.agent === "Codex" ? (r.attempt ?? 1) : r[k],
        ),
        prior?.map((t) => t.outcome).join(" / "),
        extra?.seconds,
        extra?.input,
        extra?.output,
        extra?.cost,
        extra?.partialUsage,
      ];
    }),
  ];
  const escape = (v: unknown) => {
    const value = String(v ?? "");
    const text =
      typeof v === "string" && /^[\s]*[=+\-@]/.test(value)
        ? "'" + value
        : value;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const csv =
    table.map((row) => row.map(escape).join(",")).join("\r\n") + "\r\n";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "renderfolio-runs.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export function Measurements({
  runs,
  matched,
  overlapCount,
  excludeOverlap,
  toggleOverlap,
  toggle,
  tasks,
  matrix,
}: {
  runs: Run[];
  matched: boolean;
  overlapCount: number;
  excludeOverlap: boolean;
  toggleOverlap: () => void;
  toggle: () => void;
  tasks: Map<string, Prompt>;
  matrix: Matrix;
}) {
  const reported = runs.filter((r) => r.total != null);
  const partial = reported.filter((r) => r.partialUsage).length;
  const priced = runs.filter((r) => r.cost != null);
  const distinct = new Set(runs.map((r) => r.prompt)).size;
  const cards = [
    [
      "Submissions",
      count(runs.length),
      count(runs.filter(playable).length) +
        " playable · " +
        count(distinct) +
        " prompts",
    ],
    ["Generation time", hours(sum(runs, "seconds")), "Combined across runs"],
    [
      "Reported tokens",
      reported.length ? count(sum(reported, "total")) : "—",
      count(reported.length) + " reported · " + count(partial) + " partial",
    ],
    [
      "Estimated API cost",
      priced.length ? dollars(sum(priced, "cost")) : "—",
      count(priced.length) + " of " + count(runs.length) + " priced",
    ],
  ];
  return (
    <>
      <div className="measure-actions">
        <button aria-pressed={matched} onClick={toggle}>
          <Equal size={16} />
          Matched four-way
        </button>
        <span>
          {matched
            ? "First attempts only · exact inputs, clock and recorder · complete usage"
            : "All selected submissions, including repeated and partial runs"}
        </span>
        <button
          disabled={!runs.length}
          onClick={() => exportRows(runs, tasks, matrix)}
        >
          <Download size={15} />
          Export CSV
        </button>
      </div>
      <div className="measure-cards">
        {cards.map(([title, value, note]) => (
          <div key={title}>
            <small>{title}</small>
            <strong>{value}</strong>
            <small>{note}</small>
          </div>
        ))}
      </div>
      {matched && (
        <section className="matched-summary">
          <h2>Median per prompt</h2>
          <p aria-live="polite">
            {distinct ? (
              <>
                All four models finished the same {distinct}{" "}
                {distinct === 1 ? "prompt" : "prompts"} at xhigh.{" "}
              </>
            ) : (
              "No matching prompts in this selection. "
            )}
            Medians exclude retries, timeouts, browser errors, missing prices
            and unreliable timings, including clock differences over five
            seconds. Older runs may lack wall time. These figures measure
            resource use.
          </p>
          {(overlapCount > 0 || excludeOverlap) && (
            <div className="overlap-filter">
              <label>
                <input
                  type="checkbox"
                  aria-describedby="overlap-help"
                  checked={excludeOverlap}
                  onChange={toggleOverlap}
                />
                Exclude possible browser overlap ({overlapCount}{" "}
                {overlapCount === 1 ? "prompt" : "prompts"})
              </label>
              <a
                href="https://github.com/dmoliveira/renderfolio/blob/main/docs/browser-audit.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                How we checked ↗
              </a>
              <small id="overlap-help">
                A browser from an earlier experiment may have stayed open. This
                filter removes all four results for each affected prompt from
                the statistics and CSV.
              </small>
            </div>
          )}
          {runs.length > 0 && (
            <div className="medians">
              {families.map((f) => {
                const model = matrix.models[f];
                const group = runs.filter((r) => r.model === model);
                return (
                  <div key={f}>
                    <strong>{model}</strong>
                    <span>{count(median(group.map((r) => r.seconds))!)} s</span>
                    <span>
                      {count(median(group.map((r) => r.output!))!)} output
                      tokens
                    </span>
                    <span>{dollars(median(group.map((r) => r.cost!))!)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
      {runs.some((r) => r.sharedDraft) && (
        <p>Totals include the shared draft once per variant.</p>
      )}
    </>
  );
}

export function FirstDelivery({ matrix }: { matrix: Matrix }) {
  const sample = matrix.firstDelivery;
  const n = sample?.prompts.length ?? 0;
  if (!sample || !n) return null;
  const segments = [
    ["finished", "Finished"],
    ["deadline", "At limit"],
    ["held", "Held"],
  ] as const;
  return (
    <details className="delivery">
      <summary>
        <Timer size={15} /> First attempts · 5 minutes · {count(n)} shared
        prompts
      </summary>
      <section>
        <h2>What passed on the first try?</h2>
        <p>
          Each model had five minutes at xhigh with the same inputs. The
          percentage shows how often the first file passed the browser check. A
          later retry never changes this score.
        </p>
        <ul>
          {families.map((key) => {
            const row = sample.outcomes[key];
            const passed = row.finished + row.deadline;
            return (
              <li key={key}>
                <strong>{matrix.models[key]}</strong>
                <b>{((100 * passed) / n).toFixed(1)}% verified</b>
                <div className="distribution" aria-hidden="true">
                  {segments.map(([id]) => (
                    <i key={id} className={id} style={{ flexGrow: row[id] }} />
                  ))}
                </div>
                <div className="delivery-counts">
                  {segments.map(([id, label]) => (
                    <span key={id}>
                      <i className={id} />
                      {label} <b>{row[id]}</b>
                    </span>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
        <p>
          <strong>Finished</strong> and <strong>At limit</strong> both passed.
          The first group finished normally. The second saved a working file
          before time ran out.
          <strong> Held</strong> means no file passed. We exclude groups with
          missing attempts, different settings or collection errors. Open the
          results to judge quality.
        </p>
      </section>
    </details>
  );
}

export function AttemptSummary({
  matrix,
  open,
  toggle,
}: {
  matrix: Matrix;
  open: boolean;
  toggle: () => void;
}) {
  if (!matrix.attempts) return null;
  return (
    <details className="attempts" open={open}>
      <summary
        onClick={(e) => {
          e.preventDefault();
          toggle();
        }}
      >
        <History size={15} /> All attempts and retry costs
      </summary>
      <p>
        Totals cover every finished attempt in the four-model track, including
        held results and earlier attempts. Time is the sum of individual runs.
        Partial counts stop at the last usage report. Missing usage and prices
        are excluded.
      </p>
      <div className="table">
        <table aria-label="Attempts by model">
          <thead>
            <tr>
              {[
                "Model",
                "Finished",
                "First try verified",
                "Retries",
                "Held attempts",
                "At time limit",
                "Elapsed",
                "Tokens",
                "Partial",
                "Priced",
                "Est. USD",
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {families.map((f) => {
              const v = matrix.attempts![f];
              return (
                <tr key={f}>
                  <td>{matrix.models[f]}</td>
                  <td>{v.finished}</td>
                  <td>{v.firstPass}</td>
                  <td>{v.retried}</td>
                  <td>{v.failed}</td>
                  <td>{v.timedOut}</td>
                  <td>{hours(v.seconds)}</td>
                  <td>{v.reported ? count(v.tokens) : "—"}</td>
                  <td>
                    {v.partial} / {v.reported}
                  </td>
                  <td>
                    {v.priced} / {v.finished}
                  </td>
                  <td>{v.priced ? dollars(v.cost) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {open && <HeldAttempts matrix={matrix} />}
    </details>
  );
}
