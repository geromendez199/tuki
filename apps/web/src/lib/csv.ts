// CSV para Excel en español: separador ";", decimal ",", UTF-8 con BOM para que las tildes se vean bien.

type Celda = string | number | null;

/** Evita que una celda se interprete como fórmula (=, +, -, @) al abrirla en una planilla. */
function celda(v: Celda): string {
  let s = v === null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function aCsv(filas: Celda[][]): string {
  return `﻿${filas.map((f) => f.map(celda).join(';')).join('\r\n')}\r\n`;
}

/** Centavos → "1234,50". Sin separador de miles para que Excel lo tome como número. */
export function importeCsv(centavos: number): string {
  return (centavos / 100).toFixed(2).replace('.', ',');
}

export function descargarCsv(nombre: string, contenido: string): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
