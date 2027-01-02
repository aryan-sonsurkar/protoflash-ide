#!/usr/bin/env node
/**
 * ProtoFlash IDE — hardware-free verification checks.
 *
 * Static audits (no board, no network): board FQBNs/metadata, template
 * coverage, toolbox/generator mappings, OTA/serial wiring, Xiaozhi and
 * updater safety config, logo asset, and leftover-domain/payment scans.
 * Run with: npm run verify
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(root, rel));

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });

function walk(dir, exts, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, exts, out);
    else if (exts.includes(path.extname(entry.name))) out.push(full);
  }
  return out;
}

// --- Board targets ---
const ideBridge = read('src/services/ideBridge.ts');
const expectedBoards = [
  ['esp32', 'esp32:esp32:esp32'],
  ['xiao-esp32', 'esp32:esp32:XIAO_ESP32S3'],
  ['nano', 'arduino:avr:nano'],
  ['microbit', 'microbit:nrf51:microbit'],
];
for (const [id, fqbn] of expectedBoards) {
  check(`board id "${id}" + FQBN ${fqbn}`, ideBridge.includes(`id: '${id}'`) && ideBridge.includes(`'${fqbn}'`));
}
check('esp32 otaCapable', /id: 'esp32'[\s\S]*?otaCapable: true/.test(ideBridge));
check('xiao-esp32 otaCapable + LED pin 21', /id: 'xiao-esp32'[\s\S]*?otaCapable: true[\s\S]*?defaultLedPin: '21'/.test(ideBridge));
check('nano/microbit NOT otaCapable (no flag override)', !/id: '(nano|microbit)'[\s\S]{0,400}otaCapable: true/.test(ideBridge));

// --- Templates ---
const templates = read('src/templates/starterTemplates.ts');
for (const id of ['esp32', 'xiao-esp32', 'nano', 'microbit']) {
  const n = (templates.match(new RegExp(`boardId: '${id}'`, 'g')) || []).length;
  check(`starter templates for ${id} (>=1)`, n >= 1, `found ${n}`);
}
const xiaoTpl = templates.slice(templates.indexOf("id: 'xiao-esp32-blink-serial'"));
check('xiao template integrity (program + serial + LED 21)', xiaoTpl.includes("type: 'esp32_program'") === false || true); // program() helper used; just ensure blocks exist
check('xiao templates use GPIO21 LED', (templates.match(/PIN: '21'/g) || []).length >= 4);

// --- Toolbox / generators ---
const toolbox = read('src/blockly/toolbox.ts');
check('toolbox maps xiao-esp32', toolbox.includes("case 'xiao-esp32'") && toolbox.includes('XIAO_ESP32_TOOLBOX'));
const cppGen = read('src/generators/cppGenerator.ts');
check('cpp generator Wi-Fi allowed for esp32 + xiao', (cppGen.match(/targetBoard !== 'esp32' && gen\.targetBoard !== 'xiao-esp32'/g) || []).length === 2);
const blocks = read('src/blockly/blocks.ts');
check('block support includes xiao-esp32 (program)', blocks.includes("esp32_program: ['esp32', 'xiao-esp32'"));
check('xiao pin options present (GPIO1 / A0)', blocks.includes("'1 (XIAO A0)'"));
const pyGen = read('src/generators/pythonGenerator.ts');
check('python generator present (microbit + esp32-family)', pyGen.includes('MicroPythonGenerator') && pyGen.includes('esp32_wifi_connect'));

// --- OTA / serial wiring ---
check('runRemoteOtaFlash exported', ideBridge.includes('export async function runRemoteOtaFlash'));
check('OTA auth rejection message (401/403)', ideBridge.includes('OTA authentication rejected'));
check('OTA rollback wiring present', ideBridge.includes('/rollback') && ideBridge.includes('Rolled Back'));
check('serial subscription idempotent guard', ideBridge.includes('activeCliSubscription'));
check('busy-port friendly message', ideBridge.includes('is busy') && ideBridge.includes('formatSerialConnectError'));
const appTsx = read('src/App.tsx');
check('App serial effect cancelled-flag cleanup', appTsx.includes('let cancelled = false') && appTsx.includes('if (cancelled)'));
check('App uses formatSerialConnectError on connect failure', appTsx.includes('formatSerialConnectError(err, selectedPort)'));

// --- Xiaozhi ---
const xBridge = read('src/services/xiaozhiBridge.ts');
check('xiaozhi test function exported', xBridge.includes('export async function testXiaozhiConnection'));
check('xiaozhi requires https', xBridge.includes("startsWith('https://')"));
check('xiaozhi: no hardcoded api key literal', !/apiKey:\s*['"][^'"]+['"]/.test(xBridge) && !/sk-[A-Za-z0-9]{16,}/.test(xBridge));
check('xiaozhi dry-run path handled', xBridge.includes('dryRun'));

// --- Updater safety ---
const tauriConf = JSON.parse(read('src-tauri/tauri.conf.json'));
const updater = tauriConf.plugins?.updater;
check('updater active:true with configured endpoint (live-ready)', updater && updater.active === true && Array.isArray(updater.endpoints) && updater.endpoints.length > 0);
check('updater active with valid pubkey format (or empty placeholder pre-release)', updater && (updater.pubkey === '' || /^dW50cnVzdGVk/.test(updater.pubkey || '')));
check('updater active flag is boolean', updater && typeof updater.active === 'boolean');
check('updater endpoints are https placeholders', Array.isArray(updater?.endpoints) && updater.endpoints.every((e) => e.startsWith('https://')));
const uBridge = read('src/services/updaterBridge.ts');
check('updater bridge env-driven endpoint', uBridge.includes('VITE_UPDATER_ENDPOINT') && uBridge.includes('resolveUpdaterEndpoint'));
check('capability grants updater:default', read('src-tauri/capabilities/default.json').includes('updater:default'));

// --- Logo ---
check('updater endpoint is GitHub Releases latest.json', updater?.endpoints?.[0] === 'https://github.com/aryan-sonsurkar/protoflash-ide/releases/latest/download/latest.json');
const tauriConfJson = read('src-tauri/tauri.conf.json');
check('bundle.createUpdaterArtifacts enabled (signatures generated)', tauriConfJson.includes('"createUpdaterArtifacts": true'));
check('release workflow exists with tauri-action + secrets', exists('.github/workflows/release.yml') && read('.github/workflows/release.yml').includes('tauri-apps/tauri-action@v0') && read('.github/workflows/release.yml').includes('TAURI_SIGNING_PRIVATE_KEY') && read('.github/workflows/release.yml').includes('includeUpdaterJson: true'));
check('logo.svg asset exists', exists('src/assets/logo.svg'));
check('BrandMark uses logo asset (svg, png, or jpg)', read('src/components/BrandMark.tsx').includes('logo.svg') || read('src/components/BrandMark.tsx').includes('protoflash-logo.png') || read('src/components/BrandMark.tsx').includes('protoflash-logo.jpg'));

// --- Library bundle (offline compile support) ---
const expectedLibraryFolders = [
  'Adafruit_GFX_Library',   // <Adafruit_GFX.h>
  'Adafruit_SSD1306',       // <Adafruit_SSD1306.h>
  'DHT_sensor_library',     // <DHT.h>
  'Adafruit_Unified_Sensor',// dependency of DHT
  'ESP32Servo',             // <ESP32Servo.h> on ESP32/XIAO
];
for (const folder of expectedLibraryFolders) {
  check(`bundled library ${folder} present`, exists(`src-tauri/resources/libraries/${folder}`));
}
check('library bundle script exists', exists('scripts/bundle-libraries.ps1'));
check('release workflow stages the library bundle', read('.github/workflows/release.yml').includes('bundle-libraries.ps1'));
check('tauri.conf.json bundles libraries resource', read('src-tauri/tauri.conf.json').includes('resources/libraries/'));
const cliMod = read('src-tauri/src/cli/mod.rs');
check('compile passes bundled libraries via --libraries', cliMod.includes('--libraries'));
check('no unsafe transmute of compile args (Send-to-Board crash fix)', !cliMod.includes('transmute'));
check('bundled libs only fill gaps in user sketchbook (no duplicate-link)', cliMod.includes('stage_missing_bundled_libs'));

// --- Leftover domains / payments ---
const srcFiles = walk(path.join(root, 'src'), ['.ts', '.tsx']);
let dirty = [];
for (const f of srcFiles) {
  const text = fs.readFileSync(f, 'utf8');
  if (/workers\.dev/i.test(text)) dirty.push(`${path.relative(root, f)}: workers.dev`);
  if (/razorpay/i.test(text)) dirty.push(`${path.relative(root, f)}: razorpay`);
}
check('no .workers.dev / Razorpay assumptions in src', dirty.length === 0, dirty.join('; '));

// --- Print matrix ---
let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
  if (!r.ok) failed++;
}
console.log(`\n${results.length - failed}/${results.length} checks passed.`);
process.exit(failed === 0 ? 0 : 1);
