import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, Encabezado, Tarjeta, Chip, Contador, Boton, Insignia, Fila, Aviso, Vacio } from '@tuki/core/src/ui/componentes';
import { font, space, color } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { LOCALES, PROPUESTAS, DIRECCIONES_EJEMPLO } from '@tuki/core/src/domain/catalog';
import { calcularTotales, evaluarPropuesta } from '@tuki/core/src/domain/totales';
import { formatPesos, pesos } from '@tuki/core/src/domain/money';
import { estaAbierto, formatHora, proximaApertura, sumarMinutos } from '@tuki/core/src/domain/clock';
import type { CartLine, Entrega } from '@tuki/core/src/domain/types';

const PROPINAS = [0, pesos(1000), pesos(2000)];

export default function Propuesta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const base = PROPUESTAS.find((p) => p.id === id);
  const local = base ? LOCALES.find((l) => l.id === base.localId) : undefined;

  if (!base || !local) {
    return (
      <Pantalla>
        <Encabezado titulo="Propuesta no encontrada" onVolver={() => router.back()} />
        <View style={{ padding: space.lg }}>
          <Vacio titulo="Esta propuesta ya no está" texto="Volvé a la cena y elegí otra opción." />
        </View>
      </Pantalla>
    );
  }
  return <PropuestaDetalle base={base} local={local} />;
}

function PropuestaDetalle({ base, local }: { base: (typeof PROPUESTAS)[number]; local: (typeof LOCALES)[number] }) {
  const router = useRouter();
  const { state, dispatch, now } = useOps();
  const enCarrito = state.cart?.propuestaId === base.id ? state.cart : null;

  const [lineas, setLineas] = useState<CartLine[]>(() => enCarrito?.lineas ?? base.lineas.map((l) => ({ ...l })));
  const [entrega, setEntrega] = useState<Entrega>(enCarrito?.entrega ?? state.criterios.entrega);
  const [barrio, setBarrio] = useState<string>(enCarrito?.barrio ?? state.criterios.barrio);
  const [propina, setPropina] = useState<number>(enCarrito?.propina ?? 0);
  const intentoRef = useRef<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const otroLocal = state.cart && state.cart.localId !== local.id ? LOCALES.find((l) => l.id === state.cart!.localId) : undefined;
  const abierto = estaAbierto(local.horario, now);
  const prox = proximaApertura(local.horario, now);
  const t = calcularTotales(local, lineas, { entrega, barrio, propina });
  const eval_ = evaluarPropuesta(base, { ...state.criterios, entrega, barrio });
  const puedePagar = abierto && !otroLocal && t.disponible && t.cubreBarrio && t.lineas.length > 0 && !enviando;

  // El carrito se conserva al salir y al volver mientras sea del mismo local.
  useEffect(() => {
    if (otroLocal || t.lineas.length === 0) return;
    dispatch({
      tipo: 'ELEGIR_CARRITO',
      carrito: { localId: local.id, propuestaId: base.id, lineas, entrega, barrio, propina },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineas, entrega, barrio, propina]);

  // Cuando el intento queda registrado, pasa al seguimiento del pedido.
  useEffect(() => {
    if (!intentoRef.current) return;
    const creado = state.pedidos.find((p) => p.intentoId === intentoRef.current);
    if (creado) router.replace(`/pedido/${creado.id}`);
  }, [state.pedidos, router]);

  const cambiarLinea = (itemId: string, cantidad: number) =>
    setLineas((prev) => prev.map((l) => (l.itemId === itemId ? { ...l, cantidad } : l)));

  const confirmar = () => {
    if (!puedePagar) return;
    if (!intentoRef.current) intentoRef.current = `INT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    setEnviando(true);
    dispatch({ tipo: 'ELEGIR_CARRITO', carrito: { localId: local.id, propuestaId: base.id, lineas, entrega, barrio, propina } });
    dispatch({ tipo: 'CONFIRMAR_CARRITO', intentoId: intentoRef.current });
  };

  const reemplazar = () => {
    dispatch({ tipo: 'ELEGIR_CARRITO', carrito: { localId: local.id, propuestaId: base.id, lineas, entrega, barrio, propina } });
  };

  const porcionesOk = t.porciones >= state.criterios.personas;
  const menuDe = (itemId: string) => local.menu.find((m) => m.id === itemId);

  return (
    <Pantalla bordes={['top', 'bottom']}>
      <Encabezado
        titulo={local.nombre}
        subtitulo="Ficticio · datos de prueba"
        onVolver={() => router.back()}
      />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          <Insignia texto={abierto ? 'Abierto ahora' : 'Cerrado ahora'} tono={abierto ? 'ok' : 'neutro'} />
          <Insignia texto={`${local.referencia}`} tono="marca" />
        </View>
        {!abierto && prox ? <Aviso tono="alerta" texto={`Abre ${prox}. Podés elegir la cena igual y pedir cuando abra.`} /> : null}

        <Text style={font.h2} accessibilityRole="header">Platos y cantidades</Text>
        {base.lineas.map((bl) => {
          const item = menuDe(bl.itemId);
          const cant = lineas.find((l) => l.itemId === bl.itemId)?.cantidad ?? 0;
          if (!item) return null;
          return (
            <Tarjeta key={bl.itemId}>
              <Text style={font.h3}>{item.nombre}</Text>
              <Text style={font.chico}>{item.descripcion} · {formatPesos(item.precio)} c/u</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, flexWrap: 'wrap' }}>
                <Contador etiqueta={item.nombre} valor={cant} min={0} max={6} onChange={(n) => cambiarLinea(bl.itemId, n)} />
                <Text style={font.h3}>{formatPesos(item.precio * cant)}</Text>
              </View>
              {!item.disponible ? <Aviso tono="alerta" texto="No disponible ahora" /> : null}
            </Tarjeta>
          );
        })}

        <Aviso
          tono={porcionesOk ? 'ok' : 'alerta'}
          texto={
            porcionesOk
              ? `Alcanza para ${t.porciones} porciones · son ${state.criterios.personas}`
              : `Alcanza para ${t.porciones} y son ${state.criterios.personas}. Subí una cantidad.`
          }
        />

        <Text style={font.h2} accessibilityRole="header">Entrega</Text>
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          <Chip texto="Envío a domicilio" seleccionado={entrega === 'envio'} onPress={() => setEntrega('envio')} />
          <Chip texto="Retiro en el local" seleccionado={entrega === 'retiro'} onPress={() => setEntrega('retiro')} />
        </View>

        {entrega === 'envio' ? (
          <Tarjeta>
            <Text style={font.micro}>Dirección de ejemplo</Text>
            <View style={{ gap: space.sm }}>
              {DIRECCIONES_EJEMPLO.map((d) => (
                <Chip key={d.id} texto={d.etiqueta} seleccionado={barrio === d.barrio} onPress={() => setBarrio(d.barrio)} />
              ))}
            </View>
            {!t.cubreBarrio ? (
              <>
                <Aviso tono="alerta" texto={`${local.nombre} no llega a ${barrio}. Conservamos tu selección: podés retirar o elegir otra dirección.`} />
                <Boton texto="Pasar a retiro (envío $0)" variante="secundario" ancho onPress={() => setEntrega('retiro')} />
              </>
            ) : (
              <Text style={font.chico}>Envío {formatPesos(local.envio)} · llega a {barrio}</Text>
            )}
          </Tarjeta>
        ) : (
          <Aviso texto={`Retiro en ${local.puntoRetiro}. El envío pasa a $0.`} />
        )}

        <Text style={font.h2} accessibilityRole="header">Propina</Text>
        <Text style={font.chico}>Solo si la elegís. Sin propina por defecto.</Text>
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          {PROPINAS.map((p) => (
            <Chip key={p} texto={p === 0 ? 'Sin propina' : formatPesos(p)} seleccionado={propina === p} onPress={() => setPropina(p)} />
          ))}
        </View>

        <Tarjeta>
          <Text style={font.h3}>Resumen</Text>
          <Fila izquierda="Comida" derecha={formatPesos(t.comida)} />
          <Fila izquierda={entrega === 'retiro' ? 'Retiro (sin envío)' : 'Envío'} derecha={formatPesos(t.envio)} />
          {t.propina > 0 ? <Fila izquierda="Propina elegida" derecha={formatPesos(t.propina)} /> : null}
          <View style={{ height: 1, backgroundColor: color.line, marginVertical: space.xs }} />
          <Fila izquierda="Total" derecha={formatPesos(t.total)} negrita />
          <Text style={font.chico}>
            Tarda entre {local.demora.min} y {local.demora.max} min · llega entre{' '}
            {formatHora(sumarMinutos(now, local.demora.min))} y {formatHora(sumarMinutos(now, local.demora.max))}
          </Text>
          {eval_ && !eval_.cumple ? (
            <View style={{ gap: space.xs, marginTop: space.xs }}>
              {eval_.motivos.map((m) => (
                <Text key={m} style={[font.chico, { color: color.warn }]}>• {m}</Text>
              ))}
              <Text style={font.micro}>Podés pedirlo igual; ajustá el límite desde la cena para cumplirlo.</Text>
            </View>
          ) : (
            <Text style={[font.chico, { color: color.ok, fontWeight: '700' }]}>Cumple con tu cena para {state.criterios.personas}</Text>
          )}
        </Tarjeta>

        {otroLocal ? (
          <Tarjeta tono="alerta">
            <Text style={font.h3}>Tenés un carrito de {otroLocal.nombre}</Text>
            <Text style={font.chico}>Pedir acá reemplaza ese carrito. Revisá antes de aceptar.</Text>
            <Boton texto={`Reemplazar por ${local.nombre}`} variante="secundario" ancho onPress={reemplazar} />
            <Boton texto="Mantener el carrito anterior" variante="fantasma" ancho onPress={() => router.back()} />
          </Tarjeta>
        ) : null}

        <Tarjeta>
          <Text style={font.micro}>Medio de pago</Text>
          <Text style={font.texto}>Medio de prueba (simulado) · no se cobra dinero real</Text>
          <Boton
            texto={enviando ? 'Procesando pago de prueba…' : `Confirmar y pagar ${formatPesos(t.total)}`}
            icono="check"
            ancho
            deshabilitado={!puedePagar}
            onPress={confirmar}
            ayuda="Confirma el pedido con un medio de pago simulado"
          />
          {!abierto ? <Text style={font.chico}>No se puede confirmar mientras el local está cerrado.</Text> : null}
        </Tarjeta>
      </ScrollView>
    </Pantalla>
  );
}
