// Historial de pedidos del local: rango de fechas, estado y búsqueda por número.
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Campo, Segmentado } from '@tuki/core/src/ui/Controles';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useComercioPedidos } from '@tuki/core/src/backend/consultas';
import { ETIQUETA_ESTADO } from '@tuki/core/src/domain/estados';
import { ETIQUETA_PROBLEMA, GRUPOS_PEDIDOS, PRESETS_RANGO, rangoPreset, textoRango, type GrupoPedidosLocal, type PresetRango } from '@tuki/core/src/domain/comercio';
import { formatFechaHora } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import { useLocal } from '../../comercio/contexto';

const TAMANO = 25;

export default function Historial() {
  const router = useRouter();
  const { localId, localNombre } = useLocal();
  const [preset, setPreset] = useState<PresetRango>('7');
  const [grupo, setGrupo] = useState<GrupoPedidosLocal>('todos');
  const [texto, setTexto] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(0);
  const { desde, hasta } = rangoPreset(preset);
  const q = useComercioPedidos({ local: localId, desde, hasta, grupo, busqueda, pagina });
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/comercio'));
  const total = q.data?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / TAMANO));
  const cambiar = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPagina(0); };

  return (
    <Pantalla barra={<BarraSuperior titulo="Historial de pedidos" subtitulo={localNombre ?? undefined} onVolver={volver} />}>
      <View style={{ gap: espacio[3], paddingTop: espacio[4] }}>
        <Segmentado etiqueta="Período" opciones={PRESETS_RANGO} valor={preset} onCambio={cambiar(setPreset)} />
        <Segmentado etiqueta="Estado" opciones={GRUPOS_PEDIDOS} valor={grupo} onCambio={cambiar(setGrupo)} />
        <Campo
          etiqueta="Número de pedido"
          valor={texto}
          onCambio={setTexto}
          placeholder="Ej.: 000018"
          icono="buscar"
          maxLength={20}
          autoCapitalize="characters"
          onEnviar={() => { setBusqueda(texto.trim()); setPagina(0); }}
        />
        <Boton texto="Buscar" variante="secundario" onPress={() => { setBusqueda(texto.trim()); setPagina(0); }} />
      </View>

      {!localId ? <EstadoVacio icono="tienda" titulo="Sin local vinculado" texto="Vinculá tu local desde Cuenta." /> : null}
      {localId && q.isLoading ? <EstadoCarga etiqueta="Cargando pedidos" /> : null}
      {q.error && !q.data ? <EstadoError error={q.error} onReintentar={() => q.refetch()} /> : null}

      {q.data ? (
        <Seccion titulo={`${total} ${total === 1 ? 'pedido' : 'pedidos'} · ${textoRango(desde, hasta)}`}>
          {q.data.filas.length === 0 ? (
            <EstadoVacio icono="buscar" titulo="No hay pedidos con esos filtros" texto="Probá con otro período o quitá la búsqueda." />
          ) : (
            <Grupo>
              {q.data.filas.map((p) => (
                <Fila
                  key={p.id}
                  titulo={`${p.id} · ${formatPesos(p.comida_centavos)}`}
                  detalle={`${ETIQUETA_ESTADO[p.estado as keyof typeof ETIQUETA_ESTADO] ?? p.estado} · ${p.entrega === 'retiro' ? 'Retiro' : 'Envío'} · ${formatFechaHora(new Date(p.creado_en))}`}
                  derecha={
                    p.problemas.length > 0 ? (
                      <View style={{ gap: espacio[1], alignItems: 'flex-end' }}>
                        {p.problemas.map((x) => <Insignia key={x} texto={ETIQUETA_PROBLEMA[x]} tono={x === 'cancelado' ? 'error' : 'alerta'} />)}
                      </View>
                    ) : undefined
                  }
                />
              ))}
            </Grupo>
          )}
          {paginas > 1 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: espacio[3] }}>
              <Boton texto="Anteriores" variante="fantasma" deshabilitado={pagina === 0} onPress={() => setPagina((n) => Math.max(0, n - 1))} />
              <Texto variante="nota" tono="secundario">Página {pagina + 1} de {paginas}</Texto>
              <Boton texto="Siguientes" variante="fantasma" deshabilitado={pagina + 1 >= paginas} onPress={() => setPagina((n) => n + 1)} />
            </View>
          ) : null}
          <Texto variante="nota" tono="terciario">El importe es el de los productos. "Con demora" marca los pedidos que tardaron más que la demora prometida.</Texto>
        </Seccion>
      ) : null}
    </Pantalla>
  );
}
