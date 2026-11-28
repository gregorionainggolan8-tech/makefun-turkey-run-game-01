// Screenshot helper for Gobble Dash: opens the game in the image's Chromium through the
// bundled Playwright, launched directly (the sandbox launcher cannot reach this VM's
// localhost server, and file:// URLs block the game's ES modules). The WebGL domain
// policy flags are the same ones the artifact audit runtime passes.
// Usage: node shot.mjs <url> <out.png> [waitMs]
// Waits for window.__shotReady when the page is a ?shot= scene, else waits waitMs.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/muse/assets/spaces/ts-runtime/dist/node_modules/playwright');

const url = process.argv[2];
const out = process.argv[3];
const waitMs = Number(process.argv[4] ?? '2500');

const policyPath = '/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt';
const policy = readFileSync(policyPath);
const policySha = createHash('sha256').update(policy).digest('hex');

const browser = await chromium.launch({
  executablePath: '/opt/meta-chromium/chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--allow-file-access-from-files',
    `--hatch-webgl-allowed-domains-file=${policyPath}`,
    `--hatch-webgl-allowed-domains-sha256=${policySha}`,
  ],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  try {
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 10000 });
  } catch {
    await page.waitForTimeout(waitMs);
  }
  const ready = await page.evaluate(() => ({
    shotReady: window.__shotReady === true,
    screen: document.body.dataset.shotScreen ?? null,
  }));
  await page.screenshot({ path: out });
  console.log(JSON.stringify({ out, ready, consoleErrors: errors }));
} finally {
  await browser.close();
}
