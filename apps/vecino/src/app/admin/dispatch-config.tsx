import { MODULOS } from '../../admin/modulos';
import { ModuloPronto } from '../../admin/ModuloPronto';
export default function Pantalla() {
  return <ModuloPronto modulo={MODULOS.find((m) => m.id === 'dispatch-config')!} />;
}
