import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Tarjeta, Chip, Campo, Boton, Aviso, Insignia, Fila } from '@tuki/core/src/ui/componentes';
import { Icon } from '@tuki/core/src/ui/Icon';
import { font, space, color } from '@tuki/core/src/ui/theme';
import { ZONAS } from '@tuki/core/src/domain/catalog';
import {
  METODOS_TITULARIDAD,
  RUBROS_ALTA,
  documentosRequeridos,
  validarAlta,
  type FormularioAlta,
  type MetodoTitularidad,
  type SolicitudAlta,
} from '@tuki/core/src/domain/alta';
import { useAltas } from '../comercio/altas';

const VACIO: FormularioAlta = {
  nombreComercial: '',
  rubro: '',
  barrio: '',
  direccion: '',
  referencia: '',
  horarioTexto: '',
  responsableNombre: '',
  metodo: 'constancia_inscripcion',
};

export default function Alta() {
  const router = useRouter();
  const { altas, enviar } = useAltas();
  const [f, setF] = useState<FormularioAlta>(VACIO);
  const [intentado, setIntentado] = useState(false);
  const [enviada, setEnviada] = useState<SolicitudAlta | null>(null);
  const errores = validarAlta(f);
  const hayErrores = Object.keys(errores).length > 0;
  const set = (patch: Partial<FormularioAlta>) => setF((prev) => ({ ...prev, ...patch }));

  if (enviada) {
    return (
      <Pantalla bordes={['top', 'bottom']}>
        <Encabezado titulo="Solicitud enviada" subtitulo={enviada.codigo} onVolver={() => router.back()} />
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }}>
          <Tarjeta>
            <Insignia texto={`Pendiente · ${enviada.codigo}`} tono="alerta" />
            <Text style={font.h2}>{enviada.nombreComercial}</Text>
            <Text style={font.chico}>Tu comercio todavía no vende en Tuki. Lo habilitamos cuando verificamos la titularidad.</Text>
          </Tarjeta>
          <Tarjeta>
            <Text style={font.h3}>Qué sigue</Text>
            {enviada.pasos.map((p) => (
              <View key={p.texto} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Icon name={p.hecho ? 'check' : 'reloj'} color={p.hecho ? color.ok : color.muted} size={20} />
                <Text style={font.texto}>{p.texto}</Text>
              </View>
            ))}
          </Tarjeta>
          <Tarjeta tono="atenuada">
            <Text style={font.h3}>Documentación que vamos a pedir</Text>
            {documentosRequeridos(enviada.metodo).map((d) => (
              <Text key={d} style={font.texto}>• {d}</Text>
            ))}
            <Text style={font.micro}>La carga de archivos se habilita con el servidor. Por ahora guardamos la solicitud en este dispositivo.</Text>
          </Tarjeta>
          <Boton texto="Volver a la cola" variante="secundario" ancho onPress={() => router.back()} />
        </ScrollView>
      </Pantalla>
    );
  }

  return (
    <Pantalla bordes={['top', 'bottom']}>
      <Encabezado titulo="Dar de alta mi comercio" subtitulo="Para locales que hoy atienden por mostrador" onVolver={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.lg }} keyboardShouldPersistTaps="handled">
        <Aviso texto="Antes de vender verificamos quién es el titular. Tus datos no se publican hasta esa verificación." />

        <Text style={font.h3}>1 · Tu comercio</Text>
        <Campo etiqueta="Nombre comercial" valor={f.nombreComercial} onChangeText={(t) => set({ nombreComercial: t })} placeholder="Ej.: Almacén Demo Norte" />
        {intentado && errores.nombreComercial ? <Text style={[font.chico, { color: color.danger }]}>{errores.nombreComercial}</Text> : null}

        <Text style={font.micro}>Rubro</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {RUBROS_ALTA.map((r) => (
            <Chip key={r} texto={r} seleccionado={f.rubro === r} onPress={() => set({ rubro: r })} />
          ))}
        </View>
        {intentado && errores.rubro ? <Text style={[font.chico, { color: color.danger }]}>{errores.rubro}</Text> : null}

        <Text style={font.micro}>Barrio</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {ZONAS.map((z) => (
            <Chip key={z} texto={z} seleccionado={f.barrio === z} onPress={() => set({ barrio: z })} />
          ))}
        </View>
        {intentado && errores.barrio ? <Text style={[font.chico, { color: color.danger }]}>{errores.barrio}</Text> : null}

        <Campo etiqueta="Calle y altura" valor={f.direccion} onChangeText={(t) => set({ direccion: t })} placeholder="Ej.: Calle Demo 100" />
        {intentado && errores.direccion ? <Text style={[font.chico, { color: color.danger }]}>{errores.direccion}</Text> : null}
        <Campo etiqueta="Referencia (opcional)" valor={f.referencia} onChangeText={(t) => set({ referencia: t })} placeholder="Piso, timbre o frente a…" />
        <Campo etiqueta="Días y horarios" valor={f.horarioTexto} onChangeText={(t) => set({ horarioTexto: t })} placeholder="Ej.: lunes a sábado de 8 a 20" multilinea />
        {intentado && errores.horarioTexto ? <Text style={[font.chico, { color: color.danger }]}>{errores.horarioTexto}</Text> : null}

        <Text style={font.h3}>2 · Titularidad</Text>
        {METODOS_TITULARIDAD.map((m) => (
          <Tarjeta
            key={m.id}
            onPress={() => set({ metodo: m.id as MetodoTitularidad })}
            etiqueta={m.titulo}
            estilo={f.metodo === m.id ? { borderColor: color.brand, borderWidth: 2 } : undefined}
          >
            <Text style={font.h3}>{m.titulo}</Text>
            <Text style={font.chico}>{m.detalle}</Text>
          </Tarjeta>
        ))}

        <Campo etiqueta="Nombre del responsable" valor={f.responsableNombre} onChangeText={(t) => set({ responsableNombre: t })} placeholder="Quien figura como titular" />
        {intentado && errores.responsableNombre ? <Text style={[font.chico, { color: color.danger }]}>{errores.responsableNombre}</Text> : null}

        <Tarjeta tono="atenuada">
          <Text style={font.h3}>Vamos a pedir</Text>
          {documentosRequeridos(f.metodo).map((d) => (
            <Fila key={d} izquierda={d} derecha="Pendiente" />
          ))}
        </Tarjeta>

        <Boton
          texto="Enviar solicitud"
          icono="check"
          ancho
          ayuda="Envía la solicitud de alta para verificación"
          onPress={() => {
            setIntentado(true);
            if (hayErrores) return;
            setEnviada(enviar(f));
          }}
        />
        <Text style={font.micro}>Solicitudes en este dispositivo: {altas.length}</Text>
      </ScrollView>
    </Pantalla>
  );
}
