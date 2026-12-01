export interface StudioTemplate {
  id: string;
  name: string;
  kind: "base" | "reference";
  w?: number;
  h?: number;
  preview?: string;
}

export interface StudioSummary {
  name: string;
  width: number;
  height: number;
  cells: number;
  tiles: number;
  objects: number;
  assets: number;
  guides: number;
  background: string;
}

export interface StudioExportResult {
  format: string;
  width: number;
  height: number;
  bytes?: number;
  dataUrl: string;
  filename: string;
  text?: string;
}

export interface StudioApi {
  version: string;
  getProject(): Record<string, unknown>;
  getSummary(): StudioSummary;
  listTemplates(): StudioTemplate[];
  loadTemplate(template: string): { ok: true; template: string };
  loadReferenceTemplate(index: number): { ok: true; template: string };
  loadProject(project: string | Record<string, unknown>): { ok: true; summary: StudioSummary };
  exportProject(): string;
  downloadProject(): void;
  exportImage(format?: string, scale?: number, quality?: number): Promise<StudioExportResult>;
  exportSVG(): string;
  undo(): StudioSummary;
  redo(): StudioSummary;
  setMode(mode: string): { mode: string };
  rename(name: string): { name: string };
}

export function mountStudio(): StudioApi;
