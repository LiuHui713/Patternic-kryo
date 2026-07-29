/**
 * 放码工具 - 主应用逻辑
 */

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('patternCanvas');
    const drawer = new PatternDrawer(canvas);

    const heightInput = document.getElementById('height');
    const bustInput = document.getElementById('bustGirth');
    const easeInput = document.getElementById('ease');
    const backLengthInput = document.getElementById('backLength');
    const calculateBtn = document.getElementById('calculateBtn');
    const resultTable = document.getElementById('resultTable');
    const zoomLevel = document.getElementById('zoomLevel');

    function getVal(input, fallback) {
        const v = parseFloat(input.value);
        return isNaN(v) ? fallback : v;
    }

    function calculate() {
        const params = {
            h: getVal(heightInput, 160),
            bStar: getVal(bustInput, 84),
            ease: getVal(easeInput, 12),
            backLength: getVal(backLengthInput, 38),
        };

        const result = DonghuaFormulas.calculate(params);
        displayResults(result);
        drawer.setData(result);
        updateZoomDisplay();
    }

    function displayResults(result) {
        const items = DonghuaFormulas.getDisplayList(result);
        let html = '';
        for (const item of items) {
            html += `
                <div class="result-row">
                    <span class="result-label" title="${item.formula}">${item.label}</span>
                    <span class="result-value">${item.value}</span>
                </div>
            `;
        }
        resultTable.innerHTML = html;
    }

    function updateZoomDisplay() {
        zoomLevel.textContent = Math.round(drawer.getScale() * 100) + '%';
    }

    calculateBtn.addEventListener('click', (e) => {
        e.preventDefault();
        calculate();
    });

    // 标准码快捷按钮
    document.querySelectorAll('.btn-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            heightInput.value = btn.dataset.h;
            bustInput.value = btn.dataset.b;
            easeInput.value = 12;
            // 背长随身高调整
            const h = parseInt(btn.dataset.h);
            backLengthInput.value = h === 155 ? 37 : h === 160 ? 38 : 39;
            calculate();
        });
    });

    // 缩放
    document.getElementById('zoomIn').addEventListener('click', () => { drawer.zoomIn(); updateZoomDisplay(); });
    document.getElementById('zoomOut').addEventListener('click', () => { drawer.zoomOut(); updateZoomDisplay(); });
    document.getElementById('zoomReset').addEventListener('click', () => { drawer.fitView(); updateZoomDisplay(); });
    canvas.addEventListener('wheel', () => setTimeout(updateZoomDisplay, 10));

    // 导出
    document.querySelectorAll('.btn-export').forEach(btn => {
        btn.addEventListener('click', () => {
            const f = btn.dataset.format;
            if (f === 'pdf-a4') ExportHelper.exportPDF(drawer, 'a4');
            else if (f === 'pdf-a3') ExportHelper.exportPDF(drawer, 'a3');
            else if (f === 'pdf-a0') ExportHelper.exportPDF(drawer, 'a0');
            else if (f === 'plt') ExportHelper.exportPLT(drawer);
            else if (f === 'png') ExportHelper.exportPNG(drawer);
            else if (f === 'jpg') ExportHelper.exportJPG(drawer);
        });
    });

    // resize
    let timer;
    window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => { if (drawer.data) { drawer.fitView(); updateZoomDisplay(); } }, 200);
    });

    setTimeout(calculate, 100);
});
