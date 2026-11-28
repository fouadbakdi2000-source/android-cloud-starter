// Android Cloud Starter - App Logic
// Global state for automated visual testing
window.__appState = 'initializing';

(function() {
    'use strict';

    // --- FPS Counter ---
    let lastTime = performance.now();
    let frames = 0;
    let fps = 60;
    const fpsValue = document.getElementById('fps-value');
    const engineStatus = document.getElementById('engine-status');

    function updateFPS(now) {
        frames++;
        if (now - lastTime >= 1000) {
            fps = Math.round(frames * 1000 / (now - lastTime));
            frames = 0;
            lastTime = now;
            if (fpsValue) {
                fpsValue.textContent = fps;
                fpsValue.className = 'fps-value' +
                    (fps < 30 ? ' danger' : fps < 50 ? ' warning' : '');
            }
        }
        requestAnimationFrame(updateFPS);
    }
    requestAnimationFrame(updateFPS);

    // --- Resolution Scale Buttons ---
    let currentScale = 1.0;
    const canvas = document.getElementById('webgl-canvas');
    const resButtons = {
        '1.0': document.getElementById('res-1x'),
        '0.75': document.getElementById('res-75'),
        '0.5': document.getElementById('res-50')
    };

    function setScale(scale) {
        currentScale = scale;
        Object.entries(resButtons).forEach(([s, btn]) => {
            if (btn) btn.classList.toggle('active', parseFloat(s) === scale);
        });
        if (canvas) {
            const rect = canvas.getBoundingClientRect();
            canvas.width = Math.round(rect.width * scale * window.devicePixelRatio);
            canvas.height = Math.round(rect.height * scale * window.devicePixelRatio);
            canvas.style.width = rect.width + 'px';
            canvas.style.height = rect.height + 'px';
            drawWebGL();
        }
        console.log('[App] Resolution scale set to', scale);
    }

    Object.entries(resButtons).forEach(([scale, btn]) => {
        if (btn) {
            btn.addEventListener('click', () => setScale(parseFloat(scale)));
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                setScale(parseFloat(scale));
            }, { passive: false });
        }
    });

    // --- WebGL Test Canvas ---
    let gl = null;
    let webglProgram = null;
    let rotation = 0;

    function initWebGL() {
        if (!canvas) return;
        try {
            gl = canvas.getContext('webgl2', {
                alpha: true,
                antialias: true,
                preserveDrawingBuffer: true,
                powerPreference: 'high-performance'
            }) || canvas.getContext('webgl', {
                alpha: true,
                antialias: true,
                preserveDrawingBuffer: true
            });
            if (!gl) {
                console.warn('[App] WebGL not supported');
                engineStatus.textContent = 'WebGL Unavailable';
                engineStatus.style.background = 'rgba(239, 68, 68, 0.15)';
                engineStatus.style.color = '#EF4444';
                engineStatus.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                return;
            }
            setupShaders();
            resizeCanvas();
            animateWebGL();
            engineStatus.textContent = 'Engine Ready (WebGL2)';
        } catch (e) {
            console.error('[App] WebGL init error:', e);
            engineStatus.textContent = 'WebGL Error';
        }
    }

    function setupShaders() {
        const vsSource = `#version 300 es
        precision highp float;
        in vec2 a_position;
        uniform float u_time;
        uniform vec2 u_resolution;
        out vec2 v_uv;
        void main() {
            v_uv = a_position * 0.5 + 0.5;
            vec2 pos = a_position;
            float angle = u_time * 0.5;
            float s = sin(angle), c = cos(angle);
            pos = vec2(c * pos.x - s * pos.y, s * pos.x + c * pos.y);
            pos *= 0.8 + 0.2 * sin(u_time * 0.3);
            gl_Position = vec4(pos, 0.0, 1.0);
        }`;
        const fsSource = `#version 300 es
        precision highp float;
        in vec2 v_uv;
        out vec4 fragColor;
        uniform float u_time;
        void main() {
            vec2 uv = v_uv;
            vec3 col = mix(
                vec3(0.1, 0.2, 0.4),
                vec3(0.2, 0.5, 1.0),
                uv.y + 0.3 * sin(uv.x * 10.0 + u_time)
            );
            col += 0.15 * vec3(sin(uv.x * 20.0 + u_time), sin(uv.y * 20.0 + u_time), 0.0);
            float vignette = 1.0 - 1.2 * length(uv - 0.5);
            col *= vignette;
            fragColor = vec4(col, 1.0);
        }`;

        function createShader(type, source) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                console.error('Shader compile error:', gl.getShaderInfoLog(shader));
                gl.deleteShader(shader);
                return null;
            }
            return shader;
        }

        const vs = createShader(gl.VERTEX_SHADER, vsSource);
        const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
        if (!vs || !fs) return;

        webglProgram = gl.createProgram();
        gl.attachShader(webglProgram, vs);
        gl.attachShader(webglProgram, fs);
        gl.linkProgram(webglProgram);
        if (!gl.getProgramParameter(webglProgram, gl.LINK_STATUS)) {
            console.error('Program link error:', gl.getProgramInfoLog(webglProgram));
            return;
        }

        const positions = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

        const loc = gl.getAttribLocation(webglProgram, 'a_position');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        webglProgram.u_time = gl.getUniformLocation(webglProgram, 'u_time');
        webglProgram.u_resolution = gl.getUniformLocation(webglProgram, 'u_resolution');
    }

    function resizeCanvas() {
        if (!gl || !canvas) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio * currentScale;
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function drawWebGL() {
        if (!gl || !webglProgram) return;
        gl.useProgram(webglProgram);
        gl.uniform1f(webglProgram.u_time, performance.now() * 0.001);
        gl.uniform2f(webglProgram.u_resolution, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function animateWebGL() {
        drawWebGL();
        requestAnimationFrame(animateWebGL);
    }

    window.addEventListener('resize', resizeCanvas);

    // --- Android Bridge Helpers ---
    window.AndroidBridge = {
        saveData: (key, value) => {
            try {
                if (window.AndroidBridge && window.AndroidBridge.saveData) {
                    return window.AndroidBridge.saveData(key, value);
                }
                return false;
            } catch (e) { console.error('saveData error:', e); return false; }
        },
        loadData: (key) => {
            try {
                if (window.AndroidBridge && window.AndroidBridge.loadData) {
                    return window.AndroidBridge.loadData(key);
                }
                return '';
            } catch (e) { console.error('loadData error:', e); return ''; }
        },
        clearData: (key) => {
            try {
                if (window.AndroidBridge && window.AndroidBridge.clearData) {
                    return window.AndroidBridge.clearData(key);
                }
                return false;
            } catch (e) { console.error('clearData error:', e); return false; }
        },
        getAppInfo: () => {
            try {
                if (window.AndroidBridge && window.AndroidBridge.getAppInfo) {
                    return window.AndroidBridge.getAppInfo();
                }
                return '{}';
            } catch (e) { console.error('getAppInfo error:', e); return '{}'; }
        }
    };

    // --- Button Overlap Detection (for visual test) ---
    window.checkButtonOverlap = function() {
        const problems = [];
        const buttons = [
            document.getElementById('res-1x'),
            document.getElementById('res-75'),
            document.getElementById('res-50')
        ].filter(Boolean);
        for (let i = 0; i < buttons.length; i++) {
            const r1 = buttons[i].getBoundingClientRect();
            for (let j = i + 1; j < buttons.length; j++) {
                const r2 = buttons[j].getBoundingClientRect();
                const overlap = !(r1.right <= r2.left || r2.right <= r1.left ||
                                  r1.bottom <= r2.top || r2.bottom <= r1.top);
                if (overlap) {
                    problems.push(`Overlap: ${buttons[i].id} vs ${buttons[j].id}`);
                }
            }
        }
        return { problems, buttonCount: buttons.length };
    };

    // --- Initialization ---
    function init() {
        initWebGL();
        setScale(1.0);
        window.__appState = 'ready';
        console.log('[App] Initialized - ready for visual testing');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
