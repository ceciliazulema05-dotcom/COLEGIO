const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

async function generateConcentradoExcel(data, config) {
  const { grupo, semestre, ciclo, alumnos, materias, parciales } = data;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(`${grupo} CALIF FINAL POR MATERIA`);

  // ── Paleta exacta del archivo de referencia ──
  const SALMON = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFBE4D5' } };
  const YELLOW = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
  const WHITE  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
  const GREEN  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };
  const BLUE   = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE6F1' } };
  const GOLD   = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFC000' } };

  const thin   = { style: 'thin',   color: { argb: 'FF000000' } };
  const med    = { style: 'medium', color: { argb: 'FF000000' } };
  const bAll   = { top: thin, left: thin, bottom: thin, right: thin };
  const bMed   = { top: med,  left: med,  bottom: med,  right: med  };
  const cWrap  = { horizontal: 'center', vertical: 'middle', wrapText: true };
  const cNoW   = { horizontal: 'center', vertical: 'middle', wrapText: false };
  const lMid   = { horizontal: 'left',   vertical: 'middle' };

  // ── Layout de columnas ──
  // A(1)=vacia | B(2)=# | C(3)=nombre | D+ = 7 cols por materia | última = PROM SEMSTRL
  const C_NUM   = 2;
  const C_NOM   = 3;
  const C_START = 4;
  const COLS_M  = 7; // 1°,2°,3°,4°,PROM,ord,PROM FINAL
  const C_LAST  = C_START + materias.length * COLS_M; // PROM SEMSTRL

// Anchos
  ws.getColumn(1).width = 2;
  ws.getColumn(C_NUM).width = 4;
  ws.getColumn(C_NOM).width = 32;
  // Columnas de datos: parciales (4), PROM (6), ord (5), PROM FINAL (8)
let wCol = C_START;
  for (let si = 0; si < materias.length; si++) {
    ws.getColumn(wCol).width = 5;
    ws.getColumn(wCol+1).width = 5;
    ws.getColumn(wCol+2).width = 5;
    ws.getColumn(wCol+3).width = 5;
    ws.getColumn(wCol+4).width = 6.5;
    ws.getColumn(wCol+5).width = 5;
    ws.getColumn(wCol+6).width = 7.5;
    wCol += COLS_M;
  }
  ws.getColumn(C_LAST).width = 8;   // PROM SEMSTRL

  // Alturas
  ws.getRow(1).height = 8;
  ws.getRow(2).height = 44;
  ws.getRow(3).height = 20;
  ws.getRow(4).height = 20;
  ws.getRow(5).height = 52;
  ws.getRow(6).height = 36;

  // ── LOGO ──
  const logoPath = path.join(__dirname, '../../frontend/src/assets/JOSEFABLACK.png');
  if (fs.existsSync(logoPath)) {
    const imgId = wb.addImage({ filename: logoPath, extension: 'png' });
ws.addImage(imgId, { tl: { col: 2.9, row: 1.6 }, ext: { width: 130, height: 130 }, editAs: 'oneCell' });

}

  // ── ENCABEZADO (filas 2-4, desde col B hasta la última) ──
const setHeader = (row, text, fontSize, bold) => {
    ws.mergeCells(row, C_NUM, row, C_LAST);
    const c = ws.getCell(row, C_NUM);
    c.value = text;
    c.font = { bold, size: fontSize, name: 'Oswald' };
    c.alignment = cWrap;
    c.border = bAll;
  };
setHeader(2, (config?.nombre || 'COLEGIO JOSEFA ORTIZ DE DOMÍNGUEZ PREPARATORIA').toUpperCase(), 16, true);
  setHeader(3, `CICLO ${config?.ciclo || ciclo}`, 13, true);
  setHeader(4, `CONCENTRADO  Semestre ${semestre}  ${ciclo}`, 13, true);

  // ── FILA 5: Nombres de materias ──
  // Celdas B5-C5 vacías (sobre el encabezado de grupo)
  ws.mergeCells(5, C_NUM, 5, C_NOM);
  const e5 = ws.getCell(5, C_NUM);
  e5.fill = WHITE; e5.border = bAll;

  let col = C_START;
  for (const m of materias) {
    ws.mergeCells(5, col, 5, col + COLS_M - 1);
    const c = ws.getCell(5, col);
    c.value = m.nombre.toUpperCase();
c.font = { bold: true, size: 11, name: 'Oswald' };
    c.alignment = cWrap;
    c.fill = YELLOW;
    c.border = bMed;
    col += COLS_M;
  }
  // PROM SEMSTRL
  const ps5 = ws.getCell(5, C_LAST);
  ps5.value = 'PROM\nSEMSTRL';
  ps5.font = { bold: true, size: 9 };
  ps5.alignment = cWrap;
  ps5.fill = GOLD;
  ps5.border = bMed;

  // ── FILA 6: GRUPO + sub-headers ──
  // B6=#
  const h6num = ws.getCell(6, C_NUM);
  h6num.value = '#'; h6num.font = { bold: true, size: 9 };
  h6num.alignment = cNoW; h6num.fill = SALMON; h6num.border = bAll;

  // C6=GRUPO XXX
  const h6nom = ws.getCell(6, C_NOM);
h6nom.value = `GRUPO ${grupo}`;
  h6nom.font = { bold: true, size: 10, name: 'Oswald' };
  h6nom.alignment = cNoW; h6nom.fill = SALMON; h6nom.border = bAll;

  const pLabels = [1, 2, 3, 4].map(n => {
    const p = (parciales || []).find(p => p.numero === n);
    return p?.mes ? p.mes.substring(0, 3).toUpperCase() : `${n}°`;
  });

  col = C_START;
  for (let si = 0; si < materias.length; si++) {
    for (let pi = 0; pi < 4; pi++) {
      const c = ws.getCell(6, col + pi);
      c.value = pLabels[pi]; c.font = { bold: true, size: 10 };
      c.alignment = cNoW; c.fill = SALMON; c.border = bAll;
    }
    const cp = ws.getCell(6, col + 4);
    cp.value = 'PROM'; cp.font = { bold: true, size: 10 };
    cp.alignment = cNoW; cp.fill = SALMON; cp.border = bAll;

    const co = ws.getCell(6, col + 5);
    co.value = 'ord'; co.font = { bold: true, size: 10 };
    co.alignment = cNoW; co.fill = WHITE; co.border = bAll;

    const cf = ws.getCell(6, col + 6);
    cf.value = 'PROM\nFINAL'; cf.font = { bold: true, size: 10 };
    cf.alignment = cWrap; cf.fill = BLUE; cf.border = bAll;

    col += COLS_M;
  }
  ws.getCell(6, C_LAST).fill = GOLD;
  ws.getCell(6, C_LAST).border = bAll;

  // ── FILAS DE ALUMNOS ──
  alumnos.forEach((alumno, idx) => {
    const rn = 7 + idx;
    ws.getRow(rn).height = 16;
    const altFill = idx % 2 !== 0 ? SALMON : WHITE;

    const nb = ws.getCell(rn, C_NUM);
    nb.value = alumno.numero; nb.font = { size: 12 };
    nb.alignment = cNoW; nb.border = bAll; nb.fill = SALMON;

    const nm = ws.getCell(rn, C_NOM);
    nm.value = alumno.nombre.toUpperCase();
nm.font = { size: 12, name: 'Oswald' }; nm.alignment = lMid; nm.border = bAll; nm.fill = altFill;

    let c = C_START;
    let promSemTotal = 0;
    let matCount = 0;

    for (const m of materias) {
      const grades = (alumno.calificaciones_por_materia || {})[m.id] || {};
      const ord = (alumno.ordinarios || {})[m.id] ?? null;
      const g1 = grades[1] ?? null, g2 = grades[2] ?? null;
      const g3 = grades[3] ?? null, g4 = grades[4] ?? null;

      const avail = [g1, g2, g3, g4].filter(v => v !== null);
      const prom = avail.length > 0 ? parseFloat((avail.reduce((a, b) => a + b, 0) / 4).toFixed(2)) : null;
      const pf   = prom !== null ? parseFloat((ord !== null ? (prom + ord) / 2 : prom / 2).toFixed(2)) : null;

      [g1, g2, g3, g4].forEach((g, i) => {
        const gc = ws.getCell(rn, c + i);
        gc.value = g; gc.alignment = cNoW; gc.border = bAll; gc.fill = altFill;
        gc.font = g !== null && g < 7 ? { size: 12, color: { argb: 'FFCC0000' } } : { size: 12 };
      });

      const pc = ws.getCell(rn, c + 4);
      pc.value = prom; pc.numFmt = '0.00';
      pc.font = { size: 12, bold: true }; pc.alignment = cNoW; pc.border = bAll; pc.fill = GREEN;

      const oc = ws.getCell(rn, c + 5);
      oc.value = ord; oc.numFmt = '0.00';
      oc.font = { size: 12 }; oc.alignment = cNoW; oc.border = bAll; oc.fill = altFill;

      const fc = ws.getCell(rn, c + 6);
      fc.value = pf; fc.numFmt = '0.00';
      fc.font = pf !== null && pf < 3.5 ? { size: 12, bold: true, color: { argb: 'FFCC0000' } } : { size: 12, bold: true };
      fc.alignment = cNoW; fc.border = bAll; fc.fill = BLUE;

      if (pf !== null) { promSemTotal += pf; matCount++; }
      c += COLS_M;
    }

    const psVal = matCount > 0 ? parseFloat((promSemTotal / materias.length).toFixed(2)) : null;
    const psc = ws.getCell(rn, C_LAST);
    psc.value = psVal; psc.numFmt = '0.00';
    psc.font = { bold: true, size: 12 }; psc.alignment = cNoW; psc.border = bMed;
    psc.fill = psVal !== null
      ? { type: 'pattern', pattern: 'solid', fgColor: { argb: psVal >= 4 ? 'FFC6EFCE' : 'FFFFCCCC' } }
      : WHITE;
  });

  ws.views = [{ state: 'frozen', xSplit: 3, ySplit: 6, activeCell: 'D7' }];

  return wb.xlsx.writeBuffer();
}

module.exports = { generateConcentradoExcel };
