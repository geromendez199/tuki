// Horarios y pausa del local: el comercio edita su semana y puede pausar los pedidos un rato. Nunca queda pausado para siempre.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { useCatalogo, useGuardarHorario, usePausarPedidos } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { DIAS_SEMANA, OPCIONES_PAUSA, franjaNueva, pausaActiva, resumenSemana, textoPausa, validarHorario, type FranjaEditable } from '@tuki/core/src/domain/horarios';
import { puedeGestionar } from '@tuki/core/src/domain/equipo';
import { useLocal } from '../../comercio/contexto';

export default function Horarios() {
  const router = useRouter();
  const { c } = useTema();
  const ahora = useAhora();
  const { roles, localId, localNombre } = useLocal();
  const gestiona = puedeGestionar(roles, localId);
  const catalogo = useCatalogo();
  const local = catalogo.data?.find((l) => l.id === localId);
  const guardar = useGuardarHorario();
  const pausar = usePausarPedidos();
  const [franjas, setFranjas] = useState<FranjaEditable[] | null>(null);
  const [pausaElegida, setPausaElegida] = useState<(typeof OPCIONES_PAUSA)[number]['valor']>('30');
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/comercio/resumen'));

  // El editor arranca con lo guardado; después manda lo que escribís (no se pisa al refrescar el catálogo).
  useEffect(() => {
    if (local && franjas === null) setFranjas(local.horario.map((f) => ({ dias: [...f.dias], desde: f.desde, hasta: f.hasta })));
  }, [local, franjas]);

  const barra = <BarraSuperior titulo="Horarios y pausa" subtitulo={localNombre ?? undefined} onVolver={volver} />;
  if (!localId) return <Pantalla barra={barra}><EstadoVacio icono="tienda" titulo="Sin local vinculado" texto="Vinculá tu local desde Cuenta." /></Pantalla>;
  if (catalogo.isLoading || !local || franjas === null) {
    return <Pantalla barra={barra}>{catalogo.error ? <EstadoError error={catalogo.error} onReintentar={() => catalogo.refetch()} /> : <EstadoCarga />}</Pantalla>;
  }

  const errores = validarHorario(franjas);
  const cambio = (i: number, patch: Partial<FranjaEditable>) => setFranjas(franjas.map((f, k) => (k === i ? { ...f, ...patch } : f)));
  const alternarDia = (i: number, d: number) => cambio(i, { dias: franjas[i].dias.includes(d) ? franjas[i].dias.filter((x) => x !== d) : [...franjas[i].dias, d] });
  const pausado = pausaActiva(local.pausadoHasta, ahora);
  const sinCambios = JSON.stringify(franjas) === JSON.stringify(local.horario.map((f) => ({ dias: f.dias, desde: f.desde, hasta: f.hasta })));

  return (
    <Pantalla barra={barra}>
      <Seccion titulo="Pausar pedidos">
        {pausado ? (
          <View style={{ gap: espacio[3] }}>
            <Aviso tono="alerta" titulo="Los pedidos están pausados" texto={`${textoPausa(local.pausadoHasta!, ahora)}. Los clientes ven el local como pausado y no pueden pedir.`} />
            <Boton texto="Reanudar ahora" ancho cargando={pausar.isPending} onPress={() => pausar.mutate({ local: local.id, modo: 'reanudar' })} />
          </View>
        ) : (
          <View style={{ gap: espacio[3] }}>
            <Texto variante="cuerpo" tono="secundario">Si estás desbordado o te quedaste sin algo, cortá los pedidos un rato. Se reanudan solos.</Texto>
            <GrupoChips etiqueta="Pausar por">
              {OPCIONES_PAUSA.map((o) => <Chip key={o.valor} texto={o.texto} seleccionado={pausaElegida === o.valor} onPress={() => setPausaElegida(o.valor)} />)}
            </GrupoChips>
            <Boton texto="Pausar pedidos" variante="secundario" ancho cargando={pausar.isPending} onPress={() => pausar.mutate({ local: local.id, modo: pausaElegida })} />
          </View>
        )}
        {pausar.isError ? <Aviso tono="error" texto={mensajeDeError(pausar.error)} /> : null}
      </Seccion>

      <Seccion titulo="Horario de la semana">
        <Grupo>
          {resumenSemana(local.horario).map((d) => <Fila key={d.dia} titulo={d.dia} valor={d.horas} />)}
        </Grupo>
      </Seccion>

      {!gestiona ? <Aviso titulo="El horario lo cambia el encargado" texto="Podés pausar los pedidos, pero para cambiar los días y horas pedíselo al encargado del local." /> : null}

      {gestiona ? <Seccion titulo="Cambiar el horario">
        <View style={{ gap: espacio[4] }}>
          {franjas.length === 0 ? <Aviso tono="alerta" texto="Sin franjas, el local figura cerrado todos los días." /> : null}
          {franjas.map((f, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: c.lineaFuerte, borderRadius: radio.lg, padding: espacio[4], gap: espacio[3], backgroundColor: c.superficie }}>
              <Texto variante="enfasis">Franja {i + 1}</Texto>
              <GrupoChips etiqueta="Días">
                {DIAS_SEMANA.map((d) => <Chip key={d.valor} texto={d.corto} seleccionado={f.dias.includes(d.valor)} onPress={() => alternarDia(i, d.valor)} />)}
              </GrupoChips>
              <View style={{ flexDirection: 'row', gap: espacio[3] }}>
                <View style={{ flex: 1 }}><Campo etiqueta="Abre" valor={f.desde} onCambio={(v) => cambio(i, { desde: v })} maxLength={5} placeholder="08:00" teclado="numbers-and-punctuation" /></View>
                <View style={{ flex: 1 }}><Campo etiqueta="Cierra" valor={f.hasta} onCambio={(v) => cambio(i, { hasta: v })} maxLength={5} placeholder="20:00" teclado="numbers-and-punctuation" /></View>
              </View>
              <Boton texto="Quitar esta franja" variante="fantasma" onPress={() => setFranjas(franjas.filter((_, k) => k !== i))} />
            </View>
          ))}
          <Boton texto="Agregar una franja" variante="secundario" ancho onPress={() => setFranjas([...franjas, franjaNueva()])} />
          <Texto variante="nota" tono="terciario">La hora es la de Rafaela. Para abrir de noche pasando la medianoche, cargá dos franjas (hasta 23:59 y desde 00:00).</Texto>
          {errores.map((e) => <Aviso key={e} tono="error" texto={e} />)}
          {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
          {guardar.isSuccess && sinCambios ? <Aviso tono="ok" texto="Guardado. Los clientes ya ven el nuevo horario." /> : null}
          <Boton texto="Guardar horario" ancho cargando={guardar.isPending} deshabilitado={errores.length > 0 || sinCambios} onPress={() => guardar.mutate({ local: local.id, horario: franjas })} />
        </View>
      </Seccion> : null}
    </Pantalla>
  );
}
