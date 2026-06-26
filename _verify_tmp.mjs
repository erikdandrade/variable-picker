import esbuild from 'esbuild';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = '/Users/emanrique/Sandbox/variable-picker Persona';

// Bundle the REAL store + catalog. Stub .svg imports (Vite resolves them to URL
// strings at build time; for a logic test any string works).
const svgStub = {
  name: 'svg-stub',
  setup(build) {
    build.onResolve({ filter: /\.svg$/ }, (args) => ({
      path: args.path, namespace: 'svg-stub',
    }));
    build.onLoad({ filter: /.*/, namespace: 'svg-stub' }, () => ({
      contents: 'export default "logo.svg"', loader: 'js',
    }));
  },
};

const result = await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/components/connector-store.ts')],
  bundle: true,
  format: 'esm',
  write: false,
  plugins: [svgStub],
});

const code = result.outputFiles[0].text;
const mod = await import('data:text/javascript,' + encodeURIComponent(code));

const {
  enabledConnectors, enabledTools, setConnectorEnabled, toggleConnector, isConnectorEnabled,
} = mod;

let pass = 0, fail = 0;
const check = (name, cond) => {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗ FAIL:', name); }
};

// Replicate the picker's root filter: connectors shown == enabledConnectors();
// search results == enabledTools() filtered by query.
const pickerConnectorNames = () => enabledConnectors().map(c => c.name);
const pickerToolNamesFor = (q) =>
  enabledTools().filter(t =>
    t.name.toLowerCase().includes(q) || t.connectorName.toLowerCase().includes(q)
  ).map(t => `${t.connectorName}: ${t.name}`);

console.log('\n1) Default state — all connectors enabled:');
check('5 connectors shown', enabledConnectors().length === 5);
check('Jira present', pickerConnectorNames().includes('Jira'));
check('Jira tools searchable', pickerToolNamesFor('jira').length > 0);

console.log('\n2) Disable Jira on Connections → gone from picker:');
setConnectorEnabled('jira', false);
check('Jira NOT in connector list', !pickerConnectorNames().includes('Jira'));
check('Jira tools NOT in search', pickerToolNamesFor('jira').length === 0);
check('isConnectorEnabled(jira) === false', isConnectorEnabled('jira') === false);
check('Other connectors unaffected (4 left)', enabledConnectors().length === 4);

console.log('\n3) Re-enable Jira → reappears:');
const back = toggleConnector('jira');
check('toggle returned true', back === true);
check('Jira back in connector list', pickerConnectorNames().includes('Jira'));
check('Jira tools searchable again', pickerToolNamesFor('jira').length > 0);

console.log('\n4) Disable all → picker empty state:');
['flow-studio', 'chatbot', 'jira', 'hubspot', 'audience'].forEach(id => setConnectorEnabled(id, false));
check('0 connectors (empty state triggers)', enabledConnectors().length === 0);
check('0 tools', enabledTools().length === 0);

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
