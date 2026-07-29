/**
 * 东华原型 - 女子上衣原型公式计算模块
 * 基于《女子原型制图》标准步骤
 * 
 * 核心公式总结：
 * - 基础框：宽 = B/2 + 5cm，高 = 背长
 * - 胸围线(袖笼深) = B/6 + 7cm
 * - 背幅宽 = B/6 + 4.5cm
 * - 胸幅宽 = B/6 + 3cm
 * - 后领宽 ◎ = B/20 + 2.9cm
 * - 后领深 ○ = ◎ / 3
 * - 前领宽 = ◎ - 0.2cm
 * - 前领深 = ◎ + 1cm
 * - 后肩端：背幅线上从上平线下量○，再外量2cm
 * - 后肩线长 ◆ = SNP到肩端的连线
 * - 前肩线长 = ◆ - 1.8cm
 * - 袖笼角平分线 ▲ = (侧缝线 - 背幅线) / 2
 * - 前袖笼角平分线量 ▲，后袖笼角平分线量 ▲ + 0.3cm
 * - 侧缝在腰围线向后移2cm
 * - 前下落量 = 前领宽 / 2
 */

const DonghuaFormulas = {
    /**
     * 计算所有原型数据
     * @param {object} params - 输入参数
     */
    calculate(params) {
        const { h, bStar, ease, backLength } = params;

        // B = 净胸围 + 松量（这里的B是成品胸围）
        const B = bStar + ease;

        // 基础框尺寸
        const frameWidth = B / 2 + 5;    // 半身宽（含5cm余量）
        const frameHeight = backLength;    // 背长

        // 胸围线位置（= 袖笼深度）
        const bustLineDepth = B / 6 + 7;

        // 背幅宽、胸幅宽
        const backWidth = B / 6 + 4.5;
        const frontWidth = B / 6 + 3;

        // 侧缝线位置（在胸围线上的中点）
        const sideSeamX = frameWidth / 2;

        // 后领口
        const backNeckWidth = B / 20 + 2.9;  // ◎
        const backNeckDepth = backNeckWidth / 3; // ○

        // 前领口
        const frontNeckWidth = backNeckWidth - 0.2;
        const frontNeckDepth = backNeckWidth + 1;

        // 后肩端点位置：在背幅线上从上平线向下量○，再向外画2cm
        const backShoulderEndDownFromTop = backNeckDepth; // ○
        const backShoulderEndOutFromBackWidth = 2; // 向外2cm

        // 后肩线长 ◆ = SNP到肩端的距离
        // SNP = (backNeckWidth, 0)
        // 肩端 = (backWidth + 2, ○)
        const shoulderDx = (backWidth + backShoulderEndOutFromBackWidth) - backNeckWidth;
        const shoulderDy = backShoulderEndDownFromTop;
        const backShoulderLength = Math.sqrt(shoulderDx * shoulderDx + shoulderDy * shoulderDy);

        // 前肩线长 = ◆ - 1.8cm
        const frontShoulderLength = backShoulderLength - 1.8;

        // 袖笼角平分线量
        // ▲ = (侧缝X - 背幅宽) / 2
        const armholeTriangle = (sideSeamX - backWidth) / 2;

        // 前下落量 = 前领宽 / 2
        const frontDrop = frontNeckWidth / 2;

        // 侧缝在腰围线向后移2cm
        const sideSeamShiftBack = 2;

        // 前肩端位置：从胸幅线与上平线交点向下2○，
        // 前肩线从领宽线下0.5cm处到肩端
        const frontShoulderDropFromChestLine = backNeckDepth * 2; // 2○

        // 胸高点位置：前胸宽的1/2向后0.7cm
        const BP_x = frontWidth / 2 + 0.7; // 从前中心量（向后=向左）
        const BP_y = bustLineDepth; // 大约在胸围线位置

        return {
            // 输入回传
            h, bStar, ease, B, backLength,

            // 基础框
            frameWidth: this.round(frameWidth),
            frameHeight: this.round(frameHeight),

            // 纵向
            bustLineDepth: this.round(bustLineDepth),

            // 横向
            backWidth: this.round(backWidth),
            frontWidth: this.round(frontWidth),
            sideSeamX: this.round(sideSeamX),

            // 后领口
            backNeckWidth: this.round(backNeckWidth),  // ◎
            backNeckDepth: this.round(backNeckDepth),  // ○

            // 前领口
            frontNeckWidth: this.round(frontNeckWidth),
            frontNeckDepth: this.round(frontNeckDepth),

            // 后肩
            backShoulderLength: this.round(backShoulderLength), // ◆
            backShoulderEndX: this.round(backWidth + backShoulderEndOutFromBackWidth), // 肩端X
            backShoulderEndY: this.round(backNeckDepth), // 肩端Y (从上平线向下)

            // 前肩
            frontShoulderLength: this.round(frontShoulderLength),
            frontShoulderDropFromChestLine: this.round(frontShoulderDropFromChestLine),
            frontDrop: this.round(frontDrop),

            // 袖笼
            armholeTriangle: this.round(armholeTriangle), // ▲

            // 侧缝
            sideSeamShiftBack,

            // 胸高
            BP_x: this.round(BP_x),
            BP_y: this.round(BP_y),
        };
    },

    round(value) {
        return Math.round(value * 10) / 10;
    },

    getDisplayList(result) {
        return [
            { label: '成品胸围 B', value: `${result.B} cm`, formula: `B* + ${result.ease}` },
            { label: '基础框宽 (B/2+5)', value: `${result.frameWidth} cm`, formula: 'B/2 + 5' },
            { label: '基础框高 (背长)', value: `${result.frameHeight} cm`, formula: '背长' },
            { label: '胸围线深 (袖笼深)', value: `${result.bustLineDepth} cm`, formula: 'B/6 + 7' },
            { label: '背幅宽 BW', value: `${result.backWidth} cm`, formula: 'B/6 + 4.5' },
            { label: '胸幅宽 FW', value: `${result.frontWidth} cm`, formula: 'B/6 + 3' },
            { label: '侧缝位置', value: `${result.sideSeamX} cm`, formula: '框宽/2' },
            { label: '后领宽 ◎', value: `${result.backNeckWidth} cm`, formula: 'B/20 + 2.9' },
            { label: '后领深 ○', value: `${result.backNeckDepth} cm`, formula: '◎ / 3' },
            { label: '前领宽', value: `${result.frontNeckWidth} cm`, formula: '◎ - 0.2' },
            { label: '前领深', value: `${result.frontNeckDepth} cm`, formula: '◎ + 1' },
            { label: '后肩线长 ◆', value: `${result.backShoulderLength} cm`, formula: 'SNP→肩端' },
            { label: '前肩线长', value: `${result.frontShoulderLength} cm`, formula: '◆ - 1.8' },
            { label: '袖笼▲', value: `${result.armholeTriangle} cm`, formula: '(侧缝-背幅)/2' },
            { label: '前下落量', value: `${result.frontDrop} cm`, formula: '前领宽/2' },
        ];
    }
};
