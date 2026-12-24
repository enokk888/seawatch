import { recordings } from "../../../../packages/science/lost";
import { remember } from "../../../../packages/science/tide";
import {
  append,
  type Chapter,
  type Entry,
} from "../../../../packages/science/diary";
export type { Chapter } from "../../../../packages/science/diary";
const prefix = "seawatch:chapter:1:";
export function heading(c: Chapter) {
  const first = (kind: Entry["kind"]) =>
    c.entries.find((e) => e.kind === kind)?.label;
  return (
    c.title.trim() ||
    c.entries.find((e) => e.region)?.region ||
    first("moment") ||
    first("discovery") ||
    c.entries.filter((e) => e.kind === "place").at(-1)?.label ||
    "My dive"
  );
}
export function summary(c: Chapter) {
  const places = c.entries.filter((e) => e.kind === "place");
  const finds = c.entries
    .filter((e) => e.kind === "discovery")
    .map((e) => e.label);
  const visitors = c.entries
    .filter((e) => e.kind === "moment")
    .map((e) => e.label);
  const list = new Intl.ListFormat("en");
  const deepest = Math.max(0, ...places.map((p) => p.depth ?? 0));
  const previews = c.entries
    .filter((e) => e.kind === "preview")
    .map((e) => e.label);
  const reef = places[0]?.label === "Lacaze-Duthiers Canyon";
  const creatures: Record<string, string> = {
    "European squid": "a European squid",
    "Cold-water coral": "cold-water coral",
    "Rainbow wrasse": "a rainbow wrasse",
    "European hake": "a European hake",
    Salema: "salema",
    "Practice observation": "a practice observation",
  };
  return [
    places[0]?.region
      ? `I began at ${places[0].label} in ${places[0].region}.`
      : deepest
        ? `I entered the canyon at ${places[0].depth} m.`
        : reef
          ? "I began in the waters of Lacaze-Duthiers Canyon."
          : places.length
            ? `I started at ${places[0].label}.`
            : "",
    deepest
      ? places.length > 1
        ? `I reached ${places.length} stops on the descent.`
        : ""
      : places.length > 1
        ? "From there I explored " +
          list.format(places.slice(1).map((e) => e.label)) +
          "."
        : "",
    c.entries.some((e) => e.kind === "swim")
      ? "I left the guided view to swim freely."
      : "",
    finds.length
      ? `I found ${list.format(finds.map((f) => (Object.hasOwn(creatures, f) ? creatures[f] : f)))}.`
      : "",
    deepest ? `My deepest stop was ${deepest} m below the surface.` : "",
    previews.length ? `I previewed ${list.format(previews)}.` : "",
    visitors.length ? `I caught a glimpse of ${list.format(visitors)}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export class Diary {
  readonly id = crypto.getRandomValues(new Uint32Array(4)).join("-");
  private active?: Chapter;
  private baseline = new Map<string, string>();
  private stale(id: string) {
    if (localStorage.getItem(prefix + id) === (this.baseline.get(id) ?? null))
      return false;
    this.warning =
      "This chapter changed in another tab. Download your copy before reloading.";
    return true;
  }
  private removed = false;
  get deleted() {
    return this.removed;
  }
  keep(note: NonNullable<Entry["evidence"]>) {
    if (this.removed) return "This chapter was deleted.";
    if (
      !this.active?.entries.some(
        (e) =>
          e.evidence?.title === note.title &&
          e.evidence.source === note.source &&
          e.evidence.origin === note.origin,
      )
    ) {
      this.record({ kind: "regional", label: note.title, evidence: note });
    }
    return this.warning || "Saved in journal";
  }
  warning = "";
  constructor(
    private revision: string,
    readonly synthetic: boolean,
  ) {}
  record(entry: Entry) {
    if (this.removed) return;
    const c = this.active ?? {
      id: this.id,
      revision: this.revision,
      synthetic: this.synthetic,
      started: Date.now(),
      title: "",
      notes: "",
      entries: [],
    };
    const entries = append(c.entries, entry);
    if (entries !== c.entries) this.write({ ...c, entries });
  }
  write(c: Chapter) {
    if (c.id === this.id) this.active = c;
    try {
      if (this.stale(c.id)) return false;
      const data = JSON.stringify(c);
      localStorage.setItem(prefix + c.id, data);
      this.baseline.set(c.id, data);
      return true;
    } catch {
      this.warning =
        "Could not save this chapter. Download a copy before leaving or check site storage.";
      return false;
    }
  }
  erase(c: Chapter) {
    try {
      if (this.stale(c.id)) return false;
      localStorage.removeItem(prefix + c.id);
      this.baseline.delete(c.id);
      if (this.id === c.id) {
        this.active = undefined;
        this.removed = true;
      }
      return true;
    } catch {
      this.warning = "Could not delete the chapter. Check site permissions.";
      return false;
    }
  }
  recovered() {
    return recordings(this.read(false), this.synthetic);
  }
  wreckMemory() {
    return remember(this.read(false), this.id, this.synthetic);
  }
  read(trackEdits = true) {
    const items: Chapter[] = [];
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(prefix) || key === prefix + this.active?.id)
          continue;
        try {
          const data = localStorage.getItem(key) ?? "null";
          const c = JSON.parse(data);
          if (
            !c ||
            key !== prefix + c.id ||
            typeof c.title !== "string" ||
            typeof c.notes !== "string" ||
            typeof c.synthetic !== "boolean" ||
            typeof c.started !== "number" ||
            !Number.isFinite(new Date(c.started).getTime()) ||
            !Array.isArray(c.entries) ||
            !c.entries.every(
              (e: Entry) =>
                [
                  "footage",
                  "regional",
                  "map",
                  "sample",
                  "place",
                  "discovery",
                  "moment",
                  "preview",
                  "swim",
                ].includes(e.kind) &&
                typeof e.label === "string" &&
                (e.region === undefined || typeof e.region === "string") &&
                (e.depth === undefined || Number.isFinite(e.depth)),
            )
          )
            throw Error();
          if (trackEdits) this.baseline.set(c.id, data);
          items.push(c);
        } catch {
          this.warning = "Some chapters could not be read in this browser.";
        }
      }
    } catch {
      this.warning =
        "Journal storage is unavailable. Download this chapter before leaving.";
    }
    if (this.active) items.push(this.active);
    return items.sort((a, b) => b.started - a.started);
  }
}
