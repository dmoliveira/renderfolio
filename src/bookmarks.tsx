import { Bookmark } from "lucide-react";
import { useEffect, useState } from "react";
import type { Prompt } from "./types";

const key = "rf.saved";
function read(prompts: Map<string, Prompt>) {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(data))
      return new Set<string>(data.filter((id) => prompts.has(id)));
  } catch {
    // The current tab still works when browser storage is disabled.
  }
  return new Set<string>();
}

export function useBookmarks(prompts: Map<string, Prompt>) {
  const [saved, set] = useState(() => read(prompts));
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) set(read(prompts));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [prompts]);
  function toggle(id: string) {
    const next = new Set(saved);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify([...next]));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  return { saved, toggle, temporary };
}
export type Bookmarks = ReturnType<typeof useBookmarks>;

export function SaveButton({
  prompt,
  bookmarks,
  current = false,
}: {
  prompt: Prompt;
  bookmarks: Bookmarks;
  current?: boolean;
}) {
  const saved = bookmarks.saved.has(prompt.id);
  const action = saved ? "Remove bookmark" : "Save prompt";
  return (
    <button
      className="save-prompt"
      aria-label={current ? "Bookmark prompt" : "Bookmark " + prompt.name}
      aria-pressed={saved}
      title={action + (current ? " (B)" : "")}
      onClick={() => bookmarks.toggle(prompt.id)}
    >
      <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
