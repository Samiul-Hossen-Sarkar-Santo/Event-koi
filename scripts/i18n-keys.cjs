/* eslint-disable @typescript-eslint/no-require-imports */
// Lists every English UI string that has no Bangla translation in src/i18n/bn.ts.
// Usage: npm run i18n:check   (exits with code 1 when something is missing)
process.chdir(require('path').join(__dirname, '..', 'src'));
const ts = require('typescript');
const fs = require('fs');
const path = require('path');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(tsx?|cts)$/.test(e.name) && !/\.test\./.test(e.name) ? [path.join(d, e.name)] : []));
const files = walk('.').filter((f) => !f.startsWith('i18n/bn') && !/server[\\/]launch-check\.ts$/.test(f));
const AUTO_CHILD = new Set(['Alert', 'EmptyState', 'ButtonLink', 'Badge', 'SubmitButton', 'Tx', 'CardHeader', 'PageHeader']);
const AUTO_PROPS = new Set(['label', 'hint', 'placeholder', 'pendingText', 'title', 'description', 'eyebrow', 'summaryLabel', 'addLabel', 'linkLabel', 'intro']);
const keys = new Map(); // key -> file
const add = (k, f) => { k = k.replace(/\s+/g, ' ').trim(); if (k && /[A-Za-z]{2,}/.test(k) && !keys.has(k)) keys.set(k, f); };
const decode = (t) => t.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/&amp;/g, '&').replace(/&middot;/g, '·').replace(/&nbsp;/g, ' ');
function phName(expr) {
  const txt = expr.getText();
  const m = txt.match(/([A-Za-z_]\w*)\s*\)?\s*$/);
  return m ? m[1] : 'x';
}
function templateKey(node) {
  if (ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  let s = node.head.text;
  for (const span of node.templateSpans) s += `{${phName(span.expression)}}` + span.literal.text;
  return s;
}
function strings(node, out = []) {
  if (!node) return out;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) out.push(node.text);
  else if (ts.isTemplateExpression(node)) out.push(templateKey(node));
  else if (ts.isConditionalExpression(node)) { strings(node.whenTrue, out); strings(node.whenFalse, out); }
  else if (ts.isParenthesizedExpression(node)) strings(node.expression, out);
  else if (ts.isBinaryExpression(node) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.AmpersandAmpersandToken].includes(node.operatorToken.kind)) { strings(node.left, out); strings(node.right, out); }
  return out;
}
const sentence = (s) => /^[A-Z“"(]/.test(s) && / /.test(s) && /[.!?:)”"…]$/.test(s.trim());
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const serverish = /^(server|actions)\//.test(f) && !f.includes('email/templates');
  const tagName = (el) => { const t = el.tagName || (el.openingElement && el.openingElement.tagName); return t ? t.getText() : ''; };
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const n = node.expression.getText();
      if (['t', 'msg', 'tr', 'tx', 'ts'].includes(n)) strings(node.arguments[0]).forEach((k) => add(k, f));
      if (['T', 'translate'].includes(n)) strings(node.arguments[1]).forEach((k) => add(k, f));
    }
    if (ts.isJsxAttribute(node) && node.initializer) {
      const name = node.name.getText(); const tag = tagName(node.parent.parent);
      if (/^[A-Z]/.test(tag) && AUTO_PROPS.has(name)) {
        if (ts.isStringLiteral(node.initializer)) add(node.initializer.text, f);
        else if (ts.isJsxExpression(node.initializer)) strings(node.initializer.expression).forEach((k) => add(k, f));
      }
      if (/^[A-Z]/.test(tag) && name === 'options' && node.initializer && ts.isJsxExpression(node.initializer)) {
        const scan = (n) => { if (ts.isPropertyAssignment(n) && n.name.getText() === 'label') strings(n.initializer).forEach((k) => add(k, f)); ts.forEachChild(n, scan); };
        scan(node.initializer);
      }
    }
    if (ts.isJsxElement(node) && AUTO_CHILD.has(tagName(node))) {
      const kids = node.children.filter((c) => !(ts.isJsxText(c) && !c.getText().trim()));
      if (kids.length === 1) {
        const k = kids[0];
        if (ts.isJsxText(k)) add(decode(k.getText()), f);
        else if (ts.isJsxExpression(k)) strings(k.expression).forEach((s) => add(s, f));
      }
    }
    if (serverish && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node))) {
      const k = ts.isTemplateExpression(node) ? templateKey(node) : node.text;
      const p = node.parent;
      const inLog = p && ts.isCallExpression(p) && /console|audit|summary/.test(p.expression.getText());
      const isSummary = ts.isPropertyAssignment(p) && ['summary', 'action'].includes(p.name.getText());
      if (sentence(k) && !inLog && !isSummary) add(k, f);
      if (ts.isPropertyAssignment(p) && ['title', 'body', 'message', 'error'].includes(p.name.getText()) && /[A-Za-z]{3,}/.test(k)) add(k, f);
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
}
const out = [...keys.keys()].filter((k) => !/^(https?:|\/|#|@|[a-z_]+$|[a-z-]+\.[a-z]{2,}$)/.test(k) && !/[\u0980-\u09ff]/.test(k) && !/^Mozilla/.test(k)).sort();
const bnSrc = fs.readFileSync('i18n/bn.ts', 'utf8');
const have = new Set([...bnSrc.matchAll(/^  ("(?:[^"\\]|\\.)*"): /gm)].map((m) => JSON.parse(m[1])));
const missing = out.filter((k) => !have.has(k));
if (missing.length) {
  console.log(`${missing.length} strings have no Bangla translation:\n`);
  for (const k of missing) console.log(`  ${JSON.stringify(k)}  (${keys.get(k)})`);
  process.exitCode = 1;
} else console.log(`All ${out.length} UI strings have Bangla translations.`);
