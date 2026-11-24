import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Tarjeta, Chip, Campo, Boton, Insignia, Vacio } from '@tuki/core/src/ui/componentes';
import { Icon } from '@tuki/core/src/ui/Icon';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { color, font, radius, space, TOQUE_MIN } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { buscarOfertas } from '@tuki/core/src/domain/buscarOfertas';
import { estaAbierto, proximaApertura } from '@tuki/core/src/domain/clock';
import { LOCALES, ZONAS } from '@tuki/core/src/domain/catalog';
import { formatPesos } from '@tuki/core/src/domain/money';

export default function Inicio() {
  const { state, dispatch, now } = useOps();
  const router = useRouter();
  const [consulta, setConsulta] = useState('');
  const [buscado, setBuscado] = useState('');
  const hallazgos = buscado ? buscarOfertas(buscado) : [];

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TukiLogo size={36} />
        </View>

        <View style={{ gap: space.sm }}>
          <Text style={font.micro}>Zona de prueba</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {ZONAS.map((z) => (
              <Chip
                key={z}
                texto={z}
                seleccionado={state.criterios.barrio === z}
                onPress={() => dispatch({ tipo: 'ACTUALIZAR_CRITERIOS', criterios: { ...state.criterios, barrio: z } })}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: space.sm }}>
          <Text style={font.titulo} accessibilityRole="header">¿Qué necesitás en Rafaela?</Text>
          <Campo
            etiqueta="Buscar producto, plato u oficio"
            valor={consulta}
            onChangeText={(t) => {
              setConsulta(t);
              if (!t.trim()) setBuscado('');
            }}
            placeholder="muzza para tres, tarta, botines 42"
            buscar
          />
          <Boton texto="Buscar" icono="buscar" ancho onPress={() => setBuscado(consulta)} deshabilitado={!consulta.trim()} />
        </View>

        {buscado ? (
          <View style={{ gap: space.sm }}>
            <Text style={font.h3}>Resultados para «{buscado}»</Text>
            {hallazgos.length === 0 ? (
              <Vacio
                titulo="Sin resultados todavía"
                texto="Probá con otra palabra o ampliá la zona. También podés sugerir un lugar que falta."
                accion={<Boton texto="Ir a la cena" variante="secundario" onPress={() => router.push({ pathname: '/cena', params: { q: buscado } })} />}
              />
            ) : (
              hallazgos.map((h) => {
                const abierto = estaAbierto(h.local.horario, now);
                return (
                  <Tarjeta
                    key={h.clave}
                    onPress={() =>
                      h.propuestaId
                        ? router.push({ pathname: '/propuesta/[id]', params: { id: h.propuestaId } })
                        : router.push({ pathname: '/cena', params: { q: buscado } })
                    }
                    etiqueta={`Ver ${h.local.nombre}`}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
                      <Insignia texto={h.tipo === 'plato' ? 'Plato' : 'Local'} tono="marca" />
                      <Insignia texto={abierto ? 'Abierto' : 'Cerrado'} tono={abierto ? 'ok' : 'neutro'} />
                    </View>
                    <Text style={font.h3}>{h.plato ? h.plato.nombre : h.local.nombre}</Text>
                    <Text style={font.chico}>
                      {h.plato ? `${formatPesos(h.plato.precio)} · ${h.local.nombre}` : h.local.referencia}
                    </Text>
                  </Tarjeta>
                );
              })
            )}
          </View>
        ) : null}

        <Pressable
          onPress={() => router.push('/cena')}
          accessibilityRole="button"
          accessibilityLabel="¿Qué pedimos? Cena para tres"
          style={({ pressed }) => [
            {
              backgroundColor: color.accent,
              borderRadius: radius.lg,
              padding: space.xl,
              gap: space.sm,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Text style={[font.micro, { color: color.accentInk }]}>Cena · Gastronomía</Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: color.accentInk }}>¿Qué pedimos?</Text>
          <Text style={{ fontSize: 16, lineHeight: 22, color: color.accentInk }}>
            Cena para tres con presupuesto y tiempo cerrados. Comparamos locales abiertos de Rafaela.
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.xs }}>
            <Text style={{ fontWeight: '800', color: color.accentInk }}>Empezar</Text>
            <Icon name="flecha" color={color.accentInk} size={18} />
          </View>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: space.md }}>
          {(
            [
              { t: 'Tiendas', s: 'Ropa, calzado y deportes', i: 'tienda' as const, p: '/proximo?titulo=Tiendas' },
              { t: 'Servicios', s: 'Turnos y presupuestos', i: 'servicio' as const, p: '/proximo?titulo=Servicios' },
            ]
          ).map((x) => (
            <Pressable
              key={x.t}
              onPress={() => router.push(x.p as never)}
              accessibilityRole="button"
              accessibilityLabel={x.t}
              style={({ pressed }) => [
                {
                  flex: 1,
                  minHeight: TOQUE_MIN * 2,
                  backgroundColor: color.card,
                  borderColor: color.line,
                  borderWidth: 1,
                  borderRadius: radius.lg,
                  padding: space.lg,
                  gap: space.sm,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Icon name={x.i} color={color.brand} size={28} />
              <Text style={font.h3}>{x.t}</Text>
              <Text style={font.chico}>{x.s}</Text>
            </Pressable>
          ))}
        </View>

        <Tarjeta tono="atenuada">
          <Text style={font.h3}>Lugares de Rafaela</Text>
          <Text style={font.chico}>
            Explorar por barrio y guardar fichas llega en el próximo corte. Hoy hay {LOCALES.length} locales ficticios de prueba.
          </Text>
          {proximaApertura(LOCALES[0].horario, now) && !estaAbierto(LOCALES[0].horario, now) ? (
            <Text style={font.chico}>Pizzería Demo Roca abre {proximaApertura(LOCALES[0].horario, now)}.</Text>
          ) : null}
        </Tarjeta>
      </ScrollView>
    </Pantalla>
  );
}
