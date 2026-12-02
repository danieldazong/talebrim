/// <reference types="jest" />
/// <reference types="node" />

import * as fs from "fs";
import * as path from "path";
import * as ts from "typescript";

// Every `<Pressable>` is a control a screen reader must be able to name and
// call by its kind: an `accessibilityLabel` that says the action (and its state
// where it has one) and an `accessibilityRole` (AGENTS.md § Accessibility,
// prompt 27 step 4). A Pressable that is not an accessibility element at all
// (`accessible={false}`) is the one way out: M5's page tap area, whose
// paragraphs and buttons are reached on their own, and M1's code boxes, whose
// input is. A label or role that arrives through `{...props}` can't be seen
// here, so a Pressable that takes both that way is reported too.

type Missing = { line: number; missing: ("accessibilityLabel" | "accessibilityRole")[] };

/** Each Pressable in `source` that lacks a label or a role, with the line it starts on. */
function unlabelledPressables(source: string): Missing[] {
  const file = ts.createSourceFile("source.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: Missing[] = [];

  const attribute = (attributes: ts.JsxAttributes, ...names: string[]) =>
    attributes.properties.find(
      (property): property is ts.JsxAttribute => ts.isJsxAttribute(property) && names.includes(property.name.getText()),
    );

  const isLiteralFalse = (attr: ts.JsxAttribute | undefined) => {
    const init = attr?.initializer;
    return init !== undefined && ts.isJsxExpression(init) && init.expression?.kind === ts.SyntaxKind.FalseKeyword;
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      // `Pressable`, or one under a namespace or a local alias (`AnimatedPressable`).
      if (/(^|\.)\w*Pressable$/.test(node.tagName.getText())) {
        const notAnElement = isLiteralFalse(attribute(node.attributes, "accessible"));
        const missing: Missing["missing"] = [];
        if (!attribute(node.attributes, "accessibilityLabel", "aria-label", "accessibilityLabelledBy")) {
          missing.push("accessibilityLabel");
        }
        if (!attribute(node.attributes, "accessibilityRole", "role")) missing.push("accessibilityRole");
        if (!notAnElement && missing.length > 0) {
          found.push({ line: file.getLineAndCharacterOfPosition(node.getStart()).line + 1, missing });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "__tests__" || entry.name === "node_modules" ? [] : sourceFiles(full);
    return entry.name.endsWith(".tsx") ? [full] : [];
  });
}

describe("a Pressable's label and role", () => {
  it("reports a Pressable with no label, no role, or neither", () => {
    expect(
      unlabelledPressables(`
        const a = <Pressable accessibilityRole="button" onPress={go} />;
        const b = <Pressable accessibilityLabel="Back" onPress={go} />;
        const c = (
          <Animated.Pressable onPress={go}>
            <Text>c</Text>
          </Animated.Pressable>
        );
        const d = <Pressable {...props} />;
      `),
    ).toEqual([
      { line: 2, missing: ["accessibilityLabel"] },
      { line: 3, missing: ["accessibilityRole"] },
      { line: 5, missing: ["accessibilityLabel", "accessibilityRole"] },
      { line: 9, missing: ["accessibilityLabel", "accessibilityRole"] },
    ]);
  });

  it("accepts a label and a role, the web names for them, a dynamic label, and `accessible={false}`", () => {
    expect(
      unlabelledPressables(`
        const a = <Pressable accessibilityRole="button" accessibilityLabel={label} />;
        const b = <Pressable role="button" aria-label="Back" />;
        const c = <Pressable accessibilityRole={TAB_ROLE} accessibilityLabelledBy="heading" />;
        const d = <Pressable accessible={false} onPress={toggle} />;
        const e = <View onPress={go} />;
      `),
    ).toEqual([]);
  });

  it("does not take `accessible={true}` or `accessible` for an opt-out", () => {
    expect(
      unlabelledPressables(`
        const a = <Pressable accessible onPress={go} />;
        const b = <Pressable accessible={true} onPress={go} />;
      `),
    ).toHaveLength(2);
  });

  it("holds across src: every Pressable has both, or is not an accessibility element", () => {
    const root = path.resolve(__dirname, "..");
    const offenders = sourceFiles(root).flatMap((file) =>
      unlabelledPressables(fs.readFileSync(file, "utf8")).map(
        ({ line, missing }) => `${path.relative(root, file).replace(/\\/g, "/")}:${line} lacks ${missing.join(" and ")}`,
      ),
    );
    expect(offenders).toEqual([]);
  });
});
