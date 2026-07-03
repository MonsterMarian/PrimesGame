// Color interpolation helper functions
function interpolateColor(color1, color2, factor) {
    const r = Math.round(color1[0] + (color2[0] - color1[0]) * factor);
    const g = Math.round(color1[1] + (color2[1] - color1[1]) * factor);
    const b = Math.round(color1[2] + (color2[2] - color1[2]) * factor);
    return `rgb(${r}, ${g}, ${b})`;
}

function getMultiStopColor(stops, factor) {
    if (factor <= 0) return `rgb(${stops[0].color.join(',')})`;
    if (factor >= 1) return `rgb(${stops[stops.length - 1].color.join(',')})`;
    
    for (let i = 0; i < stops.length - 1; i++) {
        const curr = stops[i];
        const next = stops[i+1];
        if (factor >= curr.pos && factor <= next.pos) {
            const localFactor = (factor - curr.pos) / (next.pos - curr.pos);
            return interpolateColor(curr.color, next.color, localFactor);
        }
    }
    return `rgb(${stops[stops.length - 1].color.join(',')})`;
}

// Colormap Themes Mapping
const COLOR_THEMES = {
    hsv: (t) => `hsl(${t * 360}, 100%, 55%)`,
    rainbow: (t) => `hsl(${(240 + t * 300) % 360}, 100%, 50%)`,
    cyberpunk: (t) => interpolateColor([255, 0, 122], [0, 240, 255], t), // Pink to Cyan
    magma: (t) => {
        const stops = [
            { pos: 0.0, color: [13, 8, 135] },
            { pos: 0.3, color: [126, 3, 168] },
            { pos: 0.6, color: [204, 71, 120] },
            { pos: 0.85, color: [248, 149, 64] },
            { pos: 1.0, color: [252, 255, 164] }
        ];
        return getMultiStopColor(stops, t);
    },
    electric: (t) => {
        const stops = [
            { pos: 0.0, color: [0, 0, 100] },
            { pos: 0.3, color: [0, 150, 255] },
            { pos: 0.6, color: [0, 240, 255] },
            { pos: 0.85, color: [200, 255, 255] },
            { pos: 1.0, color: [255, 255, 255] }
        ];
        return getMultiStopColor(stops, t);
    },
    'green-glow': (t) => {
        const stops = [
            { pos: 0.0, color: [0, 10, 0] },
            { pos: 0.5, color: [57, 255, 20] },
            { pos: 1.0, color: [255, 255, 255] }
        ];
        return getMultiStopColor(stops, t);
    },
    fire: (t) => {
        const stops = [
            { pos: 0.0, color: [20, 0, 0] },
            { pos: 0.4, color: [255, 60, 0] },
            { pos: 0.8, color: [255, 200, 0] },
            { pos: 1.0, color: [255, 255, 255] }
        ];
        return getMultiStopColor(stops, t);
    },
    monochrome: (t) => {
        const stops = [
            { pos: 0.0, color: [30, 30, 30] },
            { pos: 0.5, color: [255, 255, 255] },
            { pos: 1.0, color: [30, 30, 30] }
        ];
        return getMultiStopColor(stops, t);
    }
};

// Sieve of Eratosthenes cache
let primeCache = null;
let maxCachedLimit = -1;

function getPrimes(limit) {
    if (limit <= maxCachedLimit && primeCache) {
        return primeCache;
    }
    
    // Performance: Allocate Uint8Array for space & speed
    const isPrime = new Uint8Array(limit + 1);
    isPrime.fill(1);
    isPrime[0] = isPrime[1] = 0;
    
    const sqrtLimit = Math.sqrt(limit);
    for (let i = 2; i <= sqrtLimit; i++) {
        if (isPrime[i]) {
            for (let j = i * i; j <= limit; j += i) {
                isPrime[j] = 0;
            }
        }
    }
    
    primeCache = isPrime;
    maxCachedLimit = limit;
    return isPrime;
}

// Generate the Prime Walk path
function generatePrimeWalk(nSteps, isPrime, startDir, turnAngle) {
    // Directions: 0=UP (0,1), 1=RIGHT (1,0), 2=DOWN (0,-1), 3=LEFT (-1,0)
    const dx = [0, 1, 0, -1];
    const dy = [1, 0, -1, 0];
    
    const pathX = new Int32Array(nSteps + 1);
    const pathY = new Int32Array(nSteps + 1);
    
    let x = 0;
    let y = 0;
    let dirIdx = parseInt(startDir);
    
    pathX[0] = x;
    pathY[0] = y;
    
    let primeCount = 0;
    
    for (let step = 0; step < nSteps; step++) {
        x += dx[dirIdx];
        y += dy[dirIdx];
        pathX[step + 1] = x;
        pathY[step + 1] = y;
        
        const reachedNumber = step + 1;
        if (isPrime[reachedNumber]) {
            primeCount++;
            if (turnAngle === 90) {
                dirIdx = (dirIdx + 1) % 4; // Right
            } else if (turnAngle === -90) {
                dirIdx = (dirIdx + 3) % 4; // Left
            } else if (turnAngle === 180) {
                dirIdx = (dirIdx + 2) % 4; // Reverse
            }
        }
    }
    
    return { pathX, pathY, primeCount };
}

// App State Manager
class PrimeWalkApp {
    constructor() {
        this.canvas = document.getElementById('walkCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.viewport = document.getElementById('viewport');
        
        // Settings UI
        this.stepSlider = document.getElementById('stepSlider');
        this.stepInput = document.getElementById('stepInput');
        this.stepValue = document.getElementById('stepValue');
        this.lineWidthSlider = document.getElementById('lineWidth');
        this.startDirSelect = document.getElementById('startDir');
        this.turnAngleSelect = document.getElementById('turnAngle');
        this.glowSlider = document.getElementById('glowIntensity');
        this.speedSlider = document.getElementById('animSpeed');
        this.speedValue = document.getElementById('speedValue');
        
        // Buttons
        this.btnPlay = document.getElementById('btnPlay');
        this.btnPause = document.getElementById('btnPause');
        this.btnStep = document.getElementById('btnStep');
        this.btnReset = document.getElementById('btnReset');
        this.btnExport = document.getElementById('btnExport');
        this.mobileToggle = document.getElementById('mobileToggle');
        this.sidebarContent = document.getElementById('sidebarContent');
        
        // HUD & Stats
        this.hudZoom = document.getElementById('hudZoom');
        this.hudZoomIn = document.getElementById('hudZoomIn');
        this.hudZoomOut = document.getElementById('hudZoomOut');
        this.hudRecenter = document.getElementById('hudRecenter');
        this.statSteps = document.getElementById('statSteps');
        this.statPrimes = document.getElementById('statPrimes');
        this.statPos = document.getElementById('statPos');
        this.statSpan = document.getElementById('statSpan');
        this.progressBar = document.getElementById('progressBar');
        
        // Model Parameters
        this.nSteps = parseInt(this.stepInput.value);
        this.startDir = parseInt(this.startDirSelect.value);
        this.turnAngle = parseInt(this.turnAngleSelect.value);
        
        // Initialize step slider range
        this.stepSlider.max = this.nSteps;
        this.stepSlider.value = this.nSteps;
        this.theme = 'hsv';
        this.lineWidth = parseFloat(this.lineWidthSlider.value);
        this.glowIntensity = parseInt(this.glowSlider.value);
        
        // Navigation (Zoom & Pan) state
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        
        // Walk Data
        this.pathX = null;
        this.pathY = null;
        this.totalPrimes = 0;
        this.minX = 0;
        this.maxX = 0;
        this.minY = 0;
        this.maxY = 0;
        this.centerX = 0;
        this.centerY = 0;
        
        // Animation State
        this.currentDrawnSteps = 0;
        this.isPlaying = false;
        this.animSpeed = parseInt(this.speedSlider.value);
        this.animationFrameId = null;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.resizeCanvas();
        this.generateWalkData();
        this.currentDrawnSteps = this.nSteps; // Start fully drawn
        this.recenterView();
        this.draw();
    }
    
    setupEventListeners() {
        // Resize listener
        window.addEventListener('resize', () => {
            this.resizeCanvas();
            this.draw();
        });
        
        // stepSlider controls currentDrawnSteps
        this.stepSlider.addEventListener('input', (e) => {
            this.currentDrawnSteps = parseInt(e.target.value);
            this.updateHUD();
            this.draw();
        });
        
        // stepInput controls maximum steps (nSteps) and updates the slider's max limit
        this.stepInput.addEventListener('change', (e) => {
            let val = Math.max(10, parseInt(e.target.value) || 100000);
            e.target.value = val;
            
            this.nSteps = val;
            this.stepSlider.max = val;
            
            // Clamp current drawn steps to the new max steps if it exceeds it
            if (this.currentDrawnSteps > val) {
                this.currentDrawnSteps = val;
                this.stepSlider.value = val;
            }
            
            this.onParamsChange();
        });
        
        this.lineWidthSlider.addEventListener('input', (e) => {
            this.lineWidth = parseFloat(e.target.value);
            this.draw();
        });
        
        this.startDirSelect.addEventListener('change', (e) => {
            this.startDir = parseInt(e.target.value);
            this.onParamsChange();
        });
        
        this.turnAngleSelect.addEventListener('change', (e) => {
            this.turnAngle = parseInt(e.target.value);
            this.onParamsChange();
        });
        
        this.glowSlider.addEventListener('input', (e) => {
            this.glowIntensity = parseInt(e.target.value);
            this.draw();
        });
        
        this.speedSlider.addEventListener('input', (e) => {
            this.animSpeed = parseInt(e.target.value);
            this.updateSpeedUI();
        });
        
        // Buttons
        this.btnPlay.addEventListener('click', () => this.play());
        this.btnPause.addEventListener('click', () => this.pause());
        this.btnStep.addEventListener('click', () => this.step());
        this.btnReset.addEventListener('click', () => this.reset());
        this.btnExport.addEventListener('click', () => this.exportPNG());
        
        // Mobile Sidebar Toggle
        this.mobileToggle.addEventListener('click', () => {
            const sidebar = document.querySelector('.sidebar');
            sidebar.classList.toggle('collapsed');
            const isCollapsed = sidebar.classList.contains('collapsed');
            this.mobileToggle.querySelector('i').className = isCollapsed ? 'fa-solid fa-bars' : 'fa-solid fa-xmark';
        });
        
        // Themes Selection
        const themePresets = document.getElementById('themePresets');
        themePresets.addEventListener('click', (e) => {
            const btn = e.target.closest('.preset-btn');
            if (!btn) return;
            
            themePresets.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            this.theme = btn.getAttribute('data-preset');
            this.draw();
        });
        
        // Canvas Interactions (Pan & Zoom)
        this.viewport.addEventListener('mousedown', (e) => this.onMouseDown(e));
        window.addEventListener('mousemove', (e) => this.onMouseMove(e));
        window.addEventListener('mouseup', () => this.onMouseUp());
        this.viewport.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
        
        // Mobile Touch Gestures
        this.viewport.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
        this.viewport.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
        this.viewport.addEventListener('touchend', () => this.onTouchEnd());
        
        // HUD buttons
        this.hudZoomIn.addEventListener('click', () => this.zoomAroundCenter(1.3));
        this.hudZoomOut.addEventListener('click', () => this.zoomAroundCenter(1 / 1.3));
        this.hudRecenter.addEventListener('click', () => this.recenterView());
    }
    
    resizeCanvas() {
        const rect = this.viewport.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
    }
    
    generateWalkData() {
        this.nSteps = parseInt(this.stepInput.value);
        this.stepValue.innerText = this.nSteps.toLocaleString();
        
        // Get boolean array of primes
        const primes = getPrimes(this.nSteps);
        
        // Calculate path
        const result = generatePrimeWalk(this.nSteps, primes, this.startDir, this.turnAngle);
        this.pathX = result.pathX;
        this.pathY = result.pathY;
        this.totalPrimes = result.primeCount;
        
        // Calculate bounding box for recentering
        this.calculateBounds();
    }
    
    calculateBounds() {
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        
        const count = this.nSteps; // Always calculate bounds based on the full generated path
        for (let i = 0; i <= count; i++) {
            const x = this.pathX[i];
            const y = this.pathY[i];
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
        
        this.minX = minX === Infinity ? -1 : minX;
        this.maxX = maxX === -Infinity ? 1 : maxX;
        this.minY = minY === Infinity ? -1 : minY;
        this.maxY = maxY === -Infinity ? 1 : maxY;
        
        this.centerX = (this.minX + this.maxX) / 2;
        this.centerY = (this.minY + this.maxY) / 2;
        
        // Update Stats UI
        const w = Math.abs(this.maxX - this.minX);
        const h = Math.abs(this.maxY - this.minY);
        this.statSpan.innerText = `${w} x ${h}`;
    }
    
    recenterView() {
        this.calculateBounds();
        const rect = this.viewport.getBoundingClientRect();
        
        const w = Math.abs(this.maxX - this.minX) || 1;
        const h = Math.abs(this.maxY - this.minY) || 1;
        
        // 10% margin padding
        const margin = 0.85;
        const scaleX = (rect.width * margin) / w;
        const scaleY = (rect.height * margin) / h;
        
        this.scale = Math.min(scaleX, scaleY);
        this.offsetX = 0;
        this.offsetY = 0;
        
        this.updateHUD();
        this.draw();
    }
    
    onParamsChange() {
        this.generateWalkData();
        if (!this.isPlaying) {
            this.currentDrawnSteps = this.nSteps;
            this.recenterView();
        }
        this.draw();
    }
    
    updateSpeedUI() {
        if (this.animSpeed > 100) {
            this.speedValue.innerText = 'Instant';
        } else {
            this.speedValue.innerText = `${this.animSpeed} px/f`;
        }
    }
    
    updateHUD() {
        this.hudZoom.innerText = `${Math.round(this.scale * 100)}%`;
        
        // Update label value dynamically next to the Slider
        this.stepValue.innerText = this.currentDrawnSteps.toLocaleString();
        
        // Progress percentage
        const progress = Math.min(100, (this.currentDrawnSteps / this.nSteps) * 100);
        this.progressBar.style.width = `${progress}%`;
        this.statSteps.innerText = `${this.currentDrawnSteps.toLocaleString()} / ${this.nSteps.toLocaleString()}`;
        
        // Primes percentage
        // Estimate primes drawn so far: count primes up to current step
        const stepPct = this.currentDrawnSteps / this.nSteps;
        const primesDrawn = Math.round(this.totalPrimes * stepPct);
        const primePct = ((primesDrawn / (this.currentDrawnSteps || 1)) * 100).toFixed(1);
        this.statPrimes.innerText = `${primesDrawn.toLocaleString()} (${primePct}%)`;
        
        // End Coordinates
        if (this.pathX && this.pathX.length > 0) {
            const lastIdx = Math.min(this.currentDrawnSteps, this.nSteps);
            this.statPos.innerText = `(${this.pathX[lastIdx]}, ${this.pathY[lastIdx]})`;
        }
    }
    
    // Zoom around canvas center
    zoomAroundCenter(factor) {
        const rect = this.viewport.getBoundingClientRect();
        const mx = rect.width / 2;
        const my = rect.height / 2;
        
        const newScale = Math.max(0.01, Math.min(100000, this.scale * factor));
        const r = newScale / this.scale;
        
        this.offsetX = (mx - rect.width / 2) * (1 - r) + this.offsetX * r;
        this.offsetY = (my - rect.height / 2) * (1 - r) + this.offsetY * r;
        this.scale = newScale;
        
        this.updateHUD();
        this.draw();
    }
    
    // Mouse Event Handlers
    onMouseDown(e) {
        this.isDragging = true;
        this.dragStartX = e.clientX - this.offsetX;
        this.dragStartY = e.clientY - this.offsetY;
    }
    
    onMouseMove(e) {
        if (!this.isDragging) return;
        this.offsetX = e.clientX - this.dragStartX;
        this.offsetY = e.clientY - this.dragStartY;
        this.draw();
    }
    
    onMouseUp() {
        this.isDragging = false;
    }
    
    onWheel(e) {
        e.preventDefault();
        const rect = this.viewport.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        
        const zoomFactor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
        const newScale = Math.max(0.01, Math.min(100000, this.scale * zoomFactor));
        const r = newScale / this.scale;
        
        this.offsetX = (mx - rect.width / 2) * (1 - r) + this.offsetX * r;
        this.offsetY = (my - rect.height / 2) * (1 - r) + this.offsetY * r;
        this.scale = newScale;
        
        this.updateHUD();
        this.draw();
    }
    
    // Touch Events for Mobile (Pinch to Zoom & Drag to Pan)
    onTouchStart(e) {
        if (e.touches.length === 1) {
            this.isDragging = true;
            this.dragStartX = e.touches[0].clientX - this.offsetX;
            this.dragStartY = e.touches[0].clientY - this.offsetY;
        } else if (e.touches.length === 2) {
            this.isDragging = false;
            this.touchStartDist = this.getTouchDist(e);
            this.touchStartScale = this.scale;
            
            const rect = this.viewport.getBoundingClientRect();
            this.touchMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
            this.touchMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
        }
    }
    
    onTouchMove(e) {
        e.preventDefault();
        const rect = this.viewport.getBoundingClientRect();
        
        if (this.isDragging && e.touches.length === 1) {
            this.offsetX = e.touches[0].clientX - this.dragStartX;
            this.offsetY = e.touches[0].clientY - this.dragStartY;
            this.draw();
        } else if (e.touches.length === 2) {
            const dist = this.getTouchDist(e);
            const factor = dist / this.touchStartDist;
            
            const newScale = Math.max(0.01, Math.min(100000, this.touchStartScale * factor));
            const r = newScale / this.scale;
            
            this.offsetX = (this.touchMidX - rect.width / 2) * (1 - r) + this.offsetX * r;
            this.offsetY = (this.touchMidY - rect.height / 2) * (1 - r) + this.offsetY * r;
            this.scale = newScale;
            
            this.updateHUD();
            this.draw();
        }
    }
    
    onTouchEnd() {
        this.isDragging = false;
    }
    
    getTouchDist(e) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    // Drawing Animation Logic
    play() {
        if (this.isPlaying) return;
        
        if (this.currentDrawnSteps >= this.nSteps) {
            this.currentDrawnSteps = 0;
            this.recenterView();
        }
        
        this.isPlaying = true;
        this.btnPlay.style.display = 'none';
        this.btnPause.style.display = 'inline-flex';
        
        const loop = () => {
            if (!this.isPlaying) return;
            
            if (this.animSpeed > 100) {
                // Instant draw
                this.currentDrawnSteps = this.nSteps;
            } else {
                // Advance by speed steps per frame
                this.currentDrawnSteps = Math.min(this.nSteps, this.currentDrawnSteps + this.animSpeed);
            }
            
            this.updateHUD();
            this.draw();
            
            if (this.currentDrawnSteps >= this.nSteps) {
                this.pause();
            } else {
                this.animationFrameId = requestAnimationFrame(loop);
            }
        };
        
        this.animationFrameId = requestAnimationFrame(loop);
    }
    
    pause() {
        this.isPlaying = false;
        this.btnPlay.style.display = 'inline-flex';
        this.btnPause.style.display = 'none';
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }
    
    step() {
        this.pause();
        this.currentDrawnSteps = Math.min(this.nSteps, this.currentDrawnSteps + 1);
        this.updateHUD();
        this.draw();
    }
    
    reset() {
        this.pause();
        this.currentDrawnSteps = 0;
        this.recenterView();
        this.updateHUD();
        this.draw();
    }
    
    // Core Rendering Loop
    draw() {
        const rect = this.viewport.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const ctx = this.ctx;
        
        ctx.save();
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Deep black background matching Python script
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Apply camera matrices
        ctx.translate((rect.width / 2 + this.offsetX) * dpr, (rect.height / 2 + this.offsetY) * dpr);
        ctx.scale(this.scale * dpr, -this.scale * dpr); // Flip Y to match Cartesian space
        ctx.translate(-this.centerX, -this.centerY);
        
        // Render segments in chunks for performance
        this.renderPathSegments(ctx, this.currentDrawnSteps);
        
        ctx.restore();
    }
    
    renderPathSegments(ctx, stepsLimit) {
        if (!this.pathX || stepsLimit < 1) return;
        
        const count = Math.min(stepsLimit, this.nSteps);
        
        // Optimizing renderer by grouping segments into batches of similar colors
        const maxDrawCalls = 500;
        const groupSize = Math.max(1, Math.floor(count / maxDrawCalls));
        
        // Keep line width constant in screen/output pixels
        const matrix = ctx.getTransform();
        const currentScale = Math.sqrt(matrix.a * matrix.a + matrix.b * matrix.b) || 1;
        ctx.lineWidth = this.lineWidth / currentScale;
        
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        const themeFn = COLOR_THEMES[this.theme] || COLOR_THEMES.hsv;
        
        for (let i = 0; i < count; i += groupSize) {
            const endIdx = Math.min(count, i + groupSize);
            
            ctx.beginPath();
            ctx.moveTo(this.pathX[i], this.pathY[i]);
            
            for (let j = i + 1; j <= endIdx; j++) {
                ctx.lineTo(this.pathX[j], this.pathY[j]);
            }
            
            // Factor t along the walk path
            const t = i / this.nSteps;
            const strokeColor = themeFn(t);
            ctx.strokeStyle = strokeColor;
            
            // Neon Glow effect
            if (this.glowIntensity > 0) {
                ctx.shadowBlur = this.glowIntensity;
                ctx.shadowColor = strokeColor;
            } else {
                ctx.shadowBlur = 0;
            }
            
            ctx.stroke();
        }
    }
    
    // High-Resolution Export
    exportPNG() {
        this.pause();
        
        const w = Math.abs(this.maxX - this.minX) || 1;
        const h = Math.abs(this.maxY - this.minY) || 1;
        
        // Target high-resolution dimension (max 3000px width or height)
        const maxExportDim = 3000;
        let exportW, exportH;
        
        if (w > h) {
            exportW = maxExportDim;
            exportH = Math.round(maxExportDim * (h / w));
        } else {
            exportH = maxExportDim;
            exportW = Math.round(maxExportDim * (w / h));
        }
        
        // Create offscreen canvas for rendering
        const offCanvas = document.createElement('canvas');
        offCanvas.width = exportW;
        offCanvas.height = exportH;
        const offCtx = offCanvas.getContext('2d');
        
        // Background black
        offCtx.fillStyle = '#000000';
        offCtx.fillRect(0, 0, exportW, exportH);
        
        // Compute fits with 5% padding
        const padRatio = 0.90;
        const scale = Math.min((exportW * padRatio) / w, (exportH * padRatio) / h);
        
        offCtx.save();
        // Center of canvas, zoom in, flip Y, center walk
        offCtx.translate(exportW / 2, exportH / 2);
        offCtx.scale(scale, -scale);
        offCtx.translate(-this.centerX, -this.centerY);
        
        // Render all generated steps
        // Adjust line width proportionally to the export canvas size
        const originalWidth = this.lineWidth;
        const rect = this.viewport.getBoundingClientRect();
        
        // Scale the line width up based on export resolution relative to screen width
        const resolutionRatio = exportW / (rect.width || 1);
        this.lineWidth = originalWidth * resolutionRatio;
        
        this.renderPathSegments(offCtx, this.nSteps);
        
        offCtx.restore();
        
        // Restore active settings
        this.lineWidth = originalWidth;
        
        // Trigger download
        const dataURL = offCanvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `prime_walk_${this.theme}_${this.nSteps}.png`;
        link.href = dataURL;
        link.click();
    }
}

// Instantiate App
window.addEventListener('DOMContentLoaded', () => {
    window.app = new PrimeWalkApp();
});
