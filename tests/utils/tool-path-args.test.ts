import { readdirSync, readFileSync } from "fs";
import path from "path";
import { findDeniedPathArgForNames } from "../../src/utils/path-arg-check.js";

const root = path.resolve("/srv/allowed");
const inside = path.join(root, "project");
const outside = path.resolve("/etc");

describe("findDeniedPathArgForNames", () => {
  it("denies a path outside the allowed roots", () => {
    expect(findDeniedPathArgForNames(["path"], { path: outside }, [root])).toBe(
      outside,
    );
  });

  it("allows a path inside them", () => {
    expect(findDeniedPathArgForNames(["path"], { path: inside }, [root])).toBe(
      null,
    );
  });

  it("checks every path argument, not only the first", () => {
    expect(
      findDeniedPathArgForNames(
        ["repositoryPath", "documentationPath"],
        { repositoryPath: inside, documentationPath: outside },
        [root],
      ),
    ).toBe(outside);
  });

  it("denies a path that climbs out of a root", () => {
    const climbing = path.join(root, "..", "elsewhere");
    expect(
      findDeniedPathArgForNames(["outputPath"], { outputPath: climbing }, [
        root,
      ]),
    ).toBe(climbing);
  });

  it("skips a repository URL, as the deploy tools treat it as one", () => {
    expect(
      findDeniedPathArgForNames(
        ["repository"],
        { repository: "https://github.com/owner/repo" },
        [root],
      ),
    ).toBeNull();
  });

  it("still checks a URL-shaped value in a field that is always a path", () => {
    const value = "http-docs";
    expect(
      findDeniedPathArgForNames(["outputPath"], { outputPath: value }, [
        outside,
      ]),
    ).toBe(value);
  });

  it("leaves absent, empty and non-string arguments to the tool", () => {
    expect(findDeniedPathArgForNames(["outputPath"], {}, [root])).toBeNull();
    expect(
      findDeniedPathArgForNames(["outputPath"], { outputPath: "" }, [root]),
    ).toBeNull();
    expect(
      findDeniedPathArgForNames(["outputPath"], { outputPath: 42 }, [root]),
    ).toBeNull();
    expect(
      findDeniedPathArgForNames(["outputPath"], undefined, [root]),
    ).toBeNull();
  });

  it("ignores tools without path arguments", () => {
    expect(
      findDeniedPathArgForNames([], { analysisId: outside }, [root]),
    ).toBeNull();
  });
});

interface PathArgsDeclaration {
  file: string;
  tool: string;
  args: string[];
}

/** Read every `.ts` file under `dir`, recursively. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return entry.isFile() && entry.name.endsWith(".ts") ? [full] : [];
  });
}

/** Every `pathArgs` a registration declares, with its tool name. */
function readPathArgsDeclarations(): PathArgsDeclaration[] {
  const declarations: PathArgsDeclaration[] = [];
  for (const file of sourceFiles(path.resolve("src/tools"))) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/pathArgs: \[([^\]]*)\]/g)) {
      const before = source.slice(0, match.index);
      const registration = [
        ...before.matchAll(/export const \w+Registration/g),
      ].pop();
      const name = registration
        ? before.slice(registration.index).match(/name: "([^"]+)"/)?.[1]
        : undefined;
      const args = [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
      declarations.push({ file, tool: name ?? "?", args });
    }
  }
  return declarations;
}

describe("registration path arguments", () => {
  const declarations = readPathArgsDeclarations();

  it("finds the registrations that declare path arguments", () => {
    expect(
      declarations.filter((d) => d.args.length > 0).length,
    ).toBeGreaterThan(0);
  });

  it.each(declarations.filter((d) => d.args.length > 0))(
    "$tool's path arguments exist in its schema",
    ({ file, args }) => {
      const source = readFileSync(file, "utf8");
      for (const arg of args) {
        expect(source).toMatch(new RegExp(`\\b${arg}: z\\b`));
      }
    },
  );
});
