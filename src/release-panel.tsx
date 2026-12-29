import React, { useState } from "react";
import { ArrowUpRight, ChevronDown, GitBranch, Milestone } from "lucide-react";
import index from "../docs/releases/README.md?raw";
import {
  parseReleaseIndex,
  releaseLink,
  releaseText,
} from "./release-notes.js";
import "./release-panel.css";

const { releases, updates, history } = parseReleaseIndex(index);
const format = (n: number) => n.toLocaleString("en-US");
const git = "https://github.com/dmoliveira/renderfolio";

function TextLinks({ text }: { text: string }) {
  return (
    <>
      {releaseText(text).map(({ label, href }, i) =>
        href ? (
          <a
            key={i}
            href={href}
            {...(href.startsWith("./")
              ? {}
              : { target: "_blank", rel: "noreferrer" })}
          >
            {label}
          </a>
        ) : (
          label
        ),
      )}
    </>
  );
}

export function ReleasePanel({
  open,
  toggle,
  verified,
  sets,
  total,
}: {
  open: boolean;
  toggle: () => void;
  verified: number;
  sets: number;
  total: number;
}) {
  const [all, setAll] = useState(false);
  const latest = releases[0];
  if (!latest) return null;
  const delta = verified - latest.verified;
  const rows = all ? updates : updates.slice(0, 3);
  const milestones = [
    {
      tag: "Live",
      verified,
      sets,
      date: "Current snapshot",
      note: "",
      href: releaseLink("README.md")!,
    },
    ...releases.map((r) => ({ ...r, href: git + "/releases/tag/" + r.tag })),
  ];
  const maximum = Math.max(1, total);
  return (
    <section className="release-notes" aria-label="Release history">
      <button
        className="release-toggle"
        aria-controls="release-panel"
        aria-expanded={open}
        onClick={toggle}
      >
        <Milestone size={17} aria-hidden="true" />
        <strong>Release notes</strong>
        <span>
          {delta > 0
            ? format(delta) + " new verified results since " + latest.tag
            : "Latest release · " + latest.tag}
        </span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      <div id="release-panel" hidden={!open}>
        {open && (
          <div className="release-columns">
            <div>
              <h3>
                {updates.length ? "Since " + latest.tag : "Latest release"}
              </h3>
              {rows.length ? (
                <ol className="release-feed">
                  {rows.map(({ note, date, verified: count }, i) => {
                    const change =
                      count - (updates[i + 1]?.verified ?? latest.verified);
                    return (
                      <li key={date + note}>
                        <div>
                          <time>{date}</time>
                          {change !== 0 && (
                            <small>
                              {change > 0 ? "+" : ""}
                              {format(change)} verified
                            </small>
                          )}
                        </div>
                        <p>
                          <TextLinks text={note} />
                        </p>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p>{latest.note}</p>
              )}
              {updates.length > 3 && (
                <button
                  className="show-releases"
                  aria-expanded={all}
                  onClick={() => setAll(!all)}
                >
                  {all
                    ? "Show less"
                    : "Show all " + updates.length + " updates"}
                </button>
              )}
            </div>
            <div className="release-milestones">
              <h3>Four-model benchmark</h3>
              <small className="release-total">
                Coverage out of {format(total)} possible results
              </small>
              {milestones.map((row) => (
                <div className="release-milestone" key={row.tag}>
                  <div>
                    <a href={row.href} target="_blank" rel="noreferrer">
                      {row.tag} <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                    <span>
                      {format(row.sets)} sets · {format(row.verified)} verified
                    </span>
                  </div>
                  <div
                    className="release-meter"
                    role="meter"
                    aria-label={row.tag + " verified results"}
                    aria-valuemin={0}
                    aria-valuemax={maximum}
                    aria-valuenow={Math.min(row.verified, maximum)}
                  >
                    <i
                      style={{
                        width:
                          (100 * Math.min(row.verified, maximum)) / maximum +
                          "%",
                      }}
                    />
                  </div>
                  <small>
                    {row.date}
                    {row.note && " · " + row.note}
                  </small>
                </div>
              ))}
              <div className="release-archive">
                <h3>
                  <GitBranch size={14} aria-hidden="true" /> Commit history
                </h3>
                {history.map((row) => (
                  <a
                    key={row.file}
                    href={releaseLink(row.file)!}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {row.dates} <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
