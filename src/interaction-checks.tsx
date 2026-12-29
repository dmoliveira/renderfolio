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
