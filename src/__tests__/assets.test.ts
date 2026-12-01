import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";

const root = process.cwd();
const readJson = (path: string) => JSON.parse(readFileSync(join(root, path), "utf8"));

interface TemplateEntry {
  id: string;
  kind: "base" | "reference";
  name: string;
  deepLink: string;
  preview?: string;
}

describe("shipped assets", () => {
  it("keeps all 15 templates and their deep links unique", () => {
    const manifest = readJson("public/templates.json") as {
      templates: TemplateEntry[];
    };
    expect(manifest.templates).toHaveLength(15);
    expect(new Set(manifest.templates.map((item) => item.id)).size).toBe(15);
    expect(manifest.templates.filter((item) => item.kind === "base")).toHaveLength(5);
    expect(manifest.templates.filter((item) => item.kind === "reference")).toHaveLength(10);
    for (const template of manifest.templates) {
      expect(template.name.length).toBeGreaterThan(2);
      expect(template.deepLink).toContain(`template=${template.id}`);
    }
  });

  it("ships a preview for every reference template", () => {
    const manifest = readJson("public/templates.json") as {
      templates: TemplateEntry[];
    };
    for (const template of manifest.templates) {
      if (template.kind !== "reference") continue;
      expect(template.preview).toBeTruthy();
      const file = join(root, "public", template.preview!.replace("./", ""));
      expect(statSync(file).size).toBeGreaterThan(1_000);
    }
  });

  it("keeps the original portrait and all four logo files", () => {
    const assets = [
      "builtin-portrait.webp",
      "aws-logo-white.svg",
      "aws-logo-dark.svg",
      "aws-logo-white.webp",
      "aws-logo-dark.webp",
    ];
    for (const asset of assets) {
      const file = join(root, "public/assets", asset);
      expect(statSync(file).size).toBeGreaterThan(1_000);
    }
    const portrait = readFileSync(join(root, "public/assets/builtin-portrait.webp"));
    expect(portrait.subarray(0, 4).toString()).toBe("RIFF");
    expect(portrait.subarray(8, 12).toString()).toBe("WEBP");
  });

  it("publishes a usable JSON Schema for the project format", () => {
    const schema = readJson("public/schema/project.schema.json") as {
      $schema: string;
      required: string[];
      properties: Record<string, unknown>;
      $defs: Record<string, unknown>;
    };
    expect(schema.$schema).toContain("json-schema.org");
    expect(schema.required).toEqual(
      expect.arrayContaining(["version", "name", "w", "h", "n", "assets", "tiles", "objects"]),
    );
    expect(Object.keys(schema.properties)).toEqual(expect.arrayContaining(["guides", "mask"]));
    expect(Object.keys(schema.$defs)).toEqual(
      expect.arrayContaining(["tile", "asset", "object", "hex"]),
    );
  });

  it("ships a loadable agent starter project", () => {
    const example = readJson("public/examples/agent-starter.builder.json") as {
      version: number;
      w: number;
      h: number;
      n: number;
      tiles: Array<{ c: number; r: number; size: number }>;
      objects: Array<{ type: string }>;
    };
    expect(example.version).toBe(1);
    expect(example.w).toBe(1200);
    expect(example.h).toBe(1200);
    expect(example.n).toBeGreaterThanOrEqual(3);
    expect(example.tiles.length).toBeGreaterThan(0);
    expect(example.tiles.every((tile) => Number.isInteger(tile.size) && tile.size >= 1)).toBe(true);
    expect(example.objects.some((object) => object.type === "text")).toBe(true);
  });

  it("documents the bridge and all template ids for agents", () => {
    const llms = readFileSync(join(root, "public/llms.txt"), "utf8");
    for (const method of [
      "getProject",
      "loadProject",
      "loadTemplate",
      "exportImage",
      "exportSVG",
      "setMode",
    ]) {
      expect(llms).toContain(method);
    }
    expect(llms).toContain("window.BuilderStudio");
  });
});
