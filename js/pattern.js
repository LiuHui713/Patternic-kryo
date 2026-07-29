/**
 * 东华原型 - 女子上衣原型绘图模块
 * 
 * 基于图片精确分析的关键理解：
 * 1. 袖笼是U形/马蹄形，底部在BL线下方凸出
 * 2. 背幅线和胸幅线只从上平线画到BL（竖线），但袖笼弧线在BL附近与之相切
 * 3. 角平分线方向：从(背幅线,BL)交点向右下45°、从(胸幅线,BL)交点向左下45°
 * 4. ▲辅助点在BL线下方
 * 5. 领口弧线向下凸出（向WL方向）
 * 6. 肩省省尖向WL方向
 */

class PatternDrawer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.pxPerCm = 10;
        this.data = null;
        this.isDragging = false;
        this.lastMouse = { x: 0, y: 0 };
        this.initInteraction();
    }

    initInteraction() {
        this.canvas.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.lastMouse = { x: e.clientX, y: e.clientY };
            this.canvas.style.cursor = 'grabbing';
        });
        this.canvas.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;
            this.offsetX += e.clientX - this.lastMouse.x;
            this.offsetY += e.clientY - this.lastMouse.y;
            this.lastMouse = { x: e.clientX, y: e.clientY };
            this.draw();
        });
        this.canvas.addEventListener('mouseup', () => { this.isDragging = false; this.canvas.style.cursor = 'grab'; });
        this.canvas.addEventListener('mouseleave', () => { this.isDragging = false; this.canvas.style.cursor = 'grab'; });
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.scale *= e.deltaY > 0 ? 0.9 : 1.1;
            this.scale = Math.max(0.2, Math.min(5, this.scale));
            this.draw();
        });
        this.canvas.style.cursor = 'grab';
    }

    resize() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    setData(data) { this.data = data; this.fitView(); }

    fitView() {
        if (!this.data) return;
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const d = this.data;
        const totalW = d.frameWidth + 12;
        const totalH = d.frameHeight + 12;
        const scaleX = (rect.width - 20) / (totalW * this.pxPerCm);
        const scaleY = (rect.height - 20) / (totalH * this.pxPerCm);
        this.scale = Math.min(scaleX, scaleY, 4);
        this.offsetX = (rect.width - totalW * this.pxPerCm * this.scale) / 2;
        this.offsetY = (rect.height - totalH * this.pxPerCm * this.scale) / 2;
        this.draw();
    }

    cm(v) { return v * this.pxPerCm; }

    draw() {
        if (!this.data) return;
        this.resize();
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.save();
        ctx.translate(this.offsetX, this.offsetY);
        ctx.scale(this.scale, this.scale);
        this.drawPattern(ctx, this.data, this.cm(6), this.cm(6));
        ctx.restore();
    }

    drawPattern(ctx, d, ox, oy) {
        const cm = (v) => this.cm(v);
        const W = d.frameWidth;
        const H = d.frameHeight;
        const BL = d.bustLineDepth;
        const BW = d.backWidth;
        const FW = d.frontWidth;
        const sideX = d.sideSeamX; // W/2

        // ===== 辅助线 =====
        // 矩形框
        ctx.strokeStyle = '#ccc'; ctx.lineWidth = 0.5;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(ox, oy, cm(W), cm(H));
        ctx.setLineDash([]);

        // BL线
        this.dashedLine(ctx, ox, oy + cm(BL), ox + cm(W), oy + cm(BL), '#999', [8, 4]);
        // 侧缝线
        this.dashedLine(ctx, ox + cm(sideX), oy, ox + cm(sideX), oy + cm(H), '#bbb', [4, 4]);
        // 背幅线（从上平线到BL）
        this.dashedLine(ctx, ox + cm(BW), oy, ox + cm(BW), oy + cm(BL), '#bbb', [4, 4]);
        // 胸幅线（从上平线到BL）
        this.dashedLine(ctx, ox + cm(W - FW), oy, ox + cm(W - FW), oy + cm(BL), '#bbb', [4, 4]);

        // ===== 关键坐标计算 =====
        // 后领口
        const neckW = d.backNeckWidth; // ◎
        const neckD = d.backNeckDepth; // ○ = ◎/3
        const bnpX = ox;
        const bnpY = oy + cm(neckD);
        const snpBX = ox + cm(neckW);
        const snpBY = oy;

        // 后肩端：背幅线上从上平线下量○，再向外(右)2cm
        const backShEndX = ox + cm(BW + 2);
        const backShEndY = oy + cm(neckD);

        // 前领口
        const fnW = d.frontNeckWidth; // ◎-0.2
        const fnD = d.frontNeckDepth; // ◎+1
        const frontDrop = d.frontDrop; // 前下落 = 前领宽/2
        const snpFX = ox + cm(W - fnW);
        const snpFY = oy + cm(frontDrop);
        const fnpX = ox + cm(W);
        const fnpY = oy + cm(frontDrop + fnD);

        // 前肩端：胸幅线上平线交点下量2○，前肩线长=◆-1.8
        const frontShRefY = oy + cm(neckD * 2); // 从上平线下量2○
        const fnStartX = snpFX;
        const fnStartY = snpFY + cm(0.5); // 领宽线下0.5cm
        const fShLenPx = cm(d.frontShoulderLength);
        const fShDy = frontShRefY - fnStartY;
        const fShDx = Math.sqrt(Math.max(0, fShLenPx * fShLenPx - fShDy * fShDy));
        const frontShEndX = fnStartX - fShDx;
        const frontShEndY = frontShRefY;

        // 袖笼关键点
        // ▲ = (侧缝X - 背幅宽) / 2 (在BL线上的距离)
        const triLen = d.armholeTriangle; // ▲

        // 后袖笼角平分线辅助点：从(背幅线, BL)向右下45°量▲+0.3
        const backCornerX = ox + cm(BW);
        const backCornerY = oy + cm(BL);
        const backTriX = backCornerX + cm((triLen + 0.3) * 0.707);
        const backTriY = backCornerY + cm((triLen + 0.3) * 0.707);

        // 前袖笼角平分线辅助点：从(胸幅线, BL)向左下45°量▲
        const frontCornerX = ox + cm(W - FW);
        const frontCornerY = oy + cm(BL);
        const frontTriX = frontCornerX - cm(triLen * 0.707);
        const frontTriY = frontCornerY + cm(triLen * 0.707);

        // 袖笼最底点：侧缝线与BL交点附近（实际上袖笼U形底部）
        // 从图上看，U形底部在BL线下方，约在两个▲点连线的最底
        const armBottomX = ox + cm(sideX);
        const armBottomY = Math.max(backTriY, frontTriY) + cm(1); // U底在▲点下方约1cm

        // 合印点：袖笼深(肩端到armBottom)的中点再下2.5cm
        const backNotchY = (backShEndY + armBottomY) / 2 + cm(2.5);
        const frontNotchY = (frontShEndY + armBottomY) / 2 + cm(2.5);

        // ===== 绘制轮廓 =====
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1.8;

        // --- 后领口弧线（从BNP到SNP，向下凸出）---
        ctx.beginPath();
        ctx.moveTo(bnpX, bnpY);
        ctx.quadraticCurveTo(
            bnpX + cm(neckW * 0.5), bnpY + cm(neckD * 0.3),
            snpBX, snpBY
        );
        ctx.stroke();

        // --- 后肩线 ---
        ctx.beginPath();
        ctx.moveTo(snpBX, snpBY);
        ctx.lineTo(backShEndX, backShEndY);
        ctx.stroke();

        // --- 后袖笼弧线（U形，从后肩端→下方→侧缝底→上方→前肩端）---
        // 后半部分：后肩端 → 与背幅线相切 → 角平分线点 → U底
        ctx.beginPath();
        ctx.moveTo(backShEndX, backShEndY);
        // 从肩端向下，与背幅线相切意味着弧线在背幅线处垂直向下通过
        ctx.bezierCurveTo(
            backShEndX, backShEndY + cm(3),    // CP1: 肩端正下方
            backCornerX + cm(1), backCornerY,   // CP2: 背幅线BL交点右侧（保证弧线切背幅线）
            backTriX, backTriY                   // 到达角平分线辅助点
        );
        // 从角平分线点到U底
        ctx.quadraticCurveTo(
            armBottomX, backTriY + cm(0.5),
            armBottomX, armBottomY
        );
        ctx.stroke();

        // 前半部分：U底 → 前角平分线点 → 与胸幅线相切 → 前肩端
        ctx.beginPath();
        ctx.moveTo(armBottomX, armBottomY);
        ctx.quadraticCurveTo(
            armBottomX, frontTriY + cm(0.5),
            frontTriX, frontTriY
        );
        ctx.bezierCurveTo(
            frontCornerX - cm(1), frontCornerY,  // CP1: 胸幅线BL交点左侧
            frontShEndX, frontShEndY + cm(3),    // CP2: 前肩端正下方
            frontShEndX, frontShEndY              // 前肩端
        );
        ctx.stroke();

        // --- 前领口弧线（从FNP到SNP起点，向下凸出）---
        ctx.beginPath();
        ctx.moveTo(fnpX, fnpY);
        ctx.quadraticCurveTo(
            fnpX - cm(fnW * 0.2), fnpY + cm(fnD * 0.15),
            fnStartX, fnStartY
        );
        ctx.stroke();

        // --- 前肩线 ---
        ctx.beginPath();
        ctx.moveTo(fnStartX, fnStartY);
        ctx.lineTo(frontShEndX, frontShEndY);
        ctx.stroke();

        // --- 侧缝线（BL以下：从armBottom到WL） ---
        // 后侧缝在WL向后移2cm
        const backSideWX = ox + cm(sideX - 2);
        const frontSideWX = ox + cm(sideX + 2);
        ctx.beginPath();
        ctx.moveTo(armBottomX, armBottomY);
        ctx.lineTo(backSideWX, oy + cm(H));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(armBottomX, armBottomY);
        ctx.lineTo(frontSideWX, oy + cm(H));
        ctx.stroke();

        // --- 后腰线 ---
        ctx.beginPath();
        ctx.moveTo(backSideWX, oy + cm(H));
        ctx.lineTo(ox, oy + cm(H));
        ctx.stroke();

        // --- 后中心线 ---
        ctx.beginPath();
        ctx.moveTo(ox, oy + cm(H));
        ctx.lineTo(bnpX, bnpY);
        ctx.stroke();

        // --- 前腰线 ---
        ctx.beginPath();
        ctx.moveTo(frontSideWX, oy + cm(H));
        ctx.lineTo(ox + cm(W), oy + cm(H));
        ctx.stroke();

        // --- 前中心线 ---
        ctx.beginPath();
        ctx.moveTo(ox + cm(W), oy + cm(H));
        ctx.lineTo(fnpX, fnpY);
        ctx.stroke();

        // ===== 省道 =====
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 1.2;

        // --- 后肩省（省尖向WL方向=向下）---
        // 位于肩线中段，省量约1.8cm(4.5+1.5总共分两个但简化为一个)
        const sdPos = 0.4;
        const sd1X = snpBX + (backShEndX - snpBX) * sdPos;
        const sd1Y = snpBY + (backShEndY - snpBY) * sdPos;
        const sdDirX = (backShEndX - snpBX);
        const sdDirY = (backShEndY - snpBY);
        const sdLen = Math.sqrt(sdDirX * sdDirX + sdDirY * sdDirY);
        const sd2X = sd1X + (sdDirX / sdLen) * cm(1.8);
        const sd2Y = sd1Y + (sdDirY / sdLen) * cm(1.8);
        // 省尖直接向下约7cm（如图3所示）
        const sdTipX = (sd1X + sd2X) / 2;
        const sdTipY = (sd1Y + sd2Y) / 2 + cm(7);

        ctx.beginPath();
        ctx.moveTo(sd1X, sd1Y);
        ctx.lineTo(sdTipX, sdTipY);
        ctx.lineTo(sd2X, sd2Y);
        ctx.stroke();

        // --- 后腰省 ---
        // 在后片背幅线位置附近，省尖向上（向BL方向）
        const backWDartX = ox + cm(BW * 0.55);
        const backWDartTipY = oy + cm(BL + 2); // 省尖在BL下方2cm
        const backWDartHalfW = cm(1.5);
        ctx.beginPath();
        ctx.moveTo(backWDartX - backWDartHalfW, oy + cm(H));
        ctx.lineTo(backWDartX, backWDartTipY);
        ctx.lineTo(backWDartX + backWDartHalfW, oy + cm(H));
        ctx.stroke();

        // --- 前腰省（省尖在BP点）---
        // BP位置：前胸宽的1/2向后(左)0.7cm，在BL线上
        const bpX = ox + cm(W - FW / 2 - 0.7);
        const bpY = oy + cm(BL);
        const frontWDartHalfW = cm(1.5);
        ctx.beginPath();
        ctx.moveTo(bpX - frontWDartHalfW, oy + cm(H));
        ctx.lineTo(bpX, bpY);
        ctx.lineTo(bpX + frontWDartHalfW, oy + cm(H));
        ctx.stroke();

        // BP点标记
        ctx.fillStyle = '#c0392b';
        ctx.beginPath();
        ctx.arc(bpX, bpY, 3, 0, Math.PI * 2);
        ctx.fill();

        // ===== 合印点标记 =====
        ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
        this.drawCross(ctx, backCornerX + cm(1.5), backNotchY, cm(0.4));
        this.drawCross(ctx, frontCornerX - cm(1.5), frontNotchY, cm(0.4));

        // ===== 标注 =====
        this.pointLabel(ctx, bnpX, bnpY, 'BNP', 'left');
        this.pointLabel(ctx, snpBX, snpBY, 'SNP', 'top');
        this.pointLabel(ctx, snpFX, snpFY, 'SNP', 'top');
        this.pointLabel(ctx, fnpX, fnpY, 'FNP', 'right');
        this.pointLabel(ctx, bpX, bpY, 'BP', 'right');

        this.label(ctx, '后', ox + cm(BW * 0.5), oy + cm(BL * 0.5), 16);
        this.label(ctx, '前', ox + cm(W - FW * 0.5), oy + cm(BL * 0.5), 16);

        this.label(ctx, 'BL', ox - cm(1.5), oy + cm(BL), 9);
        this.label(ctx, 'WL', ox - cm(1.5), oy + cm(H), 9);

        // 尺寸标注
        this.dimH(ctx, ox, ox + cm(W), oy - cm(2), `B/2+5 = ${W}`);
        this.dimV(ctx, oy, oy + cm(H), ox - cm(3.5), `背长 ${H}`);
        this.dimV(ctx, oy, oy + cm(BL), ox + cm(W) + cm(1.5), `B/6+7=${d.bustLineDepth}`);
    }

    // ===== helpers =====
    dashedLine(ctx, x1, y1, x2, y2, color, dash) {
        ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 0.5; ctx.setLineDash(dash);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.setLineDash([]); ctx.restore();
    }
    drawCross(ctx, x, y, s) {
        ctx.beginPath();
        ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
        ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
        ctx.stroke();
    }
    pointLabel(ctx, x, y, text, pos) {
        ctx.save(); ctx.fillStyle = '#c0392b';
        ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
        ctx.font = '9px sans-serif'; ctx.fillStyle = '#333';
        const o = 6;
        if (pos === 'left') { ctx.textAlign = 'right'; ctx.fillText(text, x - o, y + 3); }
        else if (pos === 'right') { ctx.textAlign = 'left'; ctx.fillText(text, x + o, y + 3); }
        else { ctx.textAlign = 'center'; ctx.fillText(text, x, y - o); }
        ctx.restore();
    }
    label(ctx, text, x, y, size) {
        ctx.save(); ctx.font = `${size}px sans-serif`; ctx.fillStyle = '#555';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y); ctx.restore();
    }
    dimH(ctx, x1, x2, y, text) {
        ctx.save(); ctx.strokeStyle = '#888'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x1, y-3); ctx.lineTo(x1, y+3); ctx.moveTo(x2, y-3); ctx.lineTo(x2, y+3); ctx.stroke();
        ctx.font = '9px sans-serif'; ctx.fillStyle = '#666'; ctx.textAlign = 'center';
        ctx.fillText(text, (x1+x2)/2, y-6); ctx.restore();
    }
    dimV(ctx, y1, y2, x, text) {
        ctx.save(); ctx.strokeStyle = '#888'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x-3, y1); ctx.lineTo(x+3, y1); ctx.moveTo(x-3, y2); ctx.lineTo(x+3, y2); ctx.stroke();
        ctx.font = '9px sans-serif'; ctx.fillStyle = '#666'; ctx.textAlign = 'center';
        ctx.save(); ctx.translate(x-7, (y1+y2)/2); ctx.rotate(-Math.PI/2);
        ctx.fillText(text, 0, 0); ctx.restore(); ctx.restore();
    }

    exportImage(exportScale = 3) {
        if (!this.data) return null;
        const d = this.data;
        const totalW = d.frameWidth + 12;
        const totalH = d.frameHeight + 12;
        const ePx = this.pxPerCm * exportScale;
        const c = document.createElement('canvas');
        c.width = totalW * ePx; c.height = totalH * ePx;
        const ectx = c.getContext('2d');
        ectx.fillStyle = '#fff'; ectx.fillRect(0, 0, c.width, c.height);
        const origCtx = this.ctx; const origPx = this.pxPerCm;
        this.ctx = ectx; this.pxPerCm = ePx;
        this.drawPattern(ectx, d, ePx * 6, ePx * 6);
        this.ctx = origCtx; this.pxPerCm = origPx;
        return c;
    }

    getScale() { return this.scale; }
    setScale(s) { this.scale = Math.max(0.2, Math.min(5, s)); this.draw(); }
    zoomIn() { this.setScale(this.scale * 1.2); }
    zoomOut() { this.setScale(this.scale / 1.2); }
}
