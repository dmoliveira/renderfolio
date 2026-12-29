import { Check, ChevronDown, CircleHelp, TriangleAlert } from "lucide-react";
import type { Run } from "./types";

const states = [
  { key: "failed", label: "Failed", Icon: TriangleAlert },
  { key: "inconclusive", label: "Inconclusive", Icon: CircleHelp },
  { key: "passed", label: "Passed", Icon: Check },
] as const;

function groups(run: Run) {
  return states
    .map((state) => ({
      ...state,
      checks: run.test?.checks?.filter((c) => c.status === state.key) ?? [],
    }))
    .filter((s) => s.checks.length);
}

export function CheckNotice({ run }: { run: Run }) {
  const first = groups(run)[0];
  if (!first || first.key === "passed") return null;
  const message = first.label + " interaction check · " + first.checks[0].name;
  return (
    <first.Icon
      className={"check-notice " + first.key}
      size={15}
      role="img"
      aria-label={message}
    >
      <title>{message}</title>
    </first.Icon>
  );
}

export function InteractionChecks({ run }: { run: Run }) {
  const results = groups(run);
  if (!results.length) return null;
  return (
    <details className="interaction-checks" open={results[0].key !== "passed"}>
      <summary>
        <ChevronDown size={15} aria-hidden="true" />
        <strong>Interaction checks</strong>
        <span className="check-summary">
          {results.map(({ key, checks }) => (
            <span className={key} key={key}>
              {checks.length} {key}
            </span>
          ))}
        </span>
      </summary>
      <ul>
        {results.map(({ key, label, Icon, checks }) =>
          checks.map(({ name }) => (
            <li key={name}>
              <span className={key}>
                <Icon size={15} aria-hidden="true" />
                {label}
              </span>
              {name}
            </li>
          )),
        )}
      </ul>
      <small>
        Only the listed actions were tested. Inconclusive means the browser
        could not confirm the result.
      </small>
    </details>
  );
}

export function CheckCell({ run, open }: { run: Run; open: () => void }) {
  const result = groups(run);
  if (!result.length)
    return (
      <span
        className="checks-none"
        title="No interaction checks recorded"
        aria-label="No interaction checks"
      >
        No checks
      </span>
    );
  const issues = result.filter((g) => g.key !== "passed");
  const visible = issues.length ? issues : result;
  return (
    <button
      type="button"
      className="row-checks"
      onClick={open}
      title={visible.map((g) => g.checks[0].name).join(" · ")}
      aria-label={
        "Open " +
        run.model +
        " interaction checks, " +
        result.map((g) => g.checks.length + " " + g.key).join(", ")
      }
    >
      {visible.map(({ Icon, checks, key }) => (
        <span key={key} className={key}>
          <Icon size={14} aria-hidden="true" />
          {checks.length} {key}
        </span>
      ))}
    </button>
  );
}

export function CheckPicker({
  selection,
  matched,
  change,
}: {
  selection: ReturnType<typeof import("./check-filter.js").filterChecks>;
  matched: boolean;
  change: (value: string) => void;
}) {
  const unit = matched ? "prompt" : "result";
  const n = (i: number) => i.toLocaleString("en-US");
  return (
    <div className="check-picker">
      <label>
        Interaction checks
        <select
          value={selection.scope}
          onChange={(e) => change(e.target.value)}
          aria-label="Interaction checks"
          aria-describedby="checks-help"
        >
          {selection.choices.map((item) => (
            <option value={item.value} key={item.value}>
              {item.label} ({n(item.count)})
            </option>
          ))}
        </select>
      </label>
      <div>
        <span aria-live="polite">
          {n(selection.checked)} of {n(selection.total)} {unit}
          {selection.total === 1 ? "" : "s"} with checks · {n(selection.review)}{" "}
          to review
        </span>
        <small id="checks-help">
          {matched
            ? "Matched prompts keep all four models. “All passed” requires checks on each."
            : "Select a check to see what failed or was inconclusive."}
        </small>
      </div>
    </div>
  );
}
