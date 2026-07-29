/**
 * 导出模块 - 支持 PDF (A0/A3/A4), PLT, PNG, JPG 格式导出
 */

const ExportHelper = {
    /**
     * 导出 PNG
     */
    exportPNG(drawer) {
        const canvas = drawer.exportImage(3);
        if (!canvas) return;
        
        canvas.toBlob((blob) => {
            this.downloadBlob(blob, '上衣原型_东华原型.png');
        }, 'image/png');
    },

    /**
     * 导出 JPG
     */
    exportJPG(drawer) {
        const canvas = drawer.exportImage(3);
        if (!canvas) return;
        
        canvas.toBlob((blob) => {
            this.downloadBlob(blob, '上衣原型_东华原型.jpg');
        }, 'image/jpeg', 0.95);
    },

    /**
     * 导出 PDF
     * @param {string} paperSize - 'a4', 'a3', 'a0'
     */
    exportPDF(drawer, paperSize) {
        const canvas = drawer.exportImage(4);
        if (!canvas) return;

        const { jsPDF } = window.jspdf;
        
        // 纸张尺寸 (mm)
        const sizes = {
            'a4': [210, 297],
            'a3': [297, 420],
            'a0': [841, 1189]
        };
        
        const [pageW, pageH] = sizes[paperSize] || sizes['a4'];
        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: [pageH, pageW] // landscape 模式下宽高互换
        });

        const imgData = canvas.toDataURL('image/png');
        
        // 计算缩放：保持比例，适应纸张（留 10mm 边距）
        const margin = 10;
        const availW = pageH - margin * 2; // landscape 下宽=pageH
        const availH = pageW - margin * 2;
        
        const imgRatio = canvas.width / canvas.height;
        const pageRatio = availW / availH;
        
        let drawW, drawH;
        if (imgRatio > pageRatio) {
            drawW = availW;
            drawH = availW / imgRatio;
        } else {
            drawH = availH;
            drawW = availH * imgRatio;
        }
        
        const x = margin + (availW - drawW) / 2;
        const y = margin + (availH - drawH) / 2;
        
        pdf.addImage(imgData, 'PNG', x, y, drawW, drawH);
        pdf.save(`上衣原型_东华原型_${paperSize.toUpperCase()}.pdf`);
    },

    /**
     * 导出 PLT (HPGL 格式)
     * PLT 是绘图仪使用的矢量格式
     */
    exportPLT(drawer) {
        if (!drawer.data) return;
        const d = drawer.data;
        
        // HPGL 坐标系: 1单位 = 0.025mm, 即 1cm = 400单位
        const scale = 400; // 1cm = 400 HPGL units
        const cm = (v) => Math.round(v * scale);

        let plt = 'IN;\n'; // Initialize
        plt += 'SP1;\n';   // Select pen 1

        const panelWidth = d.halfB / 2;
        const panelHeight = d.backLength;

        // === 后片 ===
        const backOffsetX = cm(2);
        const backOffsetY = cm(2);

        // 后中心线
        plt += `PU${backOffsetX},${backOffsetY};\n`;
        plt += `PD${backOffsetX},${backOffsetY + cm(panelHeight)};\n`;

        // 腰线
        plt += `PD${backOffsetX + cm(panelWidth)},${backOffsetY + cm(panelHeight)};\n`;

        // 侧缝
        plt += `PD${backOffsetX + cm(panelWidth)},${backOffsetY + cm(d.armholeDepth)};\n`;

        // 袖笼曲线（用多段直线近似）
        const armholePoints = this.generateArmholeCurve(
            backOffsetX + cm(panelWidth), backOffsetY + cm(d.armholeDepth),
            backOffsetX + cm(d.neckWidth + d.shoulderLength * 0.9), backOffsetY + cm(d.backShoulderDrop),
            backOffsetX + cm(panelWidth), backOffsetY + cm(d.armholeDepth * 0.5),
            backOffsetX + cm(d.neckWidth + d.shoulderLength * 0.9 + 2 * scale / scale), backOffsetY + cm(d.backShoulderDrop + 3 * scale / scale)
        );
        for (const p of armholePoints) {
            plt += `PD${Math.round(p.x)},${Math.round(p.y)};\n`;
        }

        // 肩线
        plt += `PD${backOffsetX + cm(d.neckWidth)},${backOffsetY};\n`;

        // 后领口（用直线近似弧线）
        const neckPoints = this.generateNeckCurve(
            backOffsetX + cm(d.neckWidth), backOffsetY,
            backOffsetX, backOffsetY + cm(d.backNeckDepth),
            8
        );
        for (const p of neckPoints) {
            plt += `PD${Math.round(p.x)},${Math.round(p.y)};\n`;
        }

        // === 前片 ===
        const frontOffsetX = backOffsetX + cm(panelWidth) + cm(5);

        // 前中心线
        const fnpY = backOffsetY + cm(d.frontNeckDepth);
        plt += `PU${frontOffsetX + cm(panelWidth)},${fnpY};\n`;
        plt += `PD${frontOffsetX + cm(panelWidth)},${backOffsetY + cm(panelHeight)};\n`;

        // 腰线
        plt += `PD${frontOffsetX},${backOffsetY + cm(panelHeight)};\n`;

        // 侧缝
        plt += `PD${frontOffsetX},${backOffsetY + cm(d.armholeDepth)};\n`;

        // 前袖笼
        const frontArmholeEnd = {
            x: frontOffsetX + cm(panelWidth - d.frontNeckWidth - d.shoulderLength * 0.9),
            y: backOffsetY + cm(d.frontShoulderDrop)
        };
        const frontArmholePoints = this.generateArmholeCurve(
            frontOffsetX, backOffsetY + cm(d.armholeDepth),
            frontArmholeEnd.x, frontArmholeEnd.y,
            frontOffsetX, backOffsetY + cm(d.armholeDepth * 0.45),
            frontArmholeEnd.x - cm(2), frontArmholeEnd.y + cm(3)
        );
        for (const p of frontArmholePoints) {
            plt += `PD${Math.round(p.x)},${Math.round(p.y)};\n`;
        }

        // 肩线
        plt += `PD${frontOffsetX + cm(panelWidth - d.frontNeckWidth)},${backOffsetY};\n`;

        // 前领口
        const frontNeckPoints = this.generateNeckCurve(
            frontOffsetX + cm(panelWidth - d.frontNeckWidth), backOffsetY,
            frontOffsetX + cm(panelWidth), fnpY,
            10
        );
        for (const p of frontNeckPoints) {
            plt += `PD${Math.round(p.x)},${Math.round(p.y)};\n`;
        }

        plt += 'PU0,0;\n';
        plt += 'SP0;\n'; // Pen up
        plt += 'IN;\n';  // End

        const blob = new Blob([plt], { type: 'application/octet-stream' });
        this.downloadBlob(blob, '上衣原型_东华原型.plt');
    },

    /**
     * 生成贝塞尔袖笼曲线点
     */
    generateArmholeCurve(x1, y1, x2, y2, cx1, cy1, cx2, cy2) {
        const points = [];
        const steps = 20;
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const mt = 1 - t;
            const x = mt * mt * mt * x1 + 3 * mt * mt * t * cx1 + 3 * mt * t * t * cx2 + t * t * t * x2;
            const y = mt * mt * mt * y1 + 3 * mt * mt * t * cy1 + 3 * mt * t * t * cy2 + t * t * t * y2;
            points.push({ x, y });
        }
        return points;
    },

    /**
     * 生成领口弧线点（简化为二次贝塞尔）
     */
    generateNeckCurve(x1, y1, x2, y2, segments = 8) {
        const points = [];
        // 用圆弧近似
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        for (let i = 1; i <= segments; i++) {
            const t = i / segments;
            const x = x1 + (x2 - x1) * t;
            const y = y1 + (y2 - y1) * t;
            // 稍微内凹
            const offset = Math.sin(t * Math.PI) * Math.abs(x2 - x1) * 0.2;
            points.push({ x: x - offset, y });
        }
        return points;
    },

    /**
     * 下载 Blob
     */
    downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
};
