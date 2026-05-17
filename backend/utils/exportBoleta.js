const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
 
async function generateBoletaExcel(alumnos, config, parciales) {
  const wb = new ExcelJS.Workbook();
  for (const alumno of alumnos) {
    const sheetName = alumno.nombre.split(' ')[0].substring(0, 31);
    const ws = wb.addWorksheet(sheetName);
    await buildBoletaSheet(ws, alumno, config, parciales, wb);
  }
  return wb.xlsx.writeBuffer();
}
 
async function buildBoletaSheet(ws, alumno, config, parciales, wb) {
  const thin   = { style: 'thin',   color: { argb: 'FF000000' } };
  const med    = { style: 'medium', color: { argb: 'FF000000' } };
  const bAll   = { top: thin, left: thin, bottom: thin, right: thin };
  const bMed   = { top: med,  left: med,  bottom: med,  right: med  };
  const ctr    = { horizontal: 'center', vertical: 'middle', wrapText: true };
  const lft    = { horizontal: 'left',   vertical: 'middle', wrapText: false };
  const lftW   = { horizontal: 'left',   vertical: 'middle', wrapText: true };
 
  const DARK_FILL  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } };
  const HEAD_FILL  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } };
  const PROM_FILL  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCE5FF' } };
  const GOLD_FILL  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFC000' } };
 
  // ── Anchos (A=asignatura, B-E=meses, F=prom, G=ord, H=prom final) ──
  ws.getColumn(1).width = 35;
  ws.getColumn(2).width = 8;
  ws.getColumn(3).width = 8;
  ws.getColumn(4).width = 8;
  ws.getColumn(5).width = 8;
  ws.getColumn(6).width = 14;
  ws.getColumn(7).width = 12;
  ws.getColumn(8).width = 18;
 
  let r = 1;
 
  // ── LOGO ──
  const logoPath = path.join(__dirname, '../../frontend/src/assets/JOSEFABLACK.png');
  if (fs.existsSync(logoPath) && wb) {
    const imgId = wb.addImage({ filename: logoPath, extension: 'png' });
    ws.addImage(imgId, { tl: { col: 0.95, row: 1.0 }, ext: { width: 100, height: 100 }, editAs: 'oneCell' });
  }
 
  // ── ENCABEZADO INSTITUCIONAL ──
  const addHeader = (text, sz, bold) => {
    ws.mergeCells(r, 1, r, 8);
    const c = ws.getCell(r, 1);
    c.value = text; c.font = { size: sz, bold }; c.alignment = ctr;
    ws.getRow(r).height = sz === 18 ? 22 : 18;
    r++;
  };
 
  addHeader('Gobierno del Estado Libre y Soberano de Sinaloa', 14, false);
  addHeader('Secretaría de Educación Pública y Cultura', 12, false);
  addHeader('Subsecretaría de Educación Media Superior', 12, false);
 
  // Fila vacía pequeña
  ws.getRow(r).height = 5; r++;
 
  addHeader((config?.nombre || 'COLEGIO JOSEFA ORTIZ DE DOMÍNGUEZ PREPARATORIA').toUpperCase(), 14, true);
  addHeader(`CICLO ${config?.ciclo || '2025-2026'}`, 13, true);
  addHeader(config?.direccion || 'Javier Mina No. 264 Los Mochis, Ahome, Sinaloa.', 11, false);
  addHeader(`Clave: ${config?.clave || '25PBH0127G'}  Teléfono: ${config?.telefono || '6688-181765'}`, 11, false);
 
  // BOLETA DE CALIFICACIONES — barra oscura
  ws.mergeCells(r, 1, r, 8);
  const bc = ws.getCell(r, 1);
  bc.value = 'BOLETA DE CALIFICACIONES';
  bc.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  bc.alignment = ctr; bc.fill = HEAD_FILL;
  ws.getRow(r).height = 22; r++;
 
  // Línea vacía
  ws.getRow(r).height = 10; r++;
 
// Fila 1: "Nombre del Alumno:" a la izq | nombre del alumno a la derecha
  ws.mergeCells(r, 1, r, 4);
  ws.getCell(r, 1).value = 'Nombre del Alumno:';
  ws.getCell(r, 1).font = { size: 13 }; ws.getCell(r, 1).alignment = lft;
ws.mergeCells(r, 5, r, 8);
  ws.getCell(r, 5).value = toTitleCase(alumno.nombre);
  ws.getCell(r, 5).font = { size: 13 }; ws.getCell(r, 5).alignment = { horizontal: 'right', vertical: 'middle' };
  ws.getRow(r).height = 20; r++;

  // Fila 2: semestre a la izq | grupo a la derecha (debajo del nombre)
  ws.mergeCells(r, 1, r, 4);
  ws.getCell(r, 1).value = `Semestre:  ${alumno.semestre || 'II'}   ${alumno.ciclo || '2026-A'}`;
  ws.getCell(r, 1).font = { size: 13 }; ws.getCell(r, 1).alignment = lft;
  ws.mergeCells(r, 5, r, 8);
  ws.getCell(r, 5).value = `Grupo: ${alumno.grupo || '201'}`;
  ws.getCell(r, 5).font = { size: 13 }; ws.getCell(r, 5).alignment = { horizontal: 'right', vertical: 'middle' };
  ws.getRow(r).height = 20; r++;
 
  // ── CABECERA DE TABLA ──
  ws.getRow(r).height = 38;
 
  // Etiquetas de meses (siempre 4 columnas)
  const mesLabels = [1, 2, 3, 4].map(n => {
    const p = (parciales || []).find(p => p.numero === n);
    return p?.mes ? p.mes.substring(0, 3).toUpperCase() : (n === 1 ? 'FEB' : n === 2 ? 'MZO' : n === 3 ? 'ABR' : 'MAY');
  });
 
  const colHeaders = ['ASIGNATURAS', ...mesLabels, 'PROMEDIO\nPARCIAL', 'ORDINARIO', 'PROMEDIO FINAL\nSEMESTRAL'];
  colHeaders.forEach((h, i) => {
    const c = ws.getCell(r, i + 1);
    c.value = h; c.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    c.alignment = ctr; c.fill = HEAD_FILL; c.border = bAll;
  });
  r++;
 
  // ── FILAS DE MATERIAS ──
  const materias = alumno.materias || [];
  let promSemTotal = 0, matCount = 0;
 
  materias.forEach((materia) => {
    ws.getRow(r).height = 20;
 
    const nombreMateria = materia.es_taller
      ? `TALLER-${alumno.taller || materia.nombre}`
      : materia.nombre;
 
    const ac = ws.getCell(r, 1);
    ac.value = nombreMateria; ac.font = { size: 11 };
    ac.alignment = lftW; ac.border = bAll;
 
    const grades = materia.calificaciones || {};
    const g1 = grades[1] ?? null, g2 = grades[2] ?? null;
    const g3 = grades[3] ?? null, g4 = grades[4] ?? null;
    const ord = materia.ordinario ?? null;
    const avail = [g1, g2, g3, g4].filter(v => v !== null);
    const prom = avail.length > 0 ? parseFloat((avail.reduce((a,b)=>a+b,0)/4).toFixed(2)) : null;
    const pf   = prom !== null ? parseFloat((ord !== null ? (prom+ord)/2 : prom/2).toFixed(2)) : null;
 
    [g1, g2, g3, g4].forEach((g, i) => {
      const gc = ws.getCell(r, 2 + i);
      gc.value = g ?? null; gc.font = { size: 12 };
      gc.alignment = ctr; gc.border = bAll;
    });
 
    const pc = ws.getCell(r, 6);
    pc.value = prom; pc.numFmt = '0.00';
    pc.font = { size: 11, bold: prom !== null };
    pc.alignment = ctr; pc.border = bAll;
    if (prom !== null) pc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };
 
    const oc = ws.getCell(r, 7);
    oc.value = ord; oc.numFmt = '0.00';
    oc.font = { size: 11 }; oc.alignment = ctr; oc.border = bAll;
 
    const fc = ws.getCell(r, 8);
    fc.value = pf; fc.numFmt = '0.00';
    fc.font = { size: 11, bold: pf !== null };
    fc.alignment = ctr; fc.border = bAll;
    if (pf !== null) fc.fill = PROM_FILL;
 
    if (pf !== null) { promSemTotal += pf; matCount++; }
    r++;
  });
 
  // ── PROMEDIO SEMESTRAL ──
  ws.getRow(r).height = 22;
  ws.mergeCells(r, 5, r, 7);
  ws.getCell(r, 5).value = 'Promedio Semestre II';
  ws.getCell(r, 5).font = { size: 12 }; ws.getCell(r, 5).alignment = ctr;
 
  const psVal = matCount > 0 ? parseFloat((promSemTotal / materias.length).toFixed(2)) : 0;
  const psCell = ws.getCell(r, 8);
  psCell.value = psVal; psCell.numFmt = '0.00';
  psCell.font = { bold: true, size: 12 }; psCell.alignment = ctr;
  psCell.border = bMed; psCell.fill = GOLD_FILL;
  r++;
 
  // ── FIRMAS ──
  r += 4;
  ws.getRow(r).height = 18;
  ws.mergeCells(r, 1, r, 2);
  ws.getCell(r, 1).value = config?.director || 'Lic. Francisco Palma Alvarado';
  ws.getCell(r, 1).alignment = ctr; ws.getCell(r, 1).font = { size: 11 };
  ws.mergeCells(r, 6, r, 8);
  ws.getCell(r, 6).value = config?.subdirector || 'Prof. José Daniel Moreno Guerrero';
  ws.getCell(r, 6).alignment = ctr; ws.getCell(r, 6).font = { size: 11 };
  r++;
 
  ws.mergeCells(r, 1, r, 2);
  ws.getCell(r, 1).value = 'DIRECTOR';
  ws.getCell(r, 1).alignment = ctr; ws.getCell(r, 1).font = { bold: true, size: 11 };
  ws.mergeCells(r, 6, r, 8);
  ws.getCell(r, 6).value = 'SUBDIRECTOR';
  ws.getCell(r, 6).alignment = ctr; ws.getCell(r, 6).font = { bold: true, size: 11 };
}
 
function toTitleCase(str) {
  return str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}
 
module.exports = { generateBoletaExcel, buildBoletaSheet };