// Validates both Forge manifests offline with the validator Atlassian publishes.
// Forge requires app.rovo for rovo:skill and rovo:mcp from 5 January 2027, but the schema in @forge/manifest 13.10.0
// does not list it yet. So app.rovo is checked here, against the limits in the manifest reference, and the rest of
// the file goes to the validator without it.
const { validate } = require('@forge/manifest');
const { parseDocument } = require('yaml');
const fs = require('node:fs');
const path = require('node:path');

function rovoProblems(manifest) {
  const modules = manifest.modules ?? {};
  const rovo = manifest.app?.rovo;
  if (!rovo) return modules['rovo:skill'] || modules['rovo:mcp'] ? ['app.rovo is missing'] : [];
  const problems = [];
  const text = (v) => typeof v === 'string' && v.length > 0;
  if (!text(rovo.tag) || rovo.tag.length > 8) problems.push('app.rovo.tag must be 1 to 8 characters');
  if (!text(rovo.description) || rovo.description.length > 100) problems.push('app.rovo.description must be 1 to 100 characters');
  if (!Array.isArray(rovo.keywords) || !rovo.keywords.length || !rovo.keywords.every(text)) problems.push('app.rovo.keywords must be a list of words');
  else if (rovo.keywords.join('').length > 50) problems.push('app.rovo.keywords must not exceed 50 characters together');
  return problems;
}

(async () => {
  let failed = false;
  for (const dir of ['.', 'bitbucket']) {
    const root = path.resolve(__dirname, '..', dir);
    process.chdir(root);
    const doc = parseDocument(fs.readFileSync('manifest.yml', 'utf8'));
    const rovo = rovoProblems(doc.toJS());
    doc.deleteIn(['app', 'rovo']);
    // The validator resolves prompts and resources from the manifest's folder, so the copy sits beside it.
    const copy = path.join(root, '.manifest-check.yml');
    let r;
    try {
      fs.writeFileSync(copy, doc.toString());
      r = await validate(false, copy);
    } finally {
      fs.rmSync(copy, { force: true });
    }
    const problems = (r.errors ?? []).filter((e) => e.level !== 'warning');
    const valid = r.success && !problems.length && !rovo.length;
    console.log(`${dir === '.' ? 'manifest.yml' : 'bitbucket/manifest.yml'}: ${valid ? 'valid' : 'invalid'}`);
    for (const p of rovo) console.log(`  error: ${p}`);
    for (const e of r.errors ?? []) console.log(`  ${e.level ?? 'error'}: ${e.message}${e.line ? ` (line ${e.line})` : ''}`);
    if (!valid) failed = true;
  }
  process.exit(failed ? 1 : 0);
})();
