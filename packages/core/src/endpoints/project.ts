import { existsSync } from "node:fs";
import path from "node:path";
import { Project, ts } from "ts-morph";
import { walkFiles } from "../project/walk.js";

const CODE_FILE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

function compilerOptionsFor(root: string): ts.CompilerOptions {
  const base: ts.CompilerOptions = {
    allowJs: true,
    jsx: ts.JsxEmit.Preserve,
    noEmit: true,
    skipLibCheck: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
  };
  const tsconfig = path.join(root, "tsconfig.json");
  if (!existsSync(tsconfig)) return base;
  const read = ts.readConfigFile(tsconfig, ts.sys.readFile);
  if (read.error) return base;
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, root);
  return { ...base, baseUrl: parsed.options.baseUrl, paths: parsed.options.paths, pathsBasePath: root };
}

export function loadProject(
  root: string,
  ignorePaths: string[] = [],
  onFile?: (done: number, total: number) => void,
): { project: Project; files: string[] } {
  const files = walkFiles(root, (rel) => CODE_FILE.test(rel) && !rel.endsWith(".d.ts") && !ignorePaths.some((p) => rel.startsWith(p)));
  const project = new Project({
    compilerOptions: compilerOptionsFor(root),
    skipAddingFilesFromTsConfig: true,
    skipFileDependencyResolution: true,
  });
  files.forEach((rel, i) => {
    project.addSourceFileAtPath(path.join(root, rel));
    onFile?.(i + 1, files.length);
  });
  return { project, files };
}
