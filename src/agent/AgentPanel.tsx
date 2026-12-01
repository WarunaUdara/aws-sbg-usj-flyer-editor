import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import type { StudioApi, StudioExportResult, StudioSummary } from "../editor/studio-engine.js";

type PanelTab = "templates" | "export" | "project" | "api";

const BASE_TEMPLATES = [
  { id: "meetup", name: "Cloud application meetup", note: "Speaker flyer with portrait" },
  { id: "speaker", name: "Speaker spotlight", note: "Portrait-led event layout" },
  { id: "workshop", name: "Cloud workshop", note: "Centred workshop poster" },
  { id: "minimal", name: "Builder announcement", note: "Grid with geometric accent" },
  { id: "blank", name: "Blank grid", note: "Empty mathematically square grid" },
];

const LOGO_FILES = [
  { name: "AWS white · SVG", file: "assets/aws-logo-white.svg" },
  { name: "AWS dark · SVG", file: "assets/aws-logo-dark.svg" },
  { name: "AWS white · WebP", file: "assets/aws-logo-white.webp" },
  { name: "AWS dark · WebP", file: "assets/aws-logo-dark.webp" },
];

const API_METHODS = [
  ["getProject()", "Current project as a portable JSON object."],
  ["loadProject(json)", "Validate and load a project object or JSON string."],
  ["loadTemplate(id)", "Base id or reference id such as ref0."],
  ["loadReferenceTemplate(i)", "Load editable reference layout 0–9."],
  ["listTemplates()", "All 15 template ids and metadata."],
  ["exportImage(format, scale)", "png, jpg or svg at 0.25×–4×. Returns a data URL."],
  ["exportSVG()", "Self-contained SVG string with embedded images."],
  ["exportProject()", "Portable project JSON string."],
  ["getSummary()", "Name, size, tile, object and asset counts."],
  ["undo() / redo()", "History controls."],
  ["setMode(mode)", "select, paint, erase, mask, merge, unmerge, fillregion, marquee."],
  ["rename(name)", "Rename the current project."],
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function triggerDownload(url: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}

function downloadDataUrl(dataUrl: string, filename: string): void {
  if (dataUrl.startsWith("data:image/svg+xml")) {
    const svg = decodeURIComponent(dataUrl.split(",")[1] || "");
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    triggerDownload(url, filename);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  triggerDownload(dataUrl, filename);
}

interface AgentPanelProps {
  api: StudioApi | null;
  open: boolean;
  onClose: () => void;
}

export function AgentPanel({ api, open, onClose }: AgentPanelProps) {
  if (!open) return null;
  return <AgentWorkspace api={api} onClose={onClose} />;
}

function AgentWorkspace({ api, onClose }: Omit<AgentPanelProps, "open">) {
  const [tab, setTab] = useState<PanelTab>("templates");
  const initialSummary = api ? api.getSummary() : null;
  const [summary, setSummary] = useState<StudioSummary | null>(initialSummary);
  const [templates] = useState<Array<Record<string, unknown>>>(
    () => (api?.listTemplates() as unknown as Array<Record<string, unknown>>) ?? [],
  );
  const [toast, setToast] = useState("");
  const [projectText, setProjectText] = useState("");
  const [projectSize, setProjectSize] = useState(0);
  const [name, setName] = useState(initialSummary?.name ?? "");
  const [format, setFormat] = useState<"png" | "jpg" | "svg">("png");
  const [scale, setScale] = useState(2);
  const [exportResult, setExportResult] = useState<StudioExportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const say = (message: string) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  };

  useEffect(() => {
    const guard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.target instanceof HTMLElement && event.target.closest(".agent-panel")) {
        event.stopPropagation();
      }
    };
    document.addEventListener("keydown", guard, true);
    return () => document.removeEventListener("keydown", guard, true);
  }, [onClose]);

  useEffect(() => {
    return () => clearTimeout(toastTimer.current);
  }, []);

  const references = useMemo(
    () => templates.filter((item) => item.kind === "reference"),
    [templates],
  );

  const loadTemplate = (id: string) => {
    if (!api) return;
    try {
      api.loadTemplate(id);
      setSummary(api.getSummary());
      setName(api.getSummary().name);
      setExportResult(null);
      say(`Loaded ${id === "blank" ? "a blank grid" : id}`);
    } catch (error) {
      say(error instanceof Error ? error.message : "Template failed to load");
    }
  };

  const refreshProject = () => {
    if (!api) return;
    const json = api.exportProject();
    setProjectText(json);
    setProjectSize(new Blob([json]).size);
    setSummary(api.getSummary());
  };

  const applyProject = () => {
    if (!api) return;
    try {
      const result = api.loadProject(projectText);
      setSummary(result.summary);
      setName(result.summary.name);
      setExportResult(null);
      say("Project validated and loaded");
    } catch (error) {
      say(error instanceof Error ? error.message : "Project JSON is not valid");
    }
  };

  const copyProject = async () => {
    if (!api) return;
    const json = api.exportProject();
    setProjectText(json);
    setProjectSize(new Blob([json]).size);
    try {
      await navigator.clipboard.writeText(json);
      say("Project JSON copied");
    } catch {
      say("Clipboard blocked — use Download instead");
    }
  };

  const downloadProject = () => {
    if (!api) return;
    const json = api.exportProject();
    triggerDownload(
      URL.createObjectURL(new Blob([json], { type: "application/json" })),
      `${name.replace(/[^a-z0-9 _-]/gi, "").replace(/\s+/g, "_") || "builder_flyer"}.builder.json`,
    );
    say("Portable project downloaded");
  };

  const openProjectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !api) return;
    try {
      const result = api.loadProject(await file.text());
      setSummary(result.summary);
      setName(result.summary.name);
      setExportResult(null);
      say(`Opened ${file.name}`);
    } catch (error) {
      say(error instanceof Error ? error.message : "Not a Builder Studio project");
    }
  };

  const runExport = async () => {
    if (!api) return;
    setBusy(true);
    try {
      const result = await api.exportImage(format, format === "svg" ? 1 : scale, 95);
      setExportResult(result);
      say(`Rendered ${result.width} × ${result.height} ${result.format.toUpperCase()}`);
    } catch (error) {
      say(error instanceof Error ? error.message : "Export failed");
    } finally {
      setBusy(false);
    }
  };

  const rename = () => {
    if (!api) return;
    try {
      const result = api.rename(name);
      setName(result.name);
      setSummary(api.getSummary());
      say("Project renamed");
    } catch (error) {
      say(error instanceof Error ? error.message : "Rename failed");
    }
  };

  const copyBridgeSnippet = async () => {
    const snippet = `const studio = window.BuilderStudio;
studio.loadTemplate("ref0");
const png = await studio.exportImage("png", 2);
console.log(png.filename, png.width, png.height, png.bytes);`;
    try {
      await navigator.clipboard.writeText(snippet);
      say("Bridge snippet copied");
    } catch {
      say("Clipboard blocked");
    }
  };

  return (
    <div
      className="agent-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Agent workspace"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="agent-panel">
        <header className="agent-head">
          <div>
            <p className="agent-kicker">Builder Studio Pro 2</p>
            <h2>Agent workspace</h2>
          </div>
          <button
            type="button"
            className="agent-close"
            onClick={onClose}
            aria-label="Close agent workspace"
          >
            ×
          </button>
        </header>

        <nav className="agent-tabs" aria-label="Agent workspace sections">
          {(["templates", "export", "project", "api"] as PanelTab[]).map((item) => (
            <button
              key={item}
              type="button"
              className={tab === item ? "active" : ""}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="agent-body">
          {tab === "templates" && (
            <>
              <p className="agent-note">
                Load a layout without leaving the workspace. Every reference is an editable grid,
                not a flattened screenshot.
              </p>
              <h3>Base layouts</h3>
              <div className="agent-list">
                {BASE_TEMPLATES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="agent-row"
                    onClick={() => loadTemplate(item.id)}
                  >
                    <span className={`agent-swatch swatch-${item.id}`} aria-hidden="true" />
                    <span>
                      <b>{item.name}</b>
                      <small>{item.note}</small>
                    </span>
                    <span className="agent-use">Use</span>
                  </button>
                ))}
              </div>
              <h3>Reference layouts</h3>
              <div className="agent-grid">
                {references.map((item) => (
                  <button
                    key={String(item.id)}
                    type="button"
                    className="agent-card"
                    onClick={() => loadTemplate(String(item.id))}
                  >
                    <img src={String(item.preview)} alt="" loading="lazy" />
                    <span>{String(item.name)}</span>
                  </button>
                ))}
              </div>
              <h3>Embedded logos</h3>
              <div className="agent-assets">
                {LOGO_FILES.map((item) => (
                  <a key={item.file} href={item.file} download>
                    {item.name}
                  </a>
                ))}
              </div>
            </>
          )}

          {tab === "export" && (
            <>
              <p className="agent-note">
                Rendered from the same vector scene as the canvas. Images keep their original bytes;
                nothing is redrawn or synthesized.
              </p>
              <div className="agent-fields">
                <label>
                  Format
                  <select
                    value={format}
                    onChange={(event) => setFormat(event.target.value as "png" | "jpg" | "svg")}
                  >
                    <option value="png">PNG</option>
                    <option value="jpg">JPEG</option>
                    <option value="svg">SVG</option>
                  </select>
                </label>
                <label>
                  Resolution
                  <select
                    value={scale}
                    disabled={format === "svg"}
                    onChange={(event) => setScale(Number(event.target.value))}
                  >
                    <option value={1}>1×</option>
                    <option value={2}>2×</option>
                    <option value={3}>3×</option>
                    <option value={4}>4×</option>
                  </select>
                </label>
              </div>
              <button
                type="button"
                className="agent-primary"
                onClick={() => void runExport()}
                disabled={busy}
              >
                {busy ? "Rendering…" : "Render preview"}
              </button>
              {exportResult && (
                <div className="agent-preview">
                  <img src={exportResult.dataUrl} alt="Export preview" />
                  <div className="agent-preview-meta">
                    <span>
                      {exportResult.width} × {exportResult.height} ·{" "}
                      {exportResult.format.toUpperCase()}
                      {exportResult.bytes ? ` · ${formatBytes(exportResult.bytes)}` : ""}
                    </span>
                    <button
                      type="button"
                      className="agent-primary"
                      onClick={() => downloadDataUrl(exportResult.dataUrl, exportResult.filename)}
                    >
                      Download
                    </button>
                  </div>
                </div>
              )}
              <p className="agent-fine">
                Raster exports above 8192 px per side or 40 megapixels are rejected by the browser.
                Use SVG for infinite scale.
              </p>
            </>
          )}

          {tab === "project" && (
            <>
              <p className="agent-note">
                The project format is a JSON document with all editable tiles, objects, guides and
                embedded image data. It is the same file the Save project button writes.
              </p>
              <div className="agent-fields">
                <label>
                  Project name
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    onBlur={rename}
                  />
                </label>
              </div>
              {summary && (
                <dl className="agent-stats">
                  <div>
                    <dt>Artboard</dt>
                    <dd>
                      {summary.width} × {summary.height}
                    </dd>
                  </div>
                  <div>
                    <dt>Grid</dt>
                    <dd>{summary.cells} cells</dd>
                  </div>
                  <div>
                    <dt>Tiles</dt>
                    <dd>{summary.tiles}</dd>
                  </div>
                  <div>
                    <dt>Objects</dt>
                    <dd>{summary.objects}</dd>
                  </div>
                  <div>
                    <dt>Assets</dt>
                    <dd>{summary.assets}</dd>
                  </div>
                  <div>
                    <dt>Guides</dt>
                    <dd>{summary.guides}</dd>
                  </div>
                </dl>
              )}
              <div className="agent-actions">
                <button type="button" onClick={() => void copyProject()}>
                  Copy JSON
                </button>
                <button type="button" onClick={downloadProject}>
                  Download
                </button>
                <button type="button" onClick={() => fileInput.current?.click()}>
                  Open file
                </button>
                <button type="button" onClick={refreshProject}>
                  Refresh JSON
                </button>
              </div>
              <input
                ref={fileInput}
                type="file"
                accept=".json,.builder,application/json"
                hidden
                onChange={(event) => void openProjectFile(event)}
              />
              <label className="agent-block">
                Paste project JSON
                <textarea
                  value={projectText}
                  onChange={(event) => {
                    setProjectText(event.target.value);
                    setProjectSize(new Blob([event.target.value]).size);
                  }}
                  spellCheck={false}
                  placeholder='{ "version": 1, "name": "My flyer", ... }'
                />
              </label>
              <div className="agent-actions">
                <button
                  type="button"
                  className="agent-primary"
                  onClick={applyProject}
                  disabled={!projectText.trim()}
                >
                  Validate and apply
                </button>
                <span className="agent-fine">
                  {projectSize ? formatBytes(projectSize) : "No JSON loaded"}
                </span>
              </div>
            </>
          )}

          {tab === "api" && (
            <>
              <p className="agent-note">
                This page is a normal static site. Agents can drive it through the in-page bridge,
                deep links, or the documented project schema — no private API or key required.
              </p>
              <h3>Browser bridge</h3>
              <div className="agent-code">
                <code>window.BuilderStudio</code>
                <button type="button" onClick={() => void copyBridgeSnippet()}>
                  Copy example
                </button>
              </div>
              <table className="agent-api">
                <tbody>
                  {API_METHODS.map(([signature, description]) => (
                    <tr key={signature}>
                      <td>
                        <code>{signature}</code>
                      </td>
                      <td>{description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <h3>Machine-readable files</h3>
              <div className="agent-links">
                <a href="llms.txt">llms.txt</a>
                <a href="templates.json">templates.json</a>
                <a href="schema/project.schema.json">project.schema.json</a>
                <a href="https://github.com/WarunaUdara/aws-sbg-usj-flyer-editor" rel="noreferrer">
                  Source on GitHub
                </a>
              </div>
              <h3>Deep links</h3>
              <pre className="agent-pre">{`?template=meetup
?template=ref0
?fresh=1&template=ref4
?project=./examples/meetup.builder.json`}</pre>
              <p className="agent-fine">
                Add <code>?fresh=1</code> to ignore the browser autosave. Add <code>?project=</code>{" "}
                with a same-origin URL to open a project on load.
              </p>
              <h3>Embedded postMessage</h3>
              <pre className="agent-pre">{`frame.contentWindow.postMessage({
  source: "builder-agent",
  id: "1",
  type: "exportImage",
  format: "png",
  scale: 2
}, "*");`}</pre>
              <p className="agent-fine">
                Replies use <code>source: "builder-studio"</code> and the same id.
              </p>
            </>
          )}
        </div>

        <footer className="agent-foot">
          <span>
            {summary
              ? `${summary.width} × ${summary.height} · ${summary.tiles} tiles`
              : "Connecting to studio…"}
          </span>
          <span className="agent-version">v{api?.version ?? "2.0.0"}</span>
        </footer>
        <div className={`agent-toast ${toast ? "show" : ""}`} role="status">
          {toast}
        </div>
      </section>
    </div>
  );
}
