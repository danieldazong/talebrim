/// <reference types="jest" />
/// <reference types="node" />

import * as fs from "fs";
import * as path from "path";
import * as ts from "typescript";

// A Pressable that has a `className` and a `style` FUNCTION never draws what
// the function returns: on this NativeWind (react-native-css) a className turns
// `style` into an array, and React Native only calls a `style` that is itself a
// function. Its pressed and disabled looks silently never render, and so does
// any layout it carries (AGENTS.md § Style Exception Rules; found 2026-09-24,
// fixed in 17 Pressables by prompt 26). Give a Pressable with a className a
// plain `style` object driven by `usePressed()`, or give it no className.

/** The line of every Pressable in `source` that has a className and a style function. */
function pressablesWithBoth(source: string): number[] {
  const file = ts.createSourceFile("source.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const lines: number[] = [];

  const attribute = (attributes: ts.JsxAttributes, name: string) =>
    attributes.properties.find(
      (property): property is ts.JsxAttribute => ts.isJsxAttribute(property) && property.name.getText() === name,
    );

  const isFunction = (attr: ts.JsxAttribute) => {
    const init = attr.initializer;
    if (!init || !ts.isJsxExpression(init) || !init.expression) return false;
    let expression = init.expression;
    while (ts.isParenthesizedExpression(expression)) expression = expression.expression;
    return ts.isArrowFunction(expression) || ts.isFunctionExpression(expression);
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      // `Pressable`, or one under a namespace or a local alias (`AnimatedPressable`).
      if (/(^|\.)\w*Pressable$/.test(node.tagName.getText())) {
        const style = attribute(node.attributes, "style");
        if (attribute(node.attributes, "className") && style && isFunction(style)) {
          lines.push(file.getLineAndCharacterOfPosition(node.getStart()).line + 1);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return lines;
}

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "__tests__" || entry.name === "node_modules" ? [] : sourceFiles(full);
    return entry.name.endsWith(".tsx") ? [full] : [];
  });
}

describe("a Pressable's className and style", () => {
  it("catches a className beside a style function, in either function form", () => {
    expect(
      pressablesWithBoth(`
        const a = <Pressable className="p-4" style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })} />;
        const b = (
          <Pressable className={\`p-4 \${x}\`} style={function ({ pressed }) { return { opacity: pressed ? 0.7 : 1 }; }}>
            <Text>b</Text>
          </Pressable>
        );
      `),
    ).toEqual([2, 4]);
  });

  it("allows a className with a style object, a style function with no className, and other components", () => {
    expect(
      pressablesWithBoth(`
        const a = <Pressable className="p-4" style={{ opacity: pressed ? 0.7 : 1 }} />;
        const b = <Pressable style={({ pressed }) => [styles.back, { opacity: pressed ? 0.7 : 1 }]} />;
        const c = <Animated.View className="p-4" style={() => ({})} />;
      `),
    ).toEqual([]);
  });

  it("holds across src: no Pressable has both", () => {
    const offenders = sourceFiles(path.resolve(__dirname, "..")).flatMap((file) =>
      pressablesWithBoth(fs.readFileSync(file, "utf8")).map(
        (line) => `${path.relative(path.resolve(__dirname, ".."), file).replace(/\\/g, "/")}:${line}`,
      ),
    );
    expect(offenders).toEqual([]);
  });
});
