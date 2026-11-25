// Equipo del comercio visto desde Atención: quiénes lo atienden y dar acceso (el primer código de encargado lo genera Tuki).
import { Aviso } from '@tuki/core/src/ui/Estados';
import { usePermisosAdmin } from '@tuki/core/src/backend/consultas';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { PanelEquipo } from '../../comercio/PanelEquipo';

export function EquipoAdmin({ local }: { local: { id: string } }) {
  const permisos = usePermisosAdmin().data;
  const puede = tienePermiso(permisos, 'merchants.approve');
  return (
    <>
      {!puede ? <Aviso texto="Podés ver el equipo, pero dar acceso lo hace quien aprueba comercios." /> : null}
      <PanelEquipo localId={local.id} modo="admin" puedeDarAcceso={puede} />
    </>
  );
}
