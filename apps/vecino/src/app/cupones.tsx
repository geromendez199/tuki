// Mis cupones: los que podés usar hoy (los de Tuki visibles y los que te dimos a vos) y los que ya usaste.
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { compartir } from '@tuki/core/src/ui/compartir';
import { useMisCupones } from '@tuki/core/src/backend/consultas';
import { condicionesTexto, descuentoTexto, vigenciaTexto, type CuponDisponible } from '@tuki/core/src/domain/cupones';
import { formatPesos } from '@tuki/core/src/domain/money';
import { formatFecha } from '@tuki/core/src/domain/clock';

export default function Cupones() {
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/cuenta'));
  return (
    <PuertaSesion que="tus cupones" barra={<BarraSuperior titulo="Mis cupones" onVolver={volver} />}>
      <Contenido onVolver={volver} />
    </PuertaSesion>
  );
}

function Contenido({ onVolver }: { onVolver: () => void }) {
  const q = useMisCupones();
  return (
    <Pantalla barra={<BarraSuperior titulo="Mis cupones" onVolver={onVolver} />} refrescando={q.isRefetching} onRefrescar={() => q.refetch()}>
      {q.isLoading ? <EstadoCarga etiqueta="Cargando tus cupones" /> : null}
      {q.error && !q.data ? <EstadoError error={q.error} onReintentar={() => q.refetch()} /> : null}
      {q.data && !q.data.activo ? <EstadoVacio icono="info" titulo="Los cupones están en pausa" texto="Por ahora no se pueden usar cupones. Vuelven a estar disponibles cuando los reactivemos." /> : null}
      {q.data?.activo ? (
        <>
          <Seccion titulo="Para usar">
            {q.data.disponibles.length === 0 ? (
              <EstadoVacio icono="tarifa" titulo="No tenés cupones ahora" texto="Si tenés un código, lo escribís en el carrito. Cuando haya promociones nuevas, las ves acá." />
            ) : (
              <View style={{ gap: espacio[3] }}>
                {q.data.disponibles.map((c) => <Tarjeta key={c.codigo} cupon={c} />)}
              </View>
            )}
          </Seccion>
          {q.data.usados.length > 0 ? (
            <Seccion titulo="Ya usados">
              <Grupo>
                {q.data.usados.map((u) => (
                  <Fila key={`${u.pedido}-${u.codigo}`} icono="ok" titulo={`${u.nombre} · ${u.codigo}`} detalle={`Ahorraste ${formatPesos(u.descuento_centavos)} · ${u.pedido} · ${formatFecha(new Date(u.fecha))}`} />
                ))}
              </Grupo>
            </Seccion>
          ) : null}
        </>
      ) : null}
    </Pantalla>
  );
}

function Tarjeta({ cupon: c }: { cupon: CuponDisponible }) {
  const router = useRouter();
  const { c: t } = useTema();
  const [aviso, setAviso] = useState<string | null>(null);
  const condiciones = condicionesTexto(c);
  return (
    <View style={{ borderWidth: 1, borderColor: t.lineaFuerte, borderRadius: radio.lg, padding: espacio[4], gap: espacio[2], backgroundColor: t.superficie }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: espacio[2] }}>
        <Texto variante="titulo" style={{ flex: 1 }}>{c.nombre}</Texto>
        {c.personal ? <Insignia texto="Para vos" tono="marca" /> : null}
      </View>
      <Texto variante="enfasis">{descuentoTexto(c)}</Texto>
      {condiciones.map((x) => <Texto key={x} variante="nota" tono="secundario">{x}</Texto>)}
      <Texto variante="nota" tono={c.vale_ahora ? 'terciario' : 'alerta'}>{c.vale_ahora ? vigenciaTexto(c.hasta) : 'Hoy no vale, mirá los días y horarios'}</Texto>
      <Texto variante="etiqueta" tabular accessibilityLabel={`Código ${c.codigo.split('').join(' ')}`}>Código {c.codigo}</Texto>
      {aviso ? <Aviso tono="ok" texto={aviso} /> : null}
      <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
        <Boton texto="Usar en mi pedido" deshabilitado={!c.vale_ahora} onPress={() => router.push(`/carrito?cupon=${encodeURIComponent(c.codigo)}`)} />
        <Boton texto="Copiar código" variante="secundario" onPress={async () => setAviso((await compartir(c.codigo, null)) === 'copiado' ? 'Código copiado.' : null)} />
      </View>
    </View>
  );
}
