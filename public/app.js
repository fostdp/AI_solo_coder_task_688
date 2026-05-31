const canvas = document.getElementById('millCanvas');
const ctx = canvas.getContext('2d');
const yieldChartCanvas = document.getElementById('yieldChart');
const yieldCtx = yieldChartCanvas.getContext('2d');
const finenessChartCanvas = document.getElementById('finenessChart');
const finenessCtx = finenessChartCanvas.getContext('2d');

let isRunning = false;
let animationId = null;
let millRotation = 0;
let lastTime = 0;

const CX = 400;
const CY = 280;
const BASE_R = 170;
const WHEEL_R = 65;
const ARM_LEN = 95;

const processor = AncientFoodProcessing.createProcessor({
    centerX: CX, centerY: CY, millRadius: BASE_R,
    millWeight: 50, waterSpeed: 30, materialFeedRate: 10
});

let beanParticles = [];
let pulpDrops = [];
let waterDrops = [];
let steamParticles = [];
let wmrCurveCache = [];

function initBeanParticles() {
    beanParticles = [];
    for (let i = 0; i < 180; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 25 + Math.random() * (BASE_R - 40);
        beanParticles.push({
            x: CX + Math.cos(angle) * radius,
            y: CY + Math.sin(angle) * radius,
            baseAngle: angle,
            baseRadius: radius,
            size: 5 + Math.random() * 4,
            grindLevel: 0,
            wobble: Math.random() * Math.PI * 2
        });
    }
}

function drawBackground() {
    const bgGrad = ctx.createRadialGradient(CX, CY, 0, CX, CY, 450);
    bgGrad.addColorStop(0, '#ede4d0');
    bgGrad.addColorStop(0.7, '#e0d5be');
    bgGrad.addColorStop(1, '#c8bda6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 800, 600);

    ctx.fillStyle = '#a89070';
    ctx.fillRect(0, 500, 800, 100);
    const floorGrad = ctx.createLinearGradient(0, 500, 0, 600);
    floorGrad.addColorStop(0, '#a89070');
    floorGrad.addColorStop(1, '#8a7050');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 500, 800, 100);
}

function drawMillBase() {
    ctx.save();
    ctx.translate(CX, CY);

    ctx.shadowColor = 'rgba(0,0,0,0.15)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;

    const baseGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, BASE_R);
    baseGrad.addColorStop(0, '#b8b8b8');
    baseGrad.addColorStop(0.3, '#a0a0a0');
    baseGrad.addColorStop(0.7, '#808080');
    baseGrad.addColorStop(1, '#606060');

    ctx.beginPath();
    ctx.arc(0, 0, BASE_R, 0, Math.PI * 2);
    ctx.fillStyle = baseGrad;
    ctx.fill();
    ctx.strokeStyle = '#505050';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.shadowColor = 'transparent';

    for (let r = 40; r < BASE_R; r += 35) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(90,90,90,0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
        ctx.lineTo(Math.cos(a) * (BASE_R - 10), Math.sin(a) * (BASE_R - 10));
        ctx.strokeStyle = 'rgba(90,90,90,0.15)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    const wearFactor = processor.wear.wearLevel / 100;
    if (wearFactor > 0.05) {
        const scratchCount = Math.floor(15 * wearFactor);
        for (let i = 0; i < scratchCount; i++) {
            const a = (i / scratchCount) * Math.PI * 2 + millRotation * 0.1;
            const r = 50 + Math.random() * 100;
            const len = 8 + Math.random() * 15;
            const sx = Math.cos(a) * r;
            const sy = Math.sin(a) * r;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(
                sx + Math.cos(a + 0.5) * len,
                sy + Math.sin(a + 0.5) * len
            );
            ctx.strokeStyle = `rgba(60,60,60,${0.2 * wearFactor})`;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    }

    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    const centerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
    centerGrad.addColorStop(0, '#8B6914');
    centerGrad.addColorStop(1, '#5C3D0E');
    ctx.fillStyle = centerGrad;
    ctx.fill();
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
}

function drawMillWheel() {
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(millRotation);

    const wx = ARM_LEN;
    const wy = 0;

    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(millRotation * 3);

    const wheelGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, WHEEL_R);
    wheelGrad.addColorStop(0, '#c0c0c0');
    wheelGrad.addColorStop(0.4, '#909090');
    wheelGrad.addColorStop(0.8, '#707070');
    wheelGrad.addColorStop(1, '#505050');

    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    ctx.beginPath();
    ctx.arc(0, 0, WHEEL_R, 0, Math.PI * 2);
    ctx.fillStyle = wheelGrad;
    ctx.fill();
    ctx.strokeStyle = '#303030';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.shadowColor = 'transparent';

    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#5C3D0E';
    ctx.fill();
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
        ctx.lineTo(Math.cos(a) * 52, Math.sin(a) * 52);
        ctx.strokeStyle = '#404040';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
}

function drawMillArm() {
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(millRotation);

    const armGrad = ctx.createLinearGradient(0, -18, 0, 18);
    armGrad.addColorStop(0, '#9B7B3C');
    armGrad.addColorStop(0.5, '#7B5B2C');
    armGrad.addColorStop(1, '#5B3B1C');

    ctx.shadowColor = 'rgba(0,0,0,0.15)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    ctx.beginPath();
    ctx.roundRect(-12, -16, ARM_LEN + 24, 32, 6);
    ctx.fillStyle = armGrad;
    ctx.fill();
    ctx.strokeStyle = '#4a2a0a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.shadowColor = 'transparent';

    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#8B6914';
    ctx.fill();

    ctx.restore();
}

function drawBeanParticles() {
    beanParticles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

        if (p.grindLevel < 25) {
            ctx.fillStyle = '#6B3410';
        } else if (p.grindLevel < 50) {
            ctx.fillStyle = '#8B4513';
        } else if (p.grindLevel < 75) {
            ctx.fillStyle = '#C4956A';
        } else if (p.grindLevel < 90) {
            ctx.fillStyle = '#E8D5B5';
        } else {
            ctx.fillStyle = '#F5ECD5';
        }
        ctx.fill();

        if (p.grindLevel < 50) {
            ctx.strokeStyle = `rgba(60,30,10,0.3)`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
    });
}

function drawWaterFlow() {
    waterDrops.forEach(w => {
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.size, 0, Math.PI * 2);
        const alpha = Math.min(0.7, w.alpha);
        ctx.fillStyle = `rgba(100,180,230,${alpha})`;
        ctx.fill();
    });

    if (isRunning && processor.params.waterSpeed > 15) {
        const streamAlpha = 0.15 + (processor.params.waterSpeed / 80) * 0.2;
        ctx.save();
        ctx.globalAlpha = streamAlpha;
        ctx.strokeStyle = '#87CEEB';
        ctx.lineWidth = 2 + processor.params.waterSpeed / 30;
        ctx.beginPath();
        const startX = CX - 60;
        const startY = CY - BASE_R - 60;
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(CX - 30, CY - BASE_R + 20, CX - 20, CY - 30);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.restore();
    }
}

function drawSpout() {
    ctx.save();
    ctx.translate(CX + BASE_R + 20, CY + 40);

    const spoutGrad = ctx.createLinearGradient(-25, 0, 40, 0);
    spoutGrad.addColorStop(0, '#7B5B2C');
    spoutGrad.addColorStop(0.5, '#9B7B3C');
    spoutGrad.addColorStop(1, '#7B5B2C');

    ctx.fillStyle = spoutGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -25);
    ctx.lineTo(45, 5);
    ctx.lineTo(-22, 35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5B3B1C';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (isRunning && processor.state.yieldRate > 10) {
        const streamLen = 15 + processor.state.yieldRate * 0.3;
        ctx.beginPath();
        ctx.moveTo(45, 5);
        ctx.lineTo(45 + streamLen, 5 + streamLen * 0.4);
        ctx.strokeStyle = 'rgba(245,222,179,0.5)';
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    ctx.restore();
}

function drawPot() {
    const potX = CX + BASE_R + 85;
    const potY = CY + 130;

    ctx.save();
    ctx.translate(potX, potY);

    const potGrad = ctx.createLinearGradient(-45, 0, 45, 0);
    potGrad.addColorStop(0, '#7B4513');
    potGrad.addColorStop(0.3, '#A0622D');
    potGrad.addColorStop(0.7, '#A0622D');
    potGrad.addColorStop(1, '#7B4513');

    ctx.beginPath();
    ctx.moveTo(-50, -25);
    ctx.quadraticCurveTo(-65, 45, -42, 85);
    ctx.lineTo(42, 85);
    ctx.quadraticCurveTo(65, 45, 50, -25);
    ctx.closePath();
    ctx.fillStyle = potGrad;
    ctx.fill();
    ctx.strokeStyle = '#5C3310';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-55, -25);
    ctx.quadraticCurveTo(0, -35, 55, -25);
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 4;
    ctx.stroke();

    const pulpH = Math.min(processor.state.pulpVolume * 0.7, 90);
    if (pulpH > 2) {
        ctx.beginPath();
        ctx.moveTo(-46, 80 - pulpH);
        ctx.quadraticCurveTo(0, 74 - pulpH, 46, 80 - pulpH);
        ctx.lineTo(40, 82);
        ctx.lineTo(-40, 82);
        ctx.closePath();
        const pulpGrad = ctx.createLinearGradient(0, 80 - pulpH, 0, 82);
        pulpGrad.addColorStop(0, '#F5DEB3');
        pulpGrad.addColorStop(1, '#E8D5A0');
        ctx.fillStyle = pulpGrad;
        ctx.fill();
    }

    ctx.restore();
}

function drawStoneParticles() {
    processor.wear.wearParticles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(112,128,144,${p.alpha})`;
        ctx.fill();
    });
}

function drawPulpDrops() {
    pulpDrops.forEach(d => {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(d.x - 1, d.y - 1, 0, d.x, d.y, d.size);
        grad.addColorStop(0, `rgba(255,240,210,${d.alpha})`);
        grad.addColorStop(1, `rgba(230,200,150,${d.alpha * 0.7})`);
        ctx.fillStyle = grad;
        ctx.fill();
    });
}

function drawSteam() {
    steamParticles.forEach(s => {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220,220,220,${s.alpha})`;
        ctx.fill();
    });
}

function drawInfoOverlay() {
    if (!isRunning) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(CX - 100, CY - 20, 200, 40);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px Microsoft YaHei';
        ctx.textAlign = 'center';
        ctx.fillText('点击「开始研磨」启动', CX, CY + 6);
    }

    if (processor.wear.wearLevel > 5) {
        ctx.save();
        ctx.font = 'bold 13px Microsoft YaHei';
        ctx.fillStyle = '#c0392b';
        ctx.textAlign = 'center';
        ctx.fillText(`⚠ 磨损: ${processor.wear.wearLevel.toFixed(1)}%`, CX, CY - BASE_R - 15);
        ctx.restore();
    }

    if (isRunning) {
        ctx.save();
        ctx.font = '12px Microsoft YaHei';
        ctx.fillStyle = 'rgba(80,50,20,0.7)';
        ctx.textAlign = 'right';
        const s = processor.state;
        ctx.fillText(`细度: ${s.fineness.toFixed(0)}目 | 出浆: ${s.yieldRate.toFixed(0)}% | 水料比: ${s.waterMaterialRatio.toFixed(1)}`, 790, 590);
        ctx.restore();
    }
}

function updateBeanParticles(dt) {
    const grindRate = processor.grinding.calculateGrindRate(processor.params, processor.wear.state);

    beanParticles.forEach(p => {
        const dx = p.x - CX;
        const dy = p.y - CY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (isRunning && dist > 25 && dist < BASE_R - 15) {
            p.grindLevel = Math.min(100, p.grindLevel + grindRate * dt / 16);
            p.wobble += 0.05;
            const wobbleX = Math.sin(p.wobble) * 0.3;
            const wobbleY = Math.cos(p.wobble) * 0.3;
            p.x += wobbleX;
            p.y += wobbleY;

            const newAngle = Math.atan2(p.y - CY, p.x - CX) + 0.003 * processor.params.weightFactor;
            p.x = CX + Math.cos(newAngle) * dist;
            p.y = CY + Math.sin(newAngle) * dist;
        }

        if (isRunning && p.grindLevel >= 100 && Math.random() < 0.08) {
            pulpDrops.push({
                x: p.x, y: p.y,
                size: 3 + Math.random() * 2,
                alpha: 0.8,
                vx: 1 + Math.random() * 2,
                vy: 1.5 + Math.random()
            });
            p.grindLevel = 0;
            p.size = 5 + Math.random() * 4;
            const angle = Math.random() * Math.PI * 2;
            const radius = 25 + Math.random() * (BASE_R - 40);
            p.x = CX + Math.cos(angle) * radius;
            p.y = CY + Math.sin(angle) * radius;
        }

        if (isRunning && p.grindLevel < 30) {
            p.size = Math.max(3, p.size - 0.001 * grindRate * dt / 16);
        }
    });

    pulpDrops = pulpDrops.filter(d => {
        d.x += d.vx;
        d.y += d.vy;
        d.vy += 0.05;
        d.alpha -= 0.008;
        return d.alpha > 0 && d.y < 500;
    });

    if (isRunning && Math.random() < 0.4 * processor.params.waterFactor) {
        waterDrops.push({
            x: CX - 60 + Math.random() * 30,
            y: CY - BASE_R - 50 + Math.random() * 10,
            size: 2 + Math.random() * 3,
            alpha: 0.5 + Math.random() * 0.3,
            vy: 2 + Math.random() * 2
        });
    }

    waterDrops = waterDrops.filter(w => {
        w.y += w.vy;
        w.alpha -= 0.01;
        if (w.y > CY - 20) w.alpha -= 0.03;
        return w.alpha > 0 && w.y < CY + 50;
    });

    if (isRunning && processor.state.waterContent > 50 && Math.random() < 0.1) {
        steamParticles.push({
            x: CX - 40 + Math.random() * 80,
            y: CY - BASE_R + Math.random() * 30,
            size: 5 + Math.random() * 10,
            alpha: 0.15 + Math.random() * 0.15,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -0.5 - Math.random() * 0.5
        });
    }

    steamParticles = steamParticles.filter(s => {
        s.x += s.vx;
        s.y += s.vy;
        s.size += 0.1;
        s.alpha -= 0.002;
        return s.alpha > 0;
    });
}

function updatePhysics(dt) {
    if (!isRunning) return;

    const wearState = processor.wear.state;
    millRotation += 0.02 * processor.params.weightFactor * (1 - wearState.wearLevel * 0.005);

    processor.update(dt);
    updateBeanParticles(dt);
    updateDisplay();
}

function updateDisplay() {
    const s = processor.state;
    document.getElementById('fineness').textContent = s.fineness.toFixed(1);
    document.getElementById('yieldRate').textContent = s.yieldRate.toFixed(1);
    document.getElementById('pulpVolume').textContent = s.pulpVolume.toFixed(2);
    document.getElementById('viscosity').textContent = s.viscosity.toFixed(1);
    document.getElementById('waterContent').textContent = s.waterContent.toFixed(1);
    document.getElementById('stoneWear').textContent = processor.wear.wearLevel.toFixed(1);
    document.getElementById('particleD50').textContent = s.particleSizeDistribution.d50.toFixed(1);
    document.getElementById('grindTime').textContent = s.time.toFixed(1);
    document.getElementById('waterRatio').textContent = s.waterMaterialRatio.toFixed(2);
    document.getElementById('millEfficiency').textContent = (s.millEfficiency * 100).toFixed(1);
}

function drawCurveChart(canvasEl, ctxRef, curveData, xKey, yKey, title, yLabel, lineColor, fillColor) {
    const w = canvasEl.width;
    const h = canvasEl.height;
    const pad = { top: 20, right: 20, bottom: 35, left: 45 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    ctxRef.clearRect(0, 0, w, h);
    ctxRef.fillStyle = '#fafafa';
    ctxRef.fillRect(0, 0, w, h);

    if (!curveData || curveData.length < 2) {
        ctxRef.fillStyle = '#999';
        ctxRef.font = '13px Microsoft YaHei';
        ctxRef.textAlign = 'center';
        ctxRef.fillText('数据不足', w / 2, h / 2);
        return;
    }

    const xMin = Math.min(...curveData.map(d => d[xKey]));
    const xMax = Math.max(...curveData.map(d => d[xKey]));
    const yMin = 0;
    const yMax = Math.max(...curveData.map(d => d[yKey])) * 1.15;

    const toX = v => pad.left + ((v - xMin) / (xMax - xMin || 1)) * plotW;
    const toY = v => pad.top + plotH - (v / (yMax || 1)) * plotH;

    ctxRef.strokeStyle = '#e0e0e0';
    ctxRef.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
        const y = pad.top + (i / 4) * plotH;
        ctxRef.beginPath();
        ctxRef.moveTo(pad.left, y);
        ctxRef.lineTo(pad.left + plotW, y);
        ctxRef.stroke();

        ctxRef.fillStyle = '#aaa';
        ctxRef.font = '10px Arial';
        ctxRef.textAlign = 'right';
        ctxRef.fillText((yMax * (1 - i / 4)).toFixed(0), pad.left - 5, y + 4);
    }

    for (let i = 0; i < curveData.length; i++) {
        const x = toX(curveData[i][xKey]);
        ctxRef.beginPath();
        ctxRef.moveTo(x, pad.top);
        ctxRef.lineTo(x, pad.top + plotH);
        ctxRef.strokeStyle = '#eee';
        ctxRef.stroke();

        ctxRef.fillStyle = '#aaa';
        ctxRef.font = '10px Arial';
        ctxRef.textAlign = 'center';
        ctxRef.fillText(curveData[i][xKey].toFixed(1), x, pad.top + plotH + 15);
    }

    ctxRef.fillStyle = '#888';
    ctxRef.font = '10px Microsoft YaHei';
    ctxRef.textAlign = 'center';
    ctxRef.fillText('水料比', pad.left + plotW / 2, h - 3);

    ctxRef.save();
    ctxRef.translate(12, pad.top + plotH / 2);
    ctxRef.rotate(-Math.PI / 2);
    ctxRef.fillText(yLabel, 0, 0);
    ctxRef.restore();

    ctxRef.beginPath();
    ctxRef.moveTo(toX(curveData[0][xKey]), toY(curveData[0][yKey]));
    for (let i = 1; i < curveData.length; i++) {
        const prev = curveData[i - 1];
        const curr = curveData[i];
        const cpx = (toX(prev[xKey]) + toX(curr[xKey])) / 2;
        ctxRef.bezierCurveTo(cpx, toY(prev[yKey]), cpx, toY(curr[yKey]), toX(curr[xKey]), toY(curr[yKey]));
    }
    ctxRef.strokeStyle = lineColor;
    ctxRef.lineWidth = 2.5;
    ctxRef.stroke();

    ctxRef.lineTo(toX(curveData[curveData.length - 1][xKey]), pad.top + plotH);
    ctxRef.lineTo(toX(curveData[0][xKey]), pad.top + plotH);
    ctxRef.closePath();
    ctxRef.fillStyle = fillColor;
    ctxRef.fill();

    curveData.forEach(d => {
        ctxRef.beginPath();
        ctxRef.arc(toX(d[xKey]), toY(d[yKey]), 4, 0, Math.PI * 2);
        ctxRef.fillStyle = lineColor;
        ctxRef.fill();
        ctxRef.strokeStyle = '#fff';
        ctxRef.lineWidth = 1.5;
        ctxRef.stroke();
    });

    if (isRunning && processor.state.waterMaterialRatio >= xMin && processor.state.waterMaterialRatio <= xMax) {
        const curX = toX(processor.state.waterMaterialRatio);
        ctxRef.beginPath();
        ctxRef.moveTo(curX, pad.top);
        ctxRef.lineTo(curX, pad.top + plotH);
        ctxRef.strokeStyle = 'rgba(231,76,60,0.5)';
        ctxRef.lineWidth = 1.5;
        ctxRef.setLineDash([4, 4]);
        ctxRef.stroke();
        ctxRef.setLineDash([]);

        const interpY = interpolateCurve(curveData, xKey, yKey, processor.state.waterMaterialRatio);
        if (interpY !== null) {
            ctxRef.beginPath();
            ctxRef.arc(curX, toY(interpY), 6, 0, Math.PI * 2);
            ctxRef.fillStyle = '#e74c3c';
            ctxRef.fill();
            ctxRef.strokeStyle = '#fff';
            ctxRef.lineWidth = 2;
            ctxRef.stroke();
        }
    }
}

function interpolateCurve(data, xKey, yKey, xVal) {
    if (data.length < 2) return null;
    for (let i = 0; i < data.length - 1; i++) {
        if (xVal >= data[i][xKey] && xVal <= data[i + 1][xKey]) {
            const t = (xVal - data[i][xKey]) / (data[i + 1][xKey] - data[i][xKey]);
            return data[i][yKey] + t * (data[i + 1][yKey] - data[i][yKey]);
        }
    }
    return null;
}

function updateCharts() {
    fetch('/api/wmr')
        .then(r => r.json())
        .then(data => {
            wmrCurveCache = data;
            const yieldData = data.map(d => ({ wmr: d.wmr, yield_rate: d.yield_rate }));
            const finenessData = data.map(d => ({ wmr: d.wmr, fineness: d.fineness }));
            drawCurveChart(yieldChartCanvas, yieldCtx, yieldData, 'wmr', 'yield_rate', '出浆率', '出浆率(%)', '#3498db', 'rgba(52,152,219,0.12)');
            drawCurveChart(finenessChartCanvas, finenessCtx, finenessData, 'wmr', 'fineness', '细度', '细度(目)', '#27ae60', 'rgba(39,174,96,0.12)');
        })
        .catch(() => {
            const localData = processor.wmrStore.getAllData();
            const yieldData = localData.map(d => ({ wmr: d.wmr, yield_rate: d.yieldRate }));
            const finenessData = localData.map(d => ({ wmr: d.wmr, fineness: d.fineness }));
            drawCurveChart(yieldChartCanvas, yieldCtx, yieldData, 'wmr', 'yield_rate', '出浆率', '出浆率(%)', '#3498db', 'rgba(52,152,219,0.12)');
            drawCurveChart(finenessChartCanvas, finenessCtx, finenessData, 'wmr', 'fineness', '细度', '细度(目)', '#27ae60', 'rgba(39,174,96,0.12)');
        });
}

function redrawChartsFromLocal() {
    const localData = processor.wmrStore.getAllData();
    const yieldData = localData.map(d => ({ wmr: d.wmr, yield_rate: d.yieldRate }));
    const finenessData = localData.map(d => ({ wmr: d.wmr, fineness: d.fineness }));
    drawCurveChart(yieldChartCanvas, yieldCtx, yieldData, 'wmr', 'yield_rate', '出浆率', '出浆率(%)', '#3498db', 'rgba(52,152,219,0.12)');
    drawCurveChart(finenessChartCanvas, finenessCtx, finenessData, 'wmr', 'fineness', '细度', '细度(目)', '#27ae60', 'rgba(39,174,96,0.12)');
}

function runAnalysis() {
    const s = processor.state;
    if (s.fineness < 1) {
        document.getElementById('analysisResult').innerHTML = '<div style="text-align:center;color:#999;padding:12px">请先启动研磨获取浆样数据</div>';
        return;
    }

    fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            fineness: s.fineness,
            water_material_ratio: s.waterMaterialRatio,
            yield_rate: s.yieldRate
        })
    })
    .then(r => r.json())
    .then(analysis => {
        let html = '';
        html += `<div style="margin-bottom:8px"><strong>品质等级:</strong> <span class="grade-badge" style="background:${analysis.quality_grade.color}">${analysis.quality_grade.grade}</span></div>`;
        html += `<div style="margin-bottom:8px"><strong>推荐产品:</strong> ${analysis.recommendation}</div>`;

        if (analysis.matched_products && analysis.matched_products.length > 0) {
            html += '<div style="margin-bottom:6px"><strong>适配产品:</strong></div>';
            analysis.matched_products.forEach(p => {
                html += `<div class="product-card">
                    <span class="product-name">${p.name}</span>
                    <span class="product-dynasty"> · ${p.dynasty}代</span>
                    <div style="font-size:0.8rem;color:#666;margin-top:4px">${p.description}</div>
                    <div class="match-bar"><div class="match-bar-fill" style="width:${p.match_score}%"></div></div>
                    <div style="font-size:0.75rem;color:#888;margin-top:2px">匹配度: ${p.match_score}%</div>
                </div>`;
            });
        } else {
            html += '<div style="color:#999;padding:4px 0">当前参数不适配特定产品</div>';
        }

        if (analysis.suggestions && analysis.suggestions.length > 0) {
            html += '<div style="margin-top:8px"><strong>工艺建议:</strong></div>';
            analysis.suggestions.forEach(s => {
                html += `<div class="suggestion-item">${s}</div>`;
            });
        }

        html += `<div style="margin-top:8px;font-size:0.8rem;color:#aaa">最优水料比: ${analysis.optimal_wmr}</div>`;

        document.getElementById('analysisResult').innerHTML = html;
    })
    .catch(() => {
        document.getElementById('analysisResult').innerHTML = '<div style="color:#e74c3c;padding:8px">分析请求失败，请检查服务器</div>';
    });
}

function animate(currentTime) {
    const dt = lastTime ? currentTime - lastTime : 16;
    lastTime = currentTime;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();
    drawMillBase();
    drawBeanParticles();
    drawStoneParticles();
    drawWaterFlow();
    drawSteam();
    drawMillArm();
    drawMillWheel();
    drawSpout();
    drawPulpDrops();
    drawPot();
    drawInfoOverlay();

    updatePhysics(dt);

    if (isRunning && Math.floor(currentTime / 500) !== Math.floor((currentTime - dt) / 500)) {
        redrawChartsFromLocal();
    }

    animationId = requestAnimationFrame(animate);
}

function startSimulation() {
    if (isRunning) return;
    isRunning = true;
    lastTime = 0;

    fetch('/api/params', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            mill_weight: processor.params.millWeight,
            water_speed: processor.params.waterSpeed,
            material_feed_rate: processor.params.materialFeedRate,
            water_material_ratio: processor.params.waterMaterialRatio
        })
    });
}

function stopSimulation() {
    isRunning = false;
}

function resetSimulation() {
    isRunning = false;
    millRotation = 0;
    processor.reset();
    pulpDrops = [];
    waterDrops = [];
    steamParticles = [];
    initBeanParticles();
    updateDisplay();
    redrawChartsFromLocal();
}

function saveSnapshot() {
    processor.recordWMRData();
    const snapshot = processor.getSnapshot();

    fetch('/api/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot)
    }).then(() => {
        loadSnapshots();
        updateCharts();
    });
}

function loadSnapshots() {
    fetch('/api/snapshots?limit=10')
        .then(res => res.json())
        .then(snapshots => {
            const list = document.getElementById('snapshotList');
            if (snapshots.length === 0) {
                list.innerHTML = '<div class="empty-text">暂无快照记录</div>';
                return;
            }
            list.innerHTML = snapshots.map(s => `
                <div class="snapshot-item">
                    #${s.id} | WMR:${s.water_material_ratio ? s.water_material_ratio.toFixed(1) : '-'} | 细度:${s.fineness ? s.fineness.toFixed(0) : '-'}目 | 出浆:${s.yield_rate ? s.yield_rate.toFixed(0) : '-'}%
                </div>
            `).join('');
        });
}

function initEventListeners() {
    document.getElementById('weightSlider').addEventListener('input', e => {
        processor.setParams({ millWeight: parseInt(e.target.value) });
        document.getElementById('weightValue').textContent = processor.params.millWeight;
    });

    document.getElementById('waterSlider').addEventListener('input', e => {
        processor.setParams({ waterSpeed: parseInt(e.target.value) });
        document.getElementById('waterValue').textContent = processor.params.waterSpeed;
    });

    document.getElementById('feedSlider').addEventListener('input', e => {
        processor.setParams({ materialFeedRate: parseInt(e.target.value) });
        document.getElementById('feedValue').textContent = processor.params.materialFeedRate;
    });

    document.getElementById('startBtn').addEventListener('click', startSimulation);
    document.getElementById('stopBtn').addEventListener('click', stopSimulation);
    document.getElementById('resetBtn').addEventListener('click', resetSimulation);
    document.getElementById('snapshotBtn').addEventListener('click', saveSnapshot);
    document.getElementById('analysisBtn').addEventListener('click', runAnalysis);
}

function init() {
    initBeanParticles();
    initEventListeners();
    loadSnapshots();
    updateCharts();
    animate(0);
}

init();
