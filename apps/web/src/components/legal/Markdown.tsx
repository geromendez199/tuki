import type { ReactNode } from 'react';

// Renderizador mínimo para los documentos legales de docs/*.md: títulos (#, ##), citas (>), listas (-), párrafos, **negrita** y *cursiva*.
// No interpreta HTML: todo el texto se escapa como nodo de React.

function enLinea(texto: string): ReactNode[] {
  const partes: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let ultimo = 0;
  let i = 0;
  for (let m = re.exec(texto); m; m = re.exec(texto)) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index));
    partes.push(m[1] !== undefined ? <strong key={i++}>{m[1]}</strong> : <em key={i++}>{m[2]}</em>);
    ultimo = m.index + m[0].length;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return partes;
}

export function Markdown({ fuente }: { fuente: string }) {
  const bloques: ReactNode[] = [];
  let lista: string[] = [];
  let parrafo: string[] = [];
  let k = 0;

  const cerrarLista = () => {
    if (lista.length === 0) return;
    bloques.push(
      <ul key={k++} className="list-disc space-y-2 pl-6">
        {lista.map((t, i) => <li key={i}>{enLinea(t)}</li>)}
      </ul>,
    );
    lista = [];
  };
  const cerrarParrafo = () => {
    if (parrafo.length === 0) return;
    bloques.push(<p key={k++}>{parrafo.map((t, i) => <span key={i} className="block">{enLinea(t)}</span>)}</p>);
    parrafo = [];
  };

  for (const crudo of fuente.split('\n')) {
    const linea = crudo.trimEnd();
    if (linea.trim() === '') {
      cerrarLista();
      cerrarParrafo();
    } else if (linea.startsWith('## ')) {
      cerrarLista();
      cerrarParrafo();
      bloques.push(<h2 key={k++} className="mt-10 text-xl font-semibold text-texto">{enLinea(linea.slice(3))}</h2>);
    } else if (linea.startsWith('# ')) {
      cerrarLista();
      cerrarParrafo();
      bloques.push(<h1 key={k++} className="text-3xl font-semibold text-texto">{enLinea(linea.slice(2))}</h1>);
    } else if (linea.startsWith('> ')) {
      cerrarLista();
      cerrarParrafo();
      bloques.push(<blockquote key={k++} className="border-l-4 border-linea pl-4 text-texto-2">{enLinea(linea.slice(2))}</blockquote>);
    } else if (linea.startsWith('- ')) {
      cerrarParrafo();
      lista.push(linea.slice(2));
    } else {
      cerrarLista();
      parrafo.push(linea);
    }
  }
  cerrarLista();
  cerrarParrafo();
  return <div className="flex flex-col gap-4 text-base leading-relaxed text-texto">{bloques}</div>;
}
