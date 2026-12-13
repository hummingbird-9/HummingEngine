import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const repository = (process.env.GITHUB_REPOSITORY || 'hummingbird-9/HummingEngine').split('/')[1];
const isUserSite = repository.toLowerCase().endsWith('.github.io');
const basePath = (process.env.PAGES_BASE_PATH || (isUserSite ? '/' : `/${repository}/`))
  .replace(/\/?$/, '/');
const output = resolve(root, '_site');

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(resolve(root, 'public'), output, { recursive: true });

// Stage the stable Scramjet 1.x runtime and its transports for Pages.
const rootRequire = createRequire(resolve(root, 'package.json'));
const rootPackage = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
if (rootPackage.dependencies['@mercuryworkshop/scramjet'] !== '1.1.0') {
  throw new Error('Expected stable Scramjet 1.1.0 in the root package.');
}
const v1Folders = [
  ['scram', rootRequire('@mercuryworkshop/scramjet/path').scramjetPath],
  ['baremux', rootRequire('@mercuryworkshop/bare-mux/node').baremuxPath],
  ['libcurl', rootRequire('@mercuryworkshop/libcurl-transport').libcurlPath],
  ['epoxy', rootRequire('@mercuryworkshop/epoxy-transport').epoxyPath]
];
for (const [target, source] of v1Folders) {
  if (!source) throw new Error(`Could not resolve stable Scramjet runtime folder: ${target}`);
  await cp(source, resolve(output, target), { recursive: true });
}
for (const file of [
  'scram/scramjet.all.js',
  'scram/scramjet.sync.js',
  'scram/scramjet.wasm.wasm',
  'baremux/index.mjs',
  'baremux/worker.js',
  'libcurl/index.mjs',
  'epoxy/index.mjs'
]) {
  await readFile(resolve(output, file));
}
console.log('Included stable Scramjet 1.1.0 and matching BareMux/transports.');

// Include the original Scramjet 2 alpha as the default runtime in the static Pages artifact.
const v2Require = createRequire(resolve(root, 'v2/package.json'));
const v2Dir = name => dirname(v2Require.resolve(name));
const scramjetPath = v2Require('@mercuryworkshop/scramjet/path').scramjetPath;
const expectedV2Packages = {
  '@mercuryworkshop/scramjet': '2.0.67-alpha.2',
  '@mercuryworkshop/scramjet-controller': '0.0.14',
  '@mercuryworkshop/scramjet-utils': '0.0.3',
  '@mercuryworkshop/libcurl-transport': '2.0.6',
  '@mercuryworkshop/epoxy-transport': '3.0.2'
};
const installedV2Packages = {};
for (const [name, expectedVersion] of Object.entries(expectedV2Packages)) {
  const packagePath = resolve(root, 'v2/node_modules', ...name.split('/'), 'package.json');
  const installed = JSON.parse(await readFile(packagePath, 'utf8'));
  if (installed.version !== expectedVersion) {
    throw new Error(`Expected ${name} ${expectedVersion}, found ${installed.version}`);
  }
  installedV2Packages[name] = installed;
}
const scramjetPackage = installedV2Packages['@mercuryworkshop/scramjet'];
const runtimeFolders = [
  ['v2-scram', scramjetPath],
  ['v2-controller', v2Dir('@mercuryworkshop/scramjet-controller')],
  ['v2-utils', v2Dir('@mercuryworkshop/scramjet-utils')],
  ['v2-libcurl', v2Dir('@mercuryworkshop/libcurl-transport')],
  ['v2-epoxy', v2Dir('@mercuryworkshop/epoxy-transport')]
];
for (const [target, source] of runtimeFolders) {
  if (!source) throw new Error(`Could not resolve Scramjet runtime folder: ${target}`);
  await cp(source, resolve(output, target), { recursive: true });
}
for (const file of [
  'v2-scram/scramjet.js',
  'v2-scram/scramjet.wasm',
  'v2-controller/controller.api.js',
  'v2-controller/controller.inject.js',
  'v2-controller/controller.sw.js',
  'v2-utils/scramjet-utils.js',
  'v2-libcurl/index.mjs',
  'v2-epoxy/index.mjs'
]) {
  await readFile(resolve(output, file));
}
console.log(
  `Included default Scramjet 2 ${scramjetPackage.version}, controller ${expectedV2Packages['@mercuryworkshop/scramjet-controller']}, ` +
  `utils ${expectedV2Packages['@mercuryworkshop/scramjet-utils']}, and matching transports.`
);

// Bundle Scramjet 2.1.0 separately as an additional automatic fallback.
// It intentionally does not replace the original 2.0.67-alpha.2 default.
const stableV2Require = createRequire(resolve(root, 'v2-stable/package.json'));
const stableV2Dir = name => dirname(stableV2Require.resolve(name));
const stableScramjetPath = stableV2Require('@mercuryworkshop/scramjet/path').scramjetPath;
const expectedStableV2Packages = {
  '@mercuryworkshop/scramjet': '2.1.0',
  '@mercuryworkshop/scramjet-controller': '0.1.0',
  '@mercuryworkshop/scramjet-utils': '0.1.0',
  '@mercuryworkshop/libcurl-transport': '2.0.6',
  '@mercuryworkshop/epoxy-transport': '3.0.2'
};
const installedStableV2Packages = {};
for (const [name, expectedVersion] of Object.entries(expectedStableV2Packages)) {
  const packagePath = resolve(root, 'v2-stable/node_modules', ...name.split('/'), 'package.json');
  const installed = JSON.parse(await readFile(packagePath, 'utf8'));
  if (installed.version !== expectedVersion) {
    throw new Error(`Expected stable fallback ${name} ${expectedVersion}, found ${installed.version}`);
  }
  installedStableV2Packages[name] = installed;
}
const stableRuntimeFolders = [
  ['v2-stable-scram', stableScramjetPath],
  ['v2-stable-controller', stableV2Dir('@mercuryworkshop/scramjet-controller')],
  ['v2-stable-utils', stableV2Dir('@mercuryworkshop/scramjet-utils')],
  ['v2-stable-libcurl', stableV2Dir('@mercuryworkshop/libcurl-transport')],
  ['v2-stable-epoxy', stableV2Dir('@mercuryworkshop/epoxy-transport')]
];
for (const [target, source] of stableRuntimeFolders) {
  if (!source) throw new Error(`Could not resolve stable Scramjet runtime folder: ${target}`);
  await cp(source, resolve(output, target), { recursive: true });
}

// Repair the cookie DB schema without deleting the user's saved cookie state.
// The controller opens this DB at version 1; an old version-1 DB missing the
// "state" store never fires onupgradeneeded again. Version 2 safely adds it.
for (const relativePath of [
  'v2-controller/controller.api.js',
  'v2-stable-controller/controller.api.js'
]) {
  const fullPath = resolve(output, relativePath);
  let bundle = await readFile(fullPath, 'utf8');
  const oldOpen = 'indexedDB.open("__scramjet_controller",1)';
  const newOpen = 'indexedDB.open("__scramjet_controller",2)';
  if (bundle.includes(oldOpen)) {
    bundle = bundle.replace(oldOpen, newOpen);
    await writeFile(fullPath, bundle);
  } else if (!bundle.includes(newOpen)) {
    throw new Error(`Could not find the Scramjet cookie DB opener in ${relativePath}.`);
  }
}

// The app shell is outside the Scramjet worker scope. Its cookie jar is already
// persisted in IndexedDB and synchronized across HummingProxy controllers via
// BroadcastChannel. Broadcasting to every proxied iframe and waiting for an
// acknowledgement causes a 1-second stall per cookie update on Pages.
for (const relativePath of [
  'v2-controller/controller.sw.js',
  'v2-stable-controller/controller.sw.js'
]) {
  const fullPath = resolve(output, relativePath);
  let bundle = await readFile(fullPath, 'utf8');
  if (bundle.includes('sendSetCookie:async()=>{}')) continue;
  const methodStart = bundle.indexOf('sendSetCookie:async(');
  const methodEnd = bundle.indexOf(',"tabchannel-"+', methodStart);
  if (methodStart < 0 || methodEnd < 0) {
    throw new Error(`Could not find the cookie broadcast handler in ${relativePath}.`);
  }
  bundle = bundle.slice(0, methodStart) +
    'sendSetCookie:async()=>{}' +
    bundle.slice(methodEnd);
  await writeFile(fullPath, bundle);
}
console.log('Applied Scramjet cookie DB migration and removed the slow all-client cookie acknowledgement fan-out.');

for (const file of [
  'v2-stable-scram/scramjet.js',
  'v2-stable-scram/scramjet.wasm',
  'v2-stable-controller/controller.api.js',
  'v2-stable-controller/controller.inject.js',
  'v2-stable-controller/controller.sw.js',
  'v2-stable-utils/scramjet-utils.js',
  'v2-stable-libcurl/index.mjs',
  'v2-stable-epoxy/index.mjs'
]) {
  await readFile(resolve(output, file));
}
console.log('Included stable Scramjet 2.1.0 with its matching controller, utilities, and transports.');

// Give the stable fallback its own service worker and scope so it cannot intercept
// or collide with the default alpha runtime's /v2/ routes.
const baseV2Worker = await readFile(resolve(output, 'sw-v2.js'), 'utf8');
const stableWorker = baseV2Worker.replace(
  'v2-controller/controller.sw.js',
  'v2-stable-controller/controller.sw.js'
);
if (stableWorker === baseV2Worker) {
  throw new Error('Could not create the separate stable Scramjet 2 service worker.');
}
await writeFile(resolve(output, 'sw-v2-stable.js'), stableWorker);

const versionManifest = [
  'Default Scramjet 2 core: @mercuryworkshop/scramjet 2.0.67-alpha.2',
  'Default Scramjet 2 controller: @mercuryworkshop/scramjet-controller 0.0.14',
  'Default Scramjet 2 utilities: @mercuryworkshop/scramjet-utils 0.0.3',
  'Scramjet 2 stable fallback core: @mercuryworkshop/scramjet 2.1.0',
  'Scramjet 2 stable fallback controller: @mercuryworkshop/scramjet-controller 0.1.0',
  'Scramjet 2 stable fallback utilities: @mercuryworkshop/scramjet-utils 0.1.0',
  'Scramjet 2 transports: @mercuryworkshop/libcurl-transport 2.0.6; @mercuryworkshop/epoxy-transport 3.0.2',
  'Scramjet 1 fallback: @mercuryworkshop/scramjet 1.1.0'
].join('\n') + '\n';
await writeFile(resolve(output, 'SCRAMJET_VERSION.txt'), versionManifest);

const indexPath = resolve(output, 'index.html');
let index = await readFile(indexPath, 'utf8');
index = index.replace('<meta name="app-base" content="">', `<meta name="app-base" content="${basePath}">`);
index = index.replace('<meta name="app-host" content="server">', '<meta name="app-host" content="github-pages">');
index = index.replace('<base href="/">', `<base href="${basePath}">`);
await writeFile(indexPath, index);

const notFound = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Opening HummingProxy…</title></head>
<body>
<script>
  const base = ${JSON.stringify(basePath)};
  const requested = new URL(location.href);
  const params = requested.searchParams;
  if (params.has('q') || params.has('open') || params.has('popup')) {
    location.replace(base + requested.search + requested.hash);
  } else {
    location.replace(base);
  }
</script>
<noscript>Open <a href="${basePath}">HummingProxy</a>.</noscript>
</body>
</html>
`;
await writeFile(resolve(output, '404.html'), notFound);
await writeFile(resolve(output, '.nojekyll'), '');
console.log(`Built GitHub Pages site at ${output} with base path ${basePath}`);
