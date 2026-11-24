import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, Encabezado, Tarjeta, Chip, Contador, Boton, Insignia, Vacio, Fila, Precio, Aviso, Campo } from '@tuki/core/src/ui/componentes';
import { font, space, color } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { resolverCena } from '@tuki/core/src/domain/totales';
import { localCoincide } from '@tuki/core/src/domain/buscarOfertas';
import { LOCALES, ZONAS } from '@tuki/core/src/domain/catalog';
import { formatPesos, pesos } from '@tuki/core/src/domain/money';
import { estaAbierto, proximaApertura } from '@tuki/core/src/domain/clock';
import type { CriteriosCena, Evaluacion } from '@tuki/core/src/domain/types';

const ESPERAS = [30, 45, 60];

export default function Cena() {
  const router = useRouter();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { state, dispatch, now } = useOps();
  const [consulta, setConsulta] = useState(typeof q === 'string' ? q : '');
  const c = state.criterios;
  const set = (patch: Partial<CriteriosCena>) => dispatch({ tipo: 'ACTUALIZAR_CRITERIOS', criterios: { ...c, ...patch } });

  const { coincidencias, fueraDeLimite } = resolverCena(c);
  const filtrar = (e: Evaluacion) => {
    const local = LOCALES.find((l) => l.id === e.localId);
    return !local || localCoincide(consulta, local);
  };
  const visibles = coincidencias.filter(filtrar);
  const fuera = fueraDeLimite.filter(filtrar);

  return (
    <Pantalla bordes={['top', 'bottom']}>
      <Encabezado titulo="¿Qué pedimos?" subtitulo="Cena para tres con presupuesto cerrado" onVolver={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <Tarjeta>
          <Text style={font.h3}>Para la cena</Text>

          <Text style={font.micro}>Personas</Text>
          <Contador etiqueta="personas" valor={c.personas} min={1} max={10} onChange={(n) => set({ personas: n })} />

          <Text style={font.micro}>Presupuesto total, entre todas (con envío)</Text>
          <Contador
            etiqueta="presupuesto"
            valor={c.presupuesto}
            min={pesos(10000)}
            max={pesos(200000)}
            paso={pesos(1000)}
            formato={(n) => formatPesos(n)}
            onChange={(n) => set({ presupuesto: n })}
          />

          <Text style={font.micro}>Opción vegetariana</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <Chip texto="Sí, que haya" seleccionado={c.vegetariano} onPress={() => set({ vegetariano: true })} />
            <Chip texto="No hace falta" seleccionado={!c.vegetariano} onPress={() => set({ vegetariano: false })} />
          </View>

          <Text style={font.micro}>Entrega</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <Chip texto="Envío a domicilio" seleccionado={c.entrega === 'envio'} onPress={() => set({ entrega: 'envio' })} />
            <Chip texto="Retiro" seleccionado={c.entrega === 'retiro'} onPress={() => set({ entrega: 'retiro' })} />
          </View>

          {c.entrega === 'envio' ? (
            <>
              <Text style={font.micro}>Barrio de entrega</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {ZONAS.map((z) => (
                  <Chip key={z} texto={z} seleccionado={c.barrio === z} onPress={() => set({ barrio: z })} />
                ))}
              </View>
            </>
          ) : null}

          <Text style={font.micro}>Espera máxima</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {ESPERAS.map((m) => (
              <Chip key={m} texto={`${m} min`} seleccionado={c.esperaMax === m} onPress={() => set({ esperaMax: m })} />
            ))}
          </View>
        </Tarjeta>

        <Campo
          etiqueta="Buscar plato o local"
          valor={consulta}
          onChangeText={setConsulta}
          placeholder="pizza, tarta, Roca"
          buscar
        />

        <Text style={font.h2} accessibilityRole="header">
          {visibles.length > 0 ? `${visibles.length === 1 ? 'Una opción' : `${visibles.length} opciones`} para ${c.personas}` : 'Sin opciones que cumplan'}
        </Text>
        <Text style={font.chico}>Ordenadas por total y tiempo. Cada una es de un solo local.</Text>

        {visibles.map((e) => (
          <PropuestaCard
            key={e.propuestaId}
            e={e}
            now={now}
            presupuesto={c.presupuesto}
            onVer={() => router.push(`/propuesta/${e.propuestaId}`)}
          />
        ))}

        {visibles.length === 0 ? (
          <Vacio
            titulo="Nada entra en tus condiciones"
            texto="Subí el presupuesto o aceptá más espera. Te mostramos cuánto cambia cada opción."
            accion={
              <Boton
                texto={`Subir presupuesto a ${formatPesos(c.presupuesto + pesos(1000))}`}
                variante="secundario"
                onPress={() => set({ presupuesto: c.presupuesto + pesos(1000) })}
              />
            }
          />
        ) : null}

        {fuera.length > 0 ? (
          <>
            <Text style={font.h3} accessibilityRole="header">Fuera de tus límites</Text>
            {fuera.map((e) => (
              <Tarjeta key={e.propuestaId} tono="atenuada">
                <Text style={font.h3}>{e.localNombre}</Text>
                <Precio valor={e.total} />
                {e.motivos.map((m) => (
                  <Text key={m} style={[font.chico, { color: color.warn }]}>• {m}</Text>
                ))}
                <View style={{ gap: space.sm, marginTop: space.xs }}>
                  {e.excedePresupuesto > 0 ? (
                    <Boton
                      texto={`Aceptar ${formatPesos(e.excedePresupuesto)} más`}
                      variante="secundario"
                      ancho
                      onPress={() => set({ presupuesto: e.total })}
                    />
                  ) : null}
                  {e.excedeEspera > 0 ? (
                    <Boton
                      texto={`Aceptar hasta ${e.demora.max} min`}
                      variante="secundario"
                      ancho
                      onPress={() => set({ esperaMax: e.demora.max })}
                    />
                  ) : null}
                </View>
              </Tarjeta>
            ))}
          </>
        ) : null}

        <Aviso texto="Locales, precios y horarios ficticios para prueba. Sin pagos reales." />
      </ScrollView>
    </Pantalla>
  );
}

function PropuestaCard({ e, now, presupuesto, onVer }: { e: Evaluacion; now: Date; presupuesto: number; onVer: () => void }) {
  const local = LOCALES.find((l) => l.id === e.localId)!;
  const abierto = estaAbierto(local.horario, now);
  const prox = proximaApertura(local.horario, now);
  return (
    <Tarjeta>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <Insignia texto={abierto ? 'Abierto' : 'Cerrado'} tono={abierto ? 'ok' : 'neutro'} />
        <Insignia texto="Ficticio · prueba" tono="neutro" />
      </View>
      <Text style={font.h3}>{e.localNombre}</Text>
      {e.lineas.map((l) => (
        <Text key={l.itemId} style={font.texto}>{l.cantidad} × {l.nombre}</Text>
      ))}
      <Text style={font.chico}>Alcanza para {e.porciones} porciones · {e.tieneVegetariano ? 'con opción vegetariana' : 'sin vegetariana'}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: space.xs }}>
        <View>
          <Precio valor={e.total} grande />
          <Text style={font.chico}>Comida {formatPesos(e.comida)} · Envío {formatPesos(e.envio)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={font.h3}>{e.demora.min}–{e.demora.max} min</Text>
          <Text style={font.micro}>Tiempo estimado</Text>
        </View>
      </View>
      {!abierto && prox ? <Text style={font.chico}>Abre {prox}.</Text> : null}
      <Fila izquierda="Tu presupuesto" derecha={formatPesos(presupuesto)} />
      <Boton texto="Ver y pedir" icono="flecha" ancho onPress={onVer} deshabilitado={!abierto} />
    </Tarjeta>
  );
}
