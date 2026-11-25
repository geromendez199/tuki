// Mis direcciones: guardar, editar, elegir la predeterminada y borrar. Se usan en el carrito para no volver a escribirlas.
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Campo, Chip, GrupoChips, Segmentado } from '@tuki/core/src/ui/Controles';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { SelectorBarrio } from '@tuki/core/src/ui/SelectorBarrio';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useBorrarDireccion, useGuardarDireccion, useMisDirecciones } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { ETIQUETAS_SUGERIDAS, MAX_DIRECCIONES, textoDireccion, validarDireccion, type BorradorDireccion } from '@tuki/core/src/domain/direcciones';

export default function Direcciones() {
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/cuenta'));
  return (
    <PuertaSesion que="tus direcciones" barra={<BarraSuperior titulo="Mis direcciones" onVolver={volver} />}>
      <Lista onVolver={volver} />
    </PuertaSesion>
  );
}

const VACIO: BorradorDireccion = { etiqueta: '', barrio: '', direccion: '', referencia: '' };

function Lista({ onVolver }: { onVolver: () => void }) {
  const q = useMisDirecciones();
  const guardar = useGuardarDireccion();
  const borrar = useBorrarDireccion();
  const [editando, setEditando] = useState<{ id: string | null; borrador: BorradorDireccion; predeterminada: boolean } | null>(null);
  const lista = q.data ?? [];
  const barra = <BarraSuperior titulo="Mis direcciones" onVolver={onVolver} />;

  if (editando) {
    return <Formulario key={editando.id ?? 'nueva'} inicial={editando} onCerrar={() => setEditando(null)} guardar={guardar} cantidad={lista.length} />;
  }
  return (
    <Pantalla barra={barra} refrescando={q.isRefetching} onRefrescar={() => q.refetch()}>
      {q.isLoading ? <EstadoCarga etiqueta="Cargando tus direcciones" /> : null}
      {q.error && !q.data ? <EstadoError error={q.error} onReintentar={() => q.refetch()} /> : null}
      {q.data && lista.length === 0 ? (
        <EstadoVacio icono="lugar" titulo="Todavía no guardaste ninguna" texto="Guardá tu casa o tu trabajo y elegila en un toque cuando pidas con envío." accion={<Boton texto="Agregar una dirección" ancho onPress={() => setEditando({ id: null, borrador: VACIO, predeterminada: true })} />} />
      ) : null}
      {lista.length > 0 ? (
        <Seccion titulo={`${lista.length} de ${MAX_DIRECCIONES}`}>
          <Grupo>
            {lista.map((d) => (
              <Fila
                key={d.id}
                icono="lugar"
                titulo={d.etiqueta}
                detalle={[d.predeterminada ? 'Predeterminada' : null, textoDireccion(d), d.referencia].filter(Boolean).join(' · ')}
                onPress={() => setEditando({ id: d.id, borrador: { etiqueta: d.etiqueta, barrio: d.barrio, direccion: d.direccion, referencia: d.referencia ?? '' }, predeterminada: d.predeterminada })}
                etiquetaAccesible={`${d.etiqueta}, ${textoDireccion(d)}${d.predeterminada ? ', predeterminada' : ''}. Tocá para editar`}
              />
            ))}
          </Grupo>
          {borrar.isError ? <Aviso tono="error" texto={mensajeDeError(borrar.error)} /> : null}
          <View style={{ gap: espacio[2], paddingTop: espacio[3] }}>
            {lista.length < MAX_DIRECCIONES ? <Boton texto="Agregar una dirección" ancho onPress={() => setEditando({ id: null, borrador: VACIO, predeterminada: lista.length === 0 })} /> : <Aviso texto="Llegaste al máximo de 10. Borrá alguna para sumar otra." />}
          </View>
        </Seccion>
      ) : null}
    </Pantalla>
  );
}

function Formulario({
  inicial,
  onCerrar,
  guardar,
  cantidad,
}: {
  inicial: { id: string | null; borrador: BorradorDireccion; predeterminada: boolean };
  onCerrar: () => void;
  guardar: ReturnType<typeof useGuardarDireccion>;
  cantidad: number;
}) {
  const borrar = useBorrarDireccion();
  const [b, setB] = useState<BorradorDireccion>(inicial.borrador);
  const [pred, setPred] = useState(inicial.predeterminada);
  const [intentado, setIntentado] = useState(false);
  const [seguro, setSeguro] = useState(false);
  const errores = validarDireccion(b);
  const hayErrores = Object.keys(errores).length > 0;
  const enviar = () => {
    setIntentado(true);
    if (hayErrores) return;
    guardar.mutate({ id: inicial.id, borrador: b, predeterminada: pred }, { onSuccess: onCerrar });
  };
  return (
    <Pantalla barra={<BarraSuperior titulo={inicial.id ? 'Editar dirección' : 'Nueva dirección'} onVolver={onCerrar} />}>
      <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
        <View style={{ gap: espacio[2] }}>
          <Campo etiqueta="Nombre" valor={b.etiqueta} onCambio={(v) => setB({ ...b, etiqueta: v })} maxLength={30} placeholder="Ej.: Casa" error={intentado ? errores.etiqueta : null} />
          <GrupoChips etiqueta="Sugerencias">
            {ETIQUETAS_SUGERIDAS.map((e) => <Chip key={e} texto={e} seleccionado={b.etiqueta === e} onPress={() => setB({ ...b, etiqueta: e })} />)}
          </GrupoChips>
        </View>
        <SelectorBarrio valor={b.barrio} onCambio={(barrio) => setB({ ...b, barrio })} error={intentado ? errores.barrio : null} />
        <Campo etiqueta="Calle y altura" valor={b.direccion} onCambio={(v) => setB({ ...b, direccion: v })} maxLength={120} placeholder="Ej.: Bv. Santa Fe 1234" autoComplete="street-address" error={intentado ? errores.direccion : null} />
        <Campo etiqueta="Piso, timbre o referencia (opcional)" valor={b.referencia} onCambio={(v) => setB({ ...b, referencia: v })} maxLength={120} placeholder="Ej.: casa con rejas verdes" error={intentado ? errores.referencia : null} />
        <Segmentado etiqueta="Usar como predeterminada" valor={pred ? 'si' : 'no'} onCambio={(v) => setPred(v === 'si')} opciones={[{ valor: 'si', texto: 'Sí' }, { valor: 'no', texto: 'No' }]} />
        {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
        {borrar.isError ? <Aviso tono="error" texto={mensajeDeError(borrar.error)} /> : null}
        <Boton texto="Guardar" ancho cargando={guardar.isPending} onPress={enviar} />
        {inicial.id ? (
          seguro ? (
            <View style={{ gap: espacio[2] }}>
              <Aviso tono="alerta" texto="Se borra de tus direcciones. Los pedidos que ya hiciste no cambian." />
              <Boton texto="Sí, borrar esta dirección" variante="secundario" ancho cargando={borrar.isPending} onPress={() => borrar.mutate(inicial.id!, { onSuccess: onCerrar })} />
              <Boton texto="No, dejarla" variante="fantasma" ancho onPress={() => setSeguro(false)} />
            </View>
          ) : (
            <Boton texto="Borrar dirección" variante="fantasma" ancho onPress={() => setSeguro(true)} />
          )
        ) : (
          <Boton texto="Cancelar" variante="fantasma" ancho onPress={onCerrar} />
        )}
        {cantidad >= MAX_DIRECCIONES && !inicial.id ? <Aviso texto="Ya tenés 10 direcciones guardadas." /> : null}
      </View>
    </Pantalla>
  );
}
