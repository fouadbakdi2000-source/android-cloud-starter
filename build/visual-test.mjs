import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const ASSETS_DIR = join(__dirname, '..', 'app', 'src', 'main', 'assets');
const OUTPUT_DIR = join(__dirname, '..', '..', 'Output');
const PORT = 8765;
const SCREENSHOT_PATH = join(OUTPUT_DIR, 'screenshot-starter.png');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.wasm': 'application/wasm',
    '.glb': 'model/gltf-binary',
    '.gltf': 'model/gltf+json',
};

function serveAssets(req, res) {
    let filePath = join(ASSETS_DIR, req.url === '/' ? 'index.html' : req.url);
    const ext = extname(filePath);
    const mime = MIME_TYPES[ext] || 'application/octet-stream';

    try {
        const content = readFileSync(filePath);
        res.writeHead(200, { 'Content-Type': mime, 'Access-Control-Allow-Origin': '*' });
        res.end(content);
    } catch (e) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
    }
}

async function runVisualTest() {
    console.log('[VisualTest] Starting HTTP server on port', PORT);
    const server = createServer(serveAssets);
    await new Promise((resolve, reject) => {
        server.listen(PORT, () => resolve());
        server.on('error', reject);
    });
    console.log('[VisualTest] Server ready at http://localhost:' + PORT);

    console.log('[VisualTest] Launching Playwright Chromium...');
    const browser = await chromium.launch({
        headless: true,
        args: [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-webgl',
            '--enable-webgl2-compute-context',
            '--disable-gpu-sandbox',
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--window-size=360,800',
        ],
    });

    const context = await browser.newContext({
        viewport: { width: 360, height: 800 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
    });

    const page = await context.newPage();

    // Capture console messages
    page.on('console', msg => {
        const type = msg.type();
        const text = msg.text();
        if (type === 'error' || text.includes('[App]') || text.includes('[JS]') || text.includes('WebGL')) {
            console.log(`[Browser ${type}]`, text);
        }
    });

    page.on('pageerror', err => {
        console.error('[Browser Error]', err.message);
    });

    console.log('[VisualTest] Navigating to app...');
    await page.goto(`http://localhost:${PORT}/index.html`, {
        waitUntil: 'networkidle',
        timeout: 30000,
    });

    // Wait for app to be ready
    await page.waitForFunction(() => window.__appState === 'ready', { timeout: 15000 });
    console.log('[VisualTest] App state: ready');

    // Wait a bit for WebGL to render a few frames
    await page.waitForTimeout(2000);

    // Check button overlap
    const overlapResult = await page.evaluate(() => window.checkButtonOverlap());
    console.log('[VisualTest] Button overlap check:', JSON.stringify(overlapResult));

    // Ensure output directory exists
    if (!existsSync(OUTPUT_DIR)) {
        mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    // Take screenshot
    await page.screenshot({ path: SCREENSHOT_PATH, fullPage: true });
    console.log('[VisualTest] Screenshot saved to', SCREENSHOT_PATH);

    // Get FPS and engine status
    const diagnostics = await page.evaluate(() => ({
        fps: document.getElementById('fps-value')?.textContent || 'N/A',
        engineStatus: document.getElementById('engine-status')?.textContent || 'N/A',
        webglCanvas: !!document.getElementById('webgl-canvas'),
        canvasSize: {
            width: document.getElementById('webgl-canvas')?.width,
            height: document.getElementById('webgl-canvas')?.height,
        },
        appState: window.__appState,
    }));
    console.log('[VisualTest] Diagnostics:', JSON.stringify(diagnostics, null, 2));

    await browser.close();
    server.close();

    // Final report
    const success = overlapResult.problems.length === 0 && diagnostics.appState === 'ready';
    console.log('\n=== VISUAL TEST REPORT ===');
    console.log('Status:', success ? 'PASS' : 'FAIL');
    console.log('Button Overlap Problems:', overlapResult.problems.length === 0 ? 'None' : overlapResult.problems.join(', '));
    console.log('FPS:', diagnostics.fps);
    console.log('Engine:', diagnostics.engineStatus);
    console.log('WebGL Canvas:', diagnostics.webglCanvas ? 'Present' : 'Missing');
    console.log('Canvas Size:', `${diagnostics.canvasSize.width}x${diagnostics.canvasSize.height}`);
    console.log('App State:', diagnostics.appState);
    console.log('Screenshot:', SCREENSHOT_PATH);
    console.log('===========================\n');

    if (!success) {
        process.exitCode = 1;
    }
}

runVisualTest().catch(err => {
    console.error('[VisualTest] Fatal error:', err);
    process.exit(1);
});
