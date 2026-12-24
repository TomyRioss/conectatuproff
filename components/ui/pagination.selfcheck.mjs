// Comprobación de components/ui/pagination.tsx. Uso: node components/ui/pagination.selfcheck.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import Module, { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const source = path.join(root, "components/ui/pagination.tsx");

if (!existsSync(source)) {
  console.error(`FALLA: no existe ${source}`);
  process.exit(1);
}

const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const originalResolve = Module._resolveFilename;
let failures = 0;

// Resuelve "@/", imports relativos y paquetes del proyecto al transpilar en memoria.
Module._resolveFilename = function (request, parent, ...rest) {
  if (request.startsWith("@/")) {
    return originalResolve.call(this, path.join(root, request.slice(2)), parent, ...rest);
  }
  try {
    return originalResolve.call(this, request, parent, ...rest);
  } catch (error) {
    if (request.startsWith(".") || path.isAbsolute(request)) throw error;
    return require.resolve(request);
  }
};

for (const ext of [".ts", ".tsx"]) {
  Module._extensions[ext] = (mod, filename) => {
    const { outputText } = ts.transpileModule(readFileSync(filename, "utf8"), {
      fileName: filename,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    });
    mod._compile(outputText, filename);
  };
}

function check(name, fn) {
  try {
    fn();
    console.log(`ok    ${name}`);
  } catch (error) {
    failures++;
    console.error(`FALLA ${name}: ${error.message}`);
  }
}

try {
  const ui = require(source);
  const h = React.createElement;
  const html = (name, props, children) => renderToStaticMarkup(h(ui[name], props, children));
  // Etiqueta de apertura del primer elemento con ese nombre.
  const tag = (markup, name) => markup.match(new RegExp(`<${name}\\b[^>]*>`))?.[0] ?? "";
  const attr = (element, name) => element.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  const text = (markup) => markup.replace(/<[^>]*>/g, "").trim();

  check("exporta los seis componentes", () => {
    for (const name of [
      "Pagination",
      "PaginationContent",
      "PaginationItem",
      "PaginationLink",
      "PaginationPrevious",
      "PaginationNext",
    ]) {
      assert.ok(ui[name], `falta el export ${name}`);
    }
  });

  check('Pagination es <nav aria-label="Paginación">', () => {
    const markup = html("Pagination", {}, "x");
    assert.match(markup, /^<nav\b/);
    assert.equal(attr(tag(markup, "nav"), "aria-label"), "Paginación");
  });

  check("PaginationContent es <ul>", () => {
    assert.match(html("PaginationContent", {}, h("li")), /^<ul\b/);
  });

  check("PaginationItem es <li>", () => {
    assert.match(html("PaginationItem", {}, "x"), /^<li\b/);
  });

  for (const name of ["PaginationLink", "PaginationPrevious", "PaginationNext"]) {
    check(`${name} es <button type="button">`, () => {
      const markup = html(name, {}, name === "PaginationLink" ? "1" : undefined);
      assert.match(markup, /^<button\b/);
      assert.equal(attr(tag(markup, "button"), "type"), "button");
    });

    check(`${name} respeta disabled`, () => {
      assert.equal(attr(tag(html(name, { disabled: true }), "button"), "disabled"), "");
      assert.equal(attr(tag(html(name, {}), "button"), "disabled"), undefined);
      assert.equal(attr(tag(html(name, { disabled: false }), "button"), "disabled"), undefined);
    });
  }

  check('PaginationLink con isActive lleva aria-current="page"', () => {
    const markup = html("PaginationLink", { isActive: true }, "2");
    assert.equal(attr(tag(markup, "button"), "aria-current"), "page");
    assert.equal(text(markup), "2");
    assert.doesNotMatch(markup, /isactive/i);
  });

  check("PaginationLink sin isActive no lleva aria-current", () => {
    for (const props of [{}, { isActive: false }]) {
      assert.equal(attr(tag(html("PaginationLink", props, "2"), "button"), "aria-current"), undefined);
    }
  });

  for (const [name, label, visible] of [
    ["PaginationPrevious", "Página anterior", "Anterior"],
    ["PaginationNext", "Página siguiente", "Siguiente"],
  ]) {
    check(`${name} tiene aria-label "${label}" y texto "${visible}"`, () => {
      const markup = html(name, {});
      assert.equal(attr(tag(markup, "button"), "aria-label"), label);
      assert.equal(text(markup), visible);
    });
  }
} catch (error) {
  failures++;
  console.error(`FALLA al cargar ${source}: ${error.stack ?? error.message}`);
} finally {
  Module._resolveFilename = originalResolve;
}

console.log(failures ? `\n${failures} comprobación(es) con falla` : "\nTodo correcto");
process.exitCode = failures ? 1 : 0;
