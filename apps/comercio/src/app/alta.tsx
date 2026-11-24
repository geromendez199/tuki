import React, { useState } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { Icon } from '@tuki/core/src/ui/Icon';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { tactil } from '@tuki/core/src/ui/tactil';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useSolicitarAlta } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { ZONAS } from '@tuki/core/src/domain/catalog';
import { METODOS_TITULARIDAD, documentosRequeridos, pasosAlta, validarAlta, type FormularioAlta } from '@tuki/core/src/domain/alta';
import { CATEGORIAS, categoriaDeRubro } from '@tuki/core/src/domain/rubros';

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
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const barra = <BarraSuperior titulo="Dar de alta un comercio" onVolver={volver} />;
  return (
    <PuertaSesion barra={barra} que="esta sección">
      <Formulario />
    </PuertaSesion>
  );
}

function Formulario() {
  const router = useRouter();
  const solicitar = useSolicitarAlta();
  const [f, setF] = useState<FormularioAlta>(VACIO);
  const [intentado, setIntentado] = useState(false);
  const errores = validarAlta(f);
  const err = (k: keyof FormularioAlta) => (intentado ? errores[k] ?? null : null);
  const set = (p: Partial<FormularioAlta>) => setF((x) => ({ ...x, ...p }));
  // Primero la categoría y después la subcategoría: son 75 rubros y no entran en una sola fila de chips.
  const [categoriaId, setCategoriaId] = useState<string | null>(() => categoriaDeRubro(VACIO.rubro)?.id ?? null);
  const categoriaElegida = CATEGORIAS.find((c) => c.id === categoriaId) ?? null;
  const subcategoriaElegida = categoriaElegida?.subcategorias.find((x) => x.nombre === f.rubro) ?? null;
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (solicitar.isSuccess) {
    const s = solicitar.data;
    return (
      <Pantalla barra={<BarraSuperior titulo={`Solicitud ${s.codigo}`} onVolver={volver} />} pie={<Pie><Boton texto="Listo" ancho onPress={volver} /></Pie>}>
        <View style={{ paddingTop: espacio[6], gap: espacio[3] }}>
          <Texto variante="display">Recibimos tu solicitud</Texto>
          <Texto variante="cuerpo" tono="secundario">
            {s.nombreComercial} todavía no vende en Tuki. Lo habilitamos cuando verifiquemos quién es el titular.
          </Texto>
        </View>
        <Seccion titulo="Qué sigue">
          <Grupo>
            {pasosAlta(s.estado).map((p) => (
              <Fila key={p.texto} icono={p.hecho ? 'ok' : 'reloj'} titulo={p.texto} />
            ))}
          </Grupo>
        </Seccion>
        <Seccion titulo="Documentación que te vamos a pedir">
          {documentosRequeridos(s.metodo).map((d) => (
            <Texto key={d} variante="cuerpo">
              {d}
            </Texto>
          ))}
          <Texto variante="nota" tono="terciario">
            Te contactamos para recibirla. La carga de archivos desde la app todavía no está disponible.
          </Texto>
        </Seccion>
      </Pantalla>
    );
  }

  const enviar = () => {
    setIntentado(true);
    if (Object.keys(errores).length > 0) {
      tactil.error();
      return;
    }
    solicitar.mutate(f, { onSuccess: () => tactil.exito(), onError: () => tactil.error() });
  };

  return (
    <Pantalla
      barra={<BarraSuperior titulo="Dar de alta un comercio" onVolver={volver} />}
      pie={
        <Pie>
          {solicitar.isError ? <Aviso tono="error" texto={mensajeDeError(solicitar.error)} /> : null}
          {intentado && Object.keys(errores).length > 0 ? <Aviso tono="error" texto="Revisá los campos marcados." /> : null}
          <Boton texto="Enviar solicitud" ancho cargando={solicitar.isPending} onPress={enviar} />
        </Pie>
      }
    >
      <View style={{ paddingTop: espacio[5] }}>
        <Texto variante="cuerpo" tono="secundario">
          Para locales que hoy atienden por mostrador o teléfono. Antes de vender verificamos la titularidad; nada se publica hasta entonces.
        </Texto>
      </View>

      <Seccion titulo="Tu comercio">
        <Campo etiqueta="Nombre comercial" valor={f.nombreComercial} onCambio={(t) => set({ nombreComercial: t })} maxLength={80} error={err('nombreComercial')} />
        <Texto variante="etiqueta">Rubro</Texto>
        <GrupoChips etiqueta="Categoría del rubro">
          {CATEGORIAS.map((c) => (
            <Chip
              key={c.id}
              texto={c.nombre}
              seleccionado={categoriaId === c.id}
              onPress={() => {
                setCategoriaId(c.id);
                if (categoriaDeRubro(f.rubro)?.id !== c.id) set({ rubro: '' });
              }}
            />
          ))}
        </GrupoChips>
        {categoriaElegida ? (
          <GrupoChips etiqueta={`Subcategoría de ${categoriaElegida.nombre}`}>
            {categoriaElegida.subcategorias.map((x) => (
              <Chip key={x.nombre} texto={x.nombre} seleccionado={f.rubro === x.nombre} onPress={() => set({ rubro: x.nombre })} />
            ))}
          </GrupoChips>
        ) : null}
        {subcategoriaElegida ? (
          <Texto variante="nota" tono="secundario">
            Por ejemplo: {subcategoriaElegida.ejemplos}.
          </Texto>
        ) : null}
        {err('rubro') ? <Aviso tono="error" texto={err('rubro')!} /> : null}
        <Texto variante="etiqueta">Barrio</Texto>
        <GrupoChips etiqueta="Barrio">
          {ZONAS.map((z) => (
            <Chip key={z} texto={z} seleccionado={f.barrio === z} onPress={() => set({ barrio: z })} />
          ))}
        </GrupoChips>
        {err('barrio') ? <Aviso tono="error" texto={err('barrio')!} /> : null}
        <Campo etiqueta="Calle y altura" valor={f.direccion} onCambio={(t) => set({ direccion: t })} maxLength={120} error={err('direccion')} autoComplete="street-address" />
        <Campo etiqueta="Referencia (opcional)" valor={f.referencia} onCambio={(t) => set({ referencia: t })} maxLength={120} />
        <Campo
          etiqueta="Días y horarios de atención"
          valor={f.horarioTexto}
          onCambio={(t) => set({ horarioTexto: t })}
          placeholder="Ej.: lunes a sábado de 8 a 13 y de 17 a 21"
          multilinea
          maxLength={200}
          error={err('horarioTexto')}
        />
      </Seccion>

      <Seccion titulo="¿Cómo verificamos que sos el titular?">
        {METODOS_TITULARIDAD.map((m) => (
          <OpcionMetodo key={m.id} titulo={m.titulo} detalle={m.detalle} seleccionada={f.metodo === m.id} onPress={() => set({ metodo: m.id })} />
        ))}
        <Campo etiqueta="Nombre de quien figura como titular" valor={f.responsableNombre} onCambio={(t) => set({ responsableNombre: t })} maxLength={80} error={err('responsableNombre')} autoComplete="name" />
      </Seccion>
    </Pantalla>
  );
}

function OpcionMetodo({ titulo, detalle, seleccionada, onPress }: { titulo: string; detalle: string; seleccionada: boolean; onPress: () => void }) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <Pressable
      onPress={() => {
        tactil.seleccion();
        onPress();
      }}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      accessibilityRole="radio"
      accessibilityState={{ checked: seleccionada }}
      aria-checked={seleccionada}
      accessibilityLabel={`${titulo}. ${detalle}`}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          gap: espacio[3],
          padding: espacio[4],
          borderRadius: radio.lg,
          borderWidth: seleccionada ? 2 : 1,
          borderColor: seleccionada ? c.sobreMarcaSuave : c.linea,
          backgroundColor: seleccionada ? c.marcaSuave : c.superficie,
        },
        pressed && { opacity: 0.9 },
        foco && ({ outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' } as ViewStyle),
      ]}
    >
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: seleccionada ? c.sobreMarcaSuave : c.lineaFuerte, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        {seleccionada ? <Icon name="check" size={14} color={c.sobreMarcaSuave} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="enfasis">{titulo}</Texto>
        <Texto variante="nota" tono="secundario">
          {detalle}
        </Texto>
      </View>
    </Pressable>
  );
}
