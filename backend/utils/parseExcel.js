const XLSX = require('xlsx');

// Mapeo de nombres de materias del Excel a nombres normalizados en BD
const SUBJECT_MAP = {
  'LENGUA Y COMUNICACIÓN II': 'LENGUA Y COMUNICACIÓN II',
  'INGLÉS II': 'INGLÉS II',
  'PENSAMIENTO MATEMÁTICO II': 'PENSAMIENTO MATEMÁTICO II',
  'CULTURA DIGITAL II': 'CULTURA DIGITAL II',
  'CIENCIAS NATURALES,EXPERIMENTALES Y TECNOLOGÍA II': 'CIENCIAS NATURALES,EXPERIMENTALES Y TECNOLOGÍA II',
  'CIENCIAS NATURALES, EXPERIMENTALES Y TECNOLOGÍA II': 'CIENCIAS NATURALES,EXPERIMENTALES Y TECNOLOGÍA II',
  'TALLER DE CIENCIAS I': 'TALLER DE CIENCIAS I',
  'PENSAMIENTO FILOSÓFICO Y HUMANIDADES II': 'PENSAMIENTO FILOSÓFICO Y HUMANIDADES II',
  'CIENCIAS SOCIALES II': 'CIENCIAS SOCIALES II',
  'LABORATORIO DE LENGUAS': 'LABORATORIO DE LENGUAS',
  'PLAYLAB': 'PLAY LAB',
  'PLAY LAB': 'PLAY LAB',
  'DEPORTE': 'DEPORTE',
  'TALLER': 'TALLER',
};

function normalizeSubjectName(name) {
  if (!name) return null;
  const upper = name.toString().trim().toUpperCase();
  return SUBJECT_MAP[upper] || upper;
}

/**
 * Parsea el Excel de CALIFICACIONES MENSUALES (formato del maestro)
 * Retorna:
 * {
 *   grupo: "201",
 *   semestre: "II",
 *   ciclo: "2026-A",
 *   parcial: 2,
 *   mes: "MARZO",
 *   materias: ["LENGUA...", "INGLÉS II", ...],
 *   alumnos: [
 *     { numero: 1, nombre: "ESTRADA DELGADO DANNA SOFÍA", taller: "DIBUJO", calificaciones: [10, 9, 9, 10, ...] }
 *   ]
 * }
 */
function parseCalifMensual(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const ws = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

  let grupo = null;
  let semestre = null;
  let ciclo = null;
  let mes = null;
  let parcialNum = null;
  let materias = [];
  let alumnos = [];
  let headerRowIndex = -1;

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const rowStr = row.map(c => (c || '').toString().toUpperCase()).join('|');

    // Ciclo (ej: "CICLO 2025-2026")
    if (!ciclo && rowStr.includes('CICLO')) {
      const cicloMatch = rowStr.match(/(\d{4}-\d{4})/);
      if (cicloMatch) ciclo = cicloMatch[1];
    }

    // MES y PARCIAL
    if (!mes && rowStr.includes('MES:')) {
      const mesMatch = rowStr.match(/MES:\s*([A-ZÁÉÍÓÚÑ]+)/i);
      if (mesMatch) mes = mesMatch[1].trim();
    }
if (!parcialNum && rowStr.includes('PARCIAL')) {
      // "1er. PARCIAL", "2do. PARCIAL", "3er. PARCIAL", "4to. PARCIAL"
      const m1 = rowStr.match(/(\d+)\s*(?:ER|DO|TO|VO|°|º)[.\s]*PARCIAL/i);
      if (m1) { parcialNum = parseInt(m1[1]); }
      // "1° PARCIAL", "2° PARCIAL"
      if (!parcialNum) {
        const m2 = rowStr.match(/(\d+)\s*[°º]\s*PARCIAL/i);
        if (m2) parcialNum = parseInt(m2[1]);
      }
      // "PARCIAL 1", "PARCIAL: 2"
      if (!parcialNum) {
        const m3 = rowStr.match(/PARCIAL[:\s]+(\d+)/i);
        if (m3) parcialNum = parseInt(m3[1]);
      }
      // Fallback: primer dígito antes de PARCIAL
      if (!parcialNum) {
        const m4 = rowStr.match(/(\d+)[^\d]*PARCIAL/i);
        if (m4) parcialNum = parseInt(m4[1]);
      }
    }

    // Fila de cabecera con GRUPO y materias
    if (rowStr.includes('GRUPO') && !headerRowIndex !== -1) {
      let grupoCell = null;
      let grupoCol = -1;

      for (let j = 0; j < row.length; j++) {
        const cell = (row[j] || '').toString().trim().toUpperCase();
        if (cell.startsWith('GRUPO')) {
          grupoCell = cell;
          grupoCol = j;
          // Extraer número de grupo
          const gm = cell.match(/GRUPO\s+(\d+)/);
          if (gm) grupo = gm[1];
          else {
            // Buscar en siguiente columna
            if (row[j + 1]) grupo = row[j + 1].toString().trim();
          }
        }
      }

      // Extraer materias (desde columna del GRUPO hacia la derecha)
      const startCol = grupoCol + 1;
      for (let j = startCol; j < row.length; j++) {
        const cell = (row[j] || '').toString().trim();
        if (cell) {
          materias.push(normalizeSubjectName(cell));
        }
      }

      headerRowIndex = i;
      break;
    }
  }

  // Si no encontramos grupo/materias por el método anterior, intentar detección robusta
  if (materias.length === 0 || !grupo) {
    // Buscar la fila que contenga las materias (tiene "GRUPO XXX" seguido de materias)
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (!row) continue;
      
      // Buscar columna con "GRUPO" + número
      for (let j = 0; j < row.length; j++) {
        const cell = (row[j] || '').toString().trim();
        if (/^GRUPO\s*\d+$/i.test(cell) || /^\d{3}$/.test(cell)) {
          if (/^\d{3}$/.test(cell)) grupo = cell;
          else {
            const gm = cell.match(/\d+/);
            if (gm) grupo = gm[0];
          }
          
          // Las materias están a la derecha
          materias = [];
          for (let k = j + 1; k < row.length; k++) {
            const m = (row[k] || '').toString().trim();
            if (m) materias.push(normalizeSubjectName(m));
          }
          headerRowIndex = i;
          break;
        }
      }
      if (headerRowIndex >= 0) break;
    }
  }

  // Leer filas de alumnos (después de la fila de cabecera)
  if (headerRowIndex >= 0) {
    for (let i = headerRowIndex + 1; i < data.length; i++) {
      const row = data[i];
      if (!row) continue;

      // La fila de alumno tiene: [null, numero, nombre, cal1, cal2, ...]
      // Buscar la columna del número (entero 1-50)
      let numCol = -1;
      let nombreCol = -1;
      let gradeStartCol = -1;

      for (let j = 0; j < row.length; j++) {
        const cell = row[j];
        if (cell !== null && cell !== undefined) {
          const num = parseInt(cell);
          if (!isNaN(num) && num >= 1 && num <= 50 && numCol === -1) {
            numCol = j;
            nombreCol = j + 1;
            gradeStartCol = j + 2;
            break;
          }
        }
      }

      if (numCol === -1) continue;

      const numero = parseInt(row[numCol]);
      const nombre = (row[nombreCol] || '').toString().trim().toUpperCase();

      if (!nombre || nombre.length < 3) continue;

      // Calificaciones + taller al final
      const calificaciones = [];
      let taller = null;

      for (let j = gradeStartCol; j < gradeStartCol + materias.length; j++) {
        const val = row[j];
        calificaciones.push(val !== null && val !== undefined ? parseFloat(val) : null);
      }

      // El taller es el último valor no-numérico después de las calificaciones
      const tallerCol = gradeStartCol + materias.length;
      if (row[tallerCol] !== null && row[tallerCol] !== undefined) {
        const t = row[tallerCol].toString().trim();
        if (t && isNaN(parseFloat(t))) {
          taller = t.toUpperCase();
        }
      }

      alumnos.push({ numero, nombre, taller, calificaciones });
    }
  }

  // Detectar semestre del ciclo (e.g., "2026-A" → semestre depende del nombre del sheet)
  if (!semestre) semestre = 'II';
  if (!ciclo) ciclo = '2026-A';
  if (!parcialNum) parcialNum = 1;
  if (!grupo) grupo = '201';

  return {
    grupo,
    semestre,
    ciclo,
    parcial: parcialNum,
    mes: mes || 'SIN MES',
    materias,
    alumnos,
  };
}

module.exports = { parseCalifMensual, normalizeSubjectName };
