import { createRoot } from "react-dom/client";
import { Waves, RefreshCw } from "lucide-react";
import { load } from "../../../packages/contracts";
import "@fontsource-variable/manrope";
import "@fontsource/ibm-plex-mono/400.css";
import "./style.css";

const params = new URLSearchParams(location.search);
const routes = {
  journey: {
    name: "Ocean journey",
    open: async () => {
      const [pack, { Journey }] = await Promise.all([
        load(),
        import("./journey/Journey"),
      ]);
      return <Journey pack={pack} />;
    },
  },
  sound: {
    name: "Sound map",
    open: async () => (await import("./sound/Sound")).sound(),
  },
  notebook: {
    name: "Research notebook",
    open: async () => {
      const { Notebook } = await import("./notebook/Notebook");
      return <Notebook />;
    },
  },
  expedition: {
    name: "Expedition",
    open: async () => {
      const [pack, { Log }] = await Promise.all([
        load(),
        import("./expedition/Log"),
      ]);
      return <Log pack={pack} />;
    },
  },
  dive: {
    name: "Dive",
    open: async () => {
      const [pack, { dive }] = await Promise.all([
        load(),
        import("./dive/Dive"),
      ]);
      return dive(pack);
    },
  },
  explore: {
    name: "Expedition",
    open: async () => (await import("./life/Explore")).explore(),
  },
  canyon: {
    name: "Release",
    open: async () => {
      const [pack, { canyon }] = await Promise.all([load(), import("./main")]);
      return canyon(pack);
    },
  },
};
const view = params.get("view");
const key =
  !params.size ||
  view === "journey" ||
  (!view && ["fin", "rov"].includes(params.get("study") ?? ""))
    ? "journey"
    : view === "sound" ||
        view === "notebook" ||
        view === "expedition" ||
        view === "dive"
      ? view
      : params.has("explore")
        ? "explore"
        : "canyon";
const route = routes[key];
const title =
  key === "canyon"
    ? "Canyon atlas"
    : key === "explore"
      ? "Ocean atlas"
      : route.name;
document.title = `SeaWatch · ${title}`;
const container = document.getElementById("root");
if (!container) throw Error("Missing root");
const root = createRoot(container);
const pinned = params.has("snapshot") || params.has("release");
function start() {
  root.render(
    <main role="status" className="loading opening">
      <Waves aria-hidden="true" />
      Opening {title}…
    </main>,
  );
  route
    .open()
    .then((screen) => root.render(screen))
    .catch(() => {
      root.render(
        <main className="loading recovery">
          <section>
            <div className="eyebrow">
              <Waves /> SeaWatch
            </div>
            <h1>{route.name} unavailable</h1>
            <p role="alert">
              {key === "notebook"
                ? "Unable to open the notebook. Reconnect and reload."
                : pinned
                  ? "This linked snapshot could not be loaded or verified. Your link is preserved."
                  : "SeaWatch couldn’t open the requested data. Check your connection or the local data pack."}
            </p>
            <button
              type="button"
              className="action"
              onClick={() => location.reload()}
            >
              <RefreshCw /> Try again
            </button>
            <div className="recoveryLinks">
              {key === "canyon" ? (
                pinned && <a href="?view=atlas">Load latest release</a>
              ) : (
                <a href="?view=atlas">Return to canyon</a>
              )}
              {key !== "notebook" && (
                <a href="?view=notebook">Open local notebook</a>
              )}
            </div>
          </section>
        </main>,
      );
    });
}
start();
