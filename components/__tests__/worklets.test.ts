// Worklets on the phone: every function a Reanimated worklet calls must be
// a worklet too (a "worklet" directive). On iOS and Android Reanimated runs
// the callbacks of useAnimatedStyle and its kin, and any function marked
// "worklet", on the UI thread; a call there to a plain JavaScript function
// throws, and a release build turns that into a crash. The web runs them
// on the JS thread, so the mistake shows only on a device: TestFlight build
// 1.5.0 (5) crashed as the PFD opened, its heading scales calling
// unwrapDeg. This test finds the worklets in app/ and components/ and
// checks every function they call by name.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import ts from "typescript";

const ROOT = process.cwd();

// Hooks whose callbacks (these arguments) Reanimated turns into worklets.
const HOOKS = new Map<string, number[]>([
  ["useAnimatedStyle", [0]],
  ["useAnimatedProps", [0]],
  ["useDerivedValue", [0]],
  ["useAnimatedReaction", [0, 1]],
  ["useFrameCallback", [0]],
  ["useAnimatedScrollHandler", [0]],
]);

type FunctionNode = ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration | ts.MethodDeclaration;
// Reads a source file, or nothing if there is none.
type Read = (file: string) => string | undefined;

const isFunctionNode = (n: ts.Node): n is FunctionNode =>
  ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n);

function hasWorkletDirective(fn: ts.Node): boolean {
  if (!isFunctionNode(fn) || !fn.body || !ts.isBlock(fn.body)) return false;
  const first = fn.body.statements[0];
  return !!first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === "worklet";
}

function calleeName(e: ts.Expression): string | undefined {
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return e.name.text;
  return undefined;
}

// The worklets in a file: hook callbacks and functions with the directive.
function workletsOf(sf: ts.SourceFile): ts.Node[] {
  const out = new Set<ts.Node>();
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n)) {
      const name = calleeName(n.expression);
      for (const i of (name && HOOKS.get(name)) || []) {
        const arg = n.arguments[i];
        if (arg && (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg))) out.add(arg);
      }
    }
    if (hasWorkletDirective(n)) out.add(n);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return [...out];
}

// Names bound inside a node: parameters, variables, inner functions.
function boundIn(root: ts.Node): Set<string> {
  const names = new Set<string>();
  const bind = (b: ts.BindingName) => {
    if (ts.isIdentifier(b)) names.add(b.text);
    else for (const el of b.elements) if (!ts.isOmittedExpression(el)) bind(el.name);
  };
  const visit = (n: ts.Node) => {
    if (ts.isParameter(n) || ts.isVariableDeclaration(n)) bind(n.name);
    if ((ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n)) && n.name) names.add(n.name.text);
    ts.forEachChild(n, visit);
  };
  visit(root);
  return names;
}

// Calls of a bare name inside a node (f(), not a.f()).
function namedCalls(root: ts.Node): ts.CallExpression[] {
  const out: ts.CallExpression[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) out.push(n);
    ts.forEachChild(n, visit);
  };
  visit(root);
  return out;
}

type Decl =
  | { kind: "function"; worklet: boolean }
  | { kind: "value" } // a parameter, a prop, a hook's result: never a worklet
  | { kind: "import"; module: string; imported: string };

// What a name is bound to in a file (outside the worklet that calls it).
function declarationsOf(sf: ts.SourceFile, name: string): Decl[] {
  const out: Decl[] = [];
  const bindsName = (b: ts.BindingName): boolean =>
    ts.isIdentifier(b) ? b.text === name : b.elements.some((el) => !ts.isOmittedExpression(el) && bindsName(el.name));
  const visit = (n: ts.Node) => {
    if (ts.isFunctionDeclaration(n) && n.name?.text === name) out.push({ kind: "function", worklet: hasWorkletDirective(n) });
    else if (ts.isVariableDeclaration(n) && bindsName(n.name)) {
      const init = n.initializer;
      if (ts.isIdentifier(n.name) && init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
        out.push({ kind: "function", worklet: hasWorkletDirective(init) });
      } else out.push({ kind: "value" });
    } else if (ts.isParameter(n) && bindsName(n.name)) out.push({ kind: "value" });
    else if (ts.isImportDeclaration(n) && n.importClause && ts.isStringLiteral(n.moduleSpecifier)) {
      const module = n.moduleSpecifier.text;
      if (n.importClause.name?.text === name) out.push({ kind: "import", module, imported: "default" });
      const named = n.importClause.namedBindings;
      if (named && ts.isNamedImports(named)) {
        for (const el of named.elements) {
          if (el.name.text === name) out.push({ kind: "import", module, imported: (el.propertyName ?? el.name).text });
        }
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

// A module of the app ("./x", "@/x") as a file, or undefined for a package.
function resolveModule(from: string, spec: string, read: Read): string | null | undefined {
  let base: string;
  if (spec.startsWith("@/")) base = path.join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return undefined;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) {
    if (read(c) !== undefined) return c;
  }
  return null; // an app module that cannot be found
}

// Whether a module exports a worklet under that name.
function exportsWorklet(sf: ts.SourceFile, imported: string): boolean {
  for (const st of sf.statements) {
    const mods = ts.canHaveModifiers(st) ? (ts.getModifiers(st) ?? []) : [];
    const exported = mods.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    const isDefault = mods.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
    if (ts.isFunctionDeclaration(st) && exported && (imported === "default" ? isDefault : st.name?.text === imported)) {
      return hasWorkletDirective(st);
    }
    if (ts.isVariableStatement(st) && exported) {
      for (const d of st.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.name.text === imported) return !!d.initializer && hasWorkletDirective(d.initializer);
      }
    }
  }
  return false;
}

// Calls from worklets to functions that are not worklets, as
// "file:line: name".
export function nonWorkletCalls(files: string[], read: Read): string[] {
  const parsed = new Map<string, ts.SourceFile>();
  const parse = (file: string) => {
    let sf = parsed.get(file);
    if (!sf) {
      sf = ts.createSourceFile(file, read(file) ?? "", ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      parsed.set(file, sf);
    }
    return sf;
  };
  const found = new Set<string>();
  for (const file of files) {
    const sf = parse(file);
    for (const w of workletsOf(sf)) {
      const local = boundIn(w);
      for (const call of namedCalls(w)) {
        const name = (call.expression as ts.Identifier).text;
        if (local.has(name)) continue;
        const decls = declarationsOf(sf, name);
        if (decls.length === 0) continue; // a global: Math, Number, …
        const ok = decls.some((d) => {
          if (d.kind === "function") return d.worklet;
          if (d.kind === "value") return false;
          const target = resolveModule(file, d.module, read);
          if (target === undefined) return true; // a package's own worklet (scheduleOnRN, withTiming, …)
          return target !== null && exportsWorklet(parse(target), d.imported);
        });
        if (!ok) {
          const line = sf.getLineAndCharacterOfPosition(call.getStart(sf)).line + 1;
          found.add(`${path.relative(ROOT, file)}:${line}: ${name}`);
        }
      }
    }
  }
  return [...found].sort();
}

function sourcesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== "__tests__" && name !== "node_modules") out.push(...sourcesUnder(p));
    } else if (/\.tsx?$/.test(name) && !name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

const readDisk: Read = (file) => (existsSync(file) && statSync(file).isFile() ? readFileSync(file, "utf8") : undefined);

describe("worklets", () => {
  it("finds a worklet's calls to plain functions, props and hook results", () => {
    const fixture: Record<string, string> = {
      [path.resolve("fx/a.tsx")]: `
        import { useAnimatedStyle } from "react-native-reanimated";
        import { scheduleOnRN } from "react-native-worklets";
        import { plain, marked } from "./b";
        const local = (x: number) => x * 2;
        function localWorklet(x: number) { "worklet"; return x; }
        export function C({ onMove }: { onMove: (x: number) => void }) {
          const emit = useCallback((x: number) => onMove(x), [onMove]);
          const s = useAnimatedStyle(() => ({ a: plain(1) + marked(2) + local(3) + localWorklet(4) + Math.max(1, 2) }));
          const g = () => { "worklet"; const inner = (y: number) => y; inner(1); onMove(1); scheduleOnRN(emit, 1); };
          const h = () => { "worklet"; emit(2); };
          return null;
        }`,
      [path.resolve("fx/b.ts")]: `
        export function plain(x: number) { return x; }
        export function marked(x: number) { "worklet"; return x; }`,
    };
    const calls = nonWorkletCalls([path.resolve("fx/a.tsx")], (f) => fixture[f]).map((c) => c.split(": ")[1]);
    assert.deepEqual(calls.sort(), ["emit", "local", "onMove", "plain"]);
  });

  it("the app's worklets call only worklets", () => {
    const files = [...sourcesUnder(path.join(ROOT, "components")), ...sourcesUnder(path.join(ROOT, "app"))];
    assert.ok(files.length > 50, `${files.length} source files`);
    assert.deepEqual(nonWorkletCalls(files, readDisk), []);
  });
});
