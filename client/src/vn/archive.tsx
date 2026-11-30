import { Component, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import OpenWaterExperience from "../features/open-water/OpenWaterExperience";
import ScrollDive from "../features/scroll-dive/ScrollDive";
import "./archive.css";

const archiveHashes = new Set([
  "voyage", "descent", "dive-surface", "dive-connections", "dive-fieldwork", "dive-depth",
  "dive-link-surface", "dive-link-connections", "dive-link-fieldwork", "dive-link-depth",
]);
const mounted = new WeakMap<HTMLElement, Promise<void>>();
const home = import.meta.env.BASE_URL;

class ArchiveBoundary extends Component<{ children: ReactNode; onReady: () => void; onClose: () => void; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onReady(); this.props.onFailure(); }
  render() {
    return this.state.failed ? <section className="archive-failure" role="status" tabIndex={-1}>
      <h2>The expedition couldn’t load.</h2>
      <p>The field guide and every project are still available. Reload this page to try the expedition again.</p>
      <button type="button" onClick={this.props.onClose}>Close expedition</button>
      <p><a href={`${home}#work`}>Read the work</a> · <a href={`${home}#contact`}>Contact Tejass</a></p>
    </section> : this.props.children;
  }
}

function Archive({ onReady, onClose }: { onReady: () => void; onClose: () => void }) {
  const [descentActive, setDescentActive] = useState(false);
  useEffect(() => {
    let frame = 0;
    const align = (first = false) => {
      if (!first && !archiveHashes.has(location.hash.slice(1))) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const fragment = location.hash.slice(1);
        const target = document.getElementById(archiveHashes.has(fragment) ? fragment : "voyage");
        target?.scrollIntoView({ behavior: "instant", block: "start" });
        const focus = target?.matches("a, button") ? target
          : target?.id === "voyage" ? document.getElementById("take-helm")
          : target?.querySelector<HTMLElement>(".sd-story-link");
        focus?.focus({ preventScroll: true });
      });
    };
    align(true);
    onReady();
    const hashChange = () => align();
    window.addEventListener("hashchange", hashChange);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("hashchange", hashChange); };
  }, [onReady]);
  return <div className="vn-archive-world">
    <div className="archive-session-bar">
      <button type="button" onClick={onClose}>Close expedition</button>
      <a href={`${home}#work`}>Return to the work ↗</a>
      <p>Leaving this page may restart the voyage. The portfolio is always available without playing.</p>
    </div>
    <OpenWaterExperience presentationPaused={descentActive} />
    <ScrollDive onSceneActive={setDescentActive} />
  </div>;
}

/** Imported only after the archive's explicit Launch action. */
export function launchArchive(container: HTMLElement): Promise<void> {
  const existing = mounted.get(container);
  if (existing) return existing;
  if (!container.isConnected) return Promise.reject(new Error("The expedition's container is no longer on the page."));
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const root = createRoot(container);
  const resize = () => container.style.setProperty("--archive-width", `${document.documentElement.clientWidth}px`);
  resize();
  window.addEventListener("resize", resize);
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  const ready = () => { resize(); resolve(); };
  mounted.set(container, promise);
  const close = () => {
    root.unmount();
    window.removeEventListener("resize", resize);
    container.style.removeProperty("--archive-width");
    mounted.delete(container);
    container.dispatchEvent(new CustomEvent("archive:closed", { bubbles: true }));
    if (opener?.isConnected && !opener.matches(":disabled")) {
      opener.focus({ preventScroll: true });
      opener.scrollIntoView({ behavior: "instant", block: "center" });
    }
  };
  const failed = () => container.dispatchEvent(new CustomEvent("archive:failed", { bubbles: true }));
  root.render(<ArchiveBoundary onReady={ready} onClose={close} onFailure={failed}><Archive onReady={ready} onClose={close} /></ArchiveBoundary>);
  return promise;
}
