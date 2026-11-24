import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion } from '@tuki/core/src/ui/Estructura';
import { Contador, Segmentado, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio, Insignia, Precio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useCatalogo } from '@tuki/core/src/backend/consultas';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { resolverCena } from '@tuki/core/src/domain/totales';
import { ZONAS } from '@tuki/core/src/domain/catalog';
import { estaAbierto, textoHorario } from '@tuki/core/src/domain/clock';
import { formatPesos, pesos } from '@tuki/core/src/domain/money';
import type { CriteriosCena, Evaluacion, Local } from '@tuki/core/src/domain/types';

const ESPERAS = [30, 45, 60];

export default function Cena() {
  const router = useRouter();
  const ahora = useAhora();
  const { data: locales, isLoading, error, refetch } = useCatalogo();
  const { criterios: c, setCriterios, carrito, elegir } = useCarrito();
  const [pendiente, setPendiente] = useState<Evaluacion | null>(null);
  const [editando, setEditando] = useState(false);
  const set = (patch: Partial<CriteriosCena>) => setCriterios({ ...c, ...patch });

  const { coincidencias, fueraDeLimite } = locales ? resolverCena(c, locales) : { coincidencias: [], fueraDeLimite: [] };
  const localDe = (id: string) => locales?.find((l) => l.id === id);
  const carritoAjeno = (e: Evaluacion) => !!carrito && carrito.localId !== e.localId && carrito.lineas.some((l) => l.cantidad > 0);

  const confirmar = (e: Evaluacion) => {
    elegir({
      localId: e.localId,
      lineas: e.lineas.map((l) => ({ itemId: l.itemId, cantidad: l.cantidad })),
      entrega: c.entrega,
      barrio: c.barrio,
      direccion: carrito?.direccion ?? '',
      referencia: carrito?.referencia ?? '',
      propina: 0,
    });
    setPendiente(null);
    router.push('/carrito');
  };

  return (
    <Pantalla barra={<BarraSuperior titulo="¿Qué pedimos?" onVolver={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={{ paddingTop: espacio[5], gap: espacio[3] }}>
        <Texto variante="cuerpo" tono="secundario" accessibilityLiveRegion="polite">
          Para <Texto variante="enfasis">{c.personas} {c.personas === 1 ? "persona" : "personas"}</Texto>, hasta{" "}
          <Texto variante="enfasis">{formatPesos(c.presupuesto)}</Texto> entre todos{c.vegetariano ? ", con opción vegetariana" : ""},{" "}
          {c.entrega === "envio" ? `envío a ${c.barrio}` : "para retirar"} y hasta {c.esperaMax} minutos.
        </Texto>
        <Boton
          texto={editando ? "Listo, ver opciones" : "Cambiar estos datos"}
          variante="secundario"
          icono={editando ? "check" : "nota"}
          onPress={() => setEditando((x) => !x)}
        />
      </View>

      {editando ? (
        <>
        <Seccion titulo="¿Cuántos son?">
          <Contador etiqueta="Personas" valor={c.personas} min={1} max={12} onCambio={(n) => set({ personas: n })} formato={(n) => `${n} ${n === 1 ? 'persona' : 'personas'}`} />
        </Seccion>

        <Seccion titulo="¿Cuánto quieren gastar entre todos?">
          <Contador
            etiqueta="Presupuesto total"
            valor={c.presupuesto}
            min={pesos(5000)}
            max={pesos(300000)}
            paso={pesos(1000)}
            formato={formatPesos}
            onCambio={(n) => set({ presupuesto: n })}
          />
          <Texto variante="nota" tono="terciario">
            Incluye el envío.
          </Texto>
        </Seccion>

        <Seccion titulo="¿Alguien come vegetariano?">
          <Segmentado
            etiqueta="Opción vegetariana"
            valor={c.vegetariano ? 'si' : 'no'}
            onCambio={(v) => set({ vegetariano: v === 'si' })}
            opciones={[
              { valor: 'si', texto: 'Sí' },
              { valor: 'no', texto: 'No hace falta' },
            ]}
          />
        </Seccion>

        <Seccion titulo="¿Cómo lo reciben?">
          <Segmentado
            etiqueta="Entrega"
            valor={c.entrega}
            onCambio={(v) => set({ entrega: v })}
            opciones={[
              { valor: 'envio', texto: 'Envío', icono: 'reparto' },
              { valor: 'retiro', texto: 'Retiro', icono: 'retiro' },
            ]}
          />
          {c.entrega === 'envio' ? (
            <GrupoChips etiqueta="Barrio">
              {ZONAS.map((z) => (
                <Chip key={z} texto={z} seleccionado={c.barrio === z} onPress={() => set({ barrio: z })} />
              ))}
            </GrupoChips>
          ) : null}
        </Seccion>

        <Seccion titulo="¿Cuánto pueden esperar?">
          <GrupoChips etiqueta="Espera máxima">
            {ESPERAS.map((m) => (
              <Chip key={m} texto={`Hasta ${m} min`} seleccionado={c.esperaMax === m} onPress={() => set({ esperaMax: m })} />
            ))}
          </GrupoChips>
        </Seccion>

        </>
      ) : null}

      {isLoading ? <EstadoCarga etiqueta="Buscando opciones" /> : null}
      {error && !locales ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}

      {locales ? (
        <Seccion titulo={coincidencias.length ? `${coincidencias.length === 1 ? 'Una opción' : `${coincidencias.length} opciones`} para ${c.personas}` : 'Opciones'}>
          {coincidencias.length === 0 ? (
            <EstadoVacio
              icono="comida"
              titulo="Nada entra en esos límites"
              texto="Mirá abajo cuánto se pasa cada opción y ajustá el presupuesto o la espera."
            />
          ) : (
            coincidencias.map((e, i) => (
              <Propuesta
                key={e.propuestaId}
                e={e}
                local={localDe(e.localId)}
                ahora={ahora}
                destacada={i === 0}
                pidiendoReemplazo={pendiente?.propuestaId === e.propuestaId}
                otroLocal={carrito ? localDe(carrito.localId)?.nombre : undefined}
                onElegir={() => (carritoAjeno(e) ? setPendiente(e) : confirmar(e))}
                onConfirmarReemplazo={() => confirmar(e)}
                onCancelarReemplazo={() => setPendiente(null)}
              />
            ))
          )}
        </Seccion>
      ) : null}

      {fueraDeLimite.length > 0 ? (
        <Seccion titulo="Se pasan de tus límites">
          {fueraDeLimite.map((e) => (
            <FueraDeLimite key={e.propuestaId} e={e} onAjustar={set} />
          ))}
        </Seccion>
      ) : null}
    </Pantalla>
  );
}

function Propuesta({
  e,
  local,
  ahora,
  destacada,
  pidiendoReemplazo,
  otroLocal,
  onElegir,
  onConfirmarReemplazo,
  onCancelarReemplazo,
}: {
  e: Evaluacion;
  local?: Local;
  ahora: Date;
  destacada: boolean;
  pidiendoReemplazo: boolean;
  otroLocal?: string;
  onElegir: () => void;
  onConfirmarReemplazo: () => void;
  onCancelarReemplazo: () => void;
}) {
  const { c } = useTema();
  const abierto = local ? estaAbierto(local.horario, ahora) : false;
  return (
    <View style={{ borderWidth: 1, borderColor: destacada ? c.lineaFuerte : c.linea, backgroundColor: c.superficie, borderRadius: radio.lg, padding: espacio[4], gap: espacio[3] }}>
      <View style={{ gap: espacio[1] }}>
        <Texto variante="enfasis">{e.localNombre}</Texto>
        {local ? (
          <Texto variante="nota" tono="secundario">
            {textoHorario(local.horario, ahora)}
          </Texto>
        ) : null}
      </View>
      <View style={{ gap: espacio[1] }}>
        {e.lineas.map((l) => (
          <Texto key={l.itemId} variante="cuerpo">
            {l.cantidad} × {l.nombre}
          </Texto>
        ))}
      </View>
      <View style={{ gap: espacio[1] }}>
        <Precio valor={e.total} grande resaltar={destacada} />
        <Texto variante="nota" tono="secundario">
          {e.envio > 0 ? `Comida ${formatPesos(e.comida)} + envío ${formatPesos(e.envio)}` : 'Retiro, sin costo de envío'}
        </Texto>
        <Texto variante="etiqueta" tabular>
          {e.demora.min} a {e.demora.max} min · {e.porciones} porciones{e.tieneVegetariano ? ' · con vegetariana' : ''}
        </Texto>
      </View>
      {pidiendoReemplazo ? (
        <Aviso
          tono="alerta"
          titulo={`Ya tenés un pedido armado${otroLocal ? ` en ${otroLocal}` : ''}`}
          texto="Si elegís esta opción, reemplazamos ese pedido."
          accion={
            <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
              <Boton texto="Reemplazar" onPress={onConfirmarReemplazo} />
              <Boton texto="Mantener el anterior" variante="secundario" onPress={onCancelarReemplazo} />
            </View>
          }
        />
      ) : abierto ? (
        <Boton texto="Elegir esta opción" variante={destacada ? 'primario' : 'secundario'} ancho onPress={onElegir} />
      ) : (
        <Insignia texto="Cerrado ahora" />
      )}
    </View>
  );
}

function FueraDeLimite({ e, onAjustar }: { e: Evaluacion; onAjustar: (p: Partial<CriteriosCena>) => void }) {
  const { c } = useTema();
  return (
    <View style={{ borderWidth: 1, borderColor: c.linea, borderRadius: radio.lg, padding: espacio[4], gap: espacio[2] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio[3] }}>
        <Texto variante="enfasis" style={{ flex: 1 }}>
          {e.localNombre}
        </Texto>
        <Precio valor={e.total} />
      </View>
      {e.motivos.map((m) => (
        <Texto key={m} variante="nota" tono="secundario">
          {m}
        </Texto>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2], marginTop: espacio[1] }}>
        {e.excedePresupuesto > 0 ? (
          <Boton texto={`Sumar ${formatPesos(e.excedePresupuesto)} al presupuesto`} variante="secundario" onPress={() => onAjustar({ presupuesto: e.total })} />
        ) : null}
        {e.excedeEspera > 0 ? (
          <Boton texto={`Esperar hasta ${e.demora.max} min`} variante="secundario" onPress={() => onAjustar({ esperaMax: e.demora.max })} />
        ) : null}
      </View>
    </View>
  );
}
