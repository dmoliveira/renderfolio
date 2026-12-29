import { useState } from "react";
import { families, type HeldTotals, type Matrix } from "./types";
import "./held-attempts.css";

const options = {
  count: "Attempts",
  seconds: "Elapsed time",
  input: "Input tokens",
  output: "Output tokens",
  cost: "Est. USD",
};
type Metric = keyof typeof options;
const integer = Intl.NumberFormat("en-US");
const length = (seconds: number) =>
  Math.floor(seconds / 60) +
  "m " +
  String(Math.floor(seconds % 60)).padStart(2, "0") +
  "s";
function reading(value: HeldTotals | undefined, metric: Metric) {
  if (!value)
    return {
      text: metric === "count" ? "0" : "—",
      amount: 0,
      title: "No attempts",
    };
  const n = value[metric];
  const coverage =
    metric === "count"
      ? value.count
      : metric === "seconds"
        ? value.timed
        : metric === "cost"
          ? value.priced
          : value.reported;
  const partial =
    metric === "cost"
      ? value.partialPrices
      : metric === "output" || metric === "input"
        ? value.partial
        : 0;
  const title =
    coverage +
    " of " +
    value.count +
    " measured" +
    (partial ? ", " + partial + " partial" : "");
  if (!coverage) return { text: "—", amount: 0, title };
  const suffix = coverage < value.count || partial ? "*" : "";
  const display =
    metric === "seconds"
      ? length(n)
      : metric === "cost"
        ? n > 0 && n < 0.0001
          ? "<$0.0001"
          : "$" + n.toFixed(4)
        : integer.format(n);
  return { amount: n, text: display + suffix, title };
}

export function HeldAttempts({ matrix }: { matrix: Matrix }) {
  const [metric, setMetric] = useState<Metric>("count");
  const breakdown = matrix.heldBreakdown;
  if (!breakdown || !Object.keys(breakdown).length) return null;
  const rows = Object.entries(breakdown)
    .map(([reason, byModel]) => ({
      reason,
      values: families.map((key) => reading(byModel[key], metric)),
      count: Object.values(byModel).reduce((n, v) => n + v.count, 0),
    }))
    .sort((a, b) => b.count - a.count);
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const active = Object.values(matrix.states).reduce(
    (sum, row) => sum + families.filter((key) => row[key] === "held").length,
    0,
  );
  const peak = Math.max(
    ...rows.flatMap((row) => row.values.map((x) => x.amount)),
  );
  return (
    <section className="held-breakdown" aria-label="Why attempts were held">
      <div className="held-top">
        <h3>Why attempts were held</h3>
        <select
          aria-label="Held attempt metric"
          value={metric}
          onChange={(e) => setMetric(e.target.value as Metric)}
        >
          {(Object.keys(options) as Metric[]).map((k) => (
            <option key={k} value={k}>
              {options[k]}
            </option>
          ))}
        </select>
      </div>
      <p>
        {integer.format(total)} held attempts include earlier tries.{" "}
        <a href="./?tab=Progress&status=held">
          {integer.format(active)} results still held
        </a>
        . Recording stops at the disk reserve are excluded from timing
        comparisons.
      </p>
      <div
        className="table"
        tabIndex={0}
        role="region"
        aria-label="Held attempts by model"
      >
        <table
          data-metric={metric}
          aria-label={options[metric] + " by cause and model"}
        >
          <thead>
            <tr>
              <th scope="col">Cause</th>
              {families.map((key) => (
                <th key={key} scope="col" title={matrix.models[key]}>
                  {key[0].toUpperCase() + key.slice(1)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.reason}>
                <th scope="row">{row.reason}</th>
                {row.values.map(({ amount, text, title }, i) => (
                  <td key={families[i]} title={title} data-family={families[i]}>
                    <div className="held-cell">
                      <i
                        aria-hidden="true"
                        style={{
                          width: (peak ? (amount / peak) * 100 : 0) + "%",
                        }}
                      />
                      <b>{text}</b>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small aria-live="polite">
        {metric === "count"
          ? "Each attempt appears once under its recorded cause."
          : "* Partial or incomplete coverage. A dash means no measurement."}
        {metric === "cost" &&
          " Estimates use reported tokens at API rates. Subscription charges are unknown."}
        {metric === "input" && " Input includes cached tokens."}
        {metric === "output" && " Output includes reasoning tokens."}
        {metric === "seconds" &&
          " Times add individual runs, including overlapping ones."}
      </small>
    </section>
  );
}
