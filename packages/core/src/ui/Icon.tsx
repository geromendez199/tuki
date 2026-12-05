import type { LucideIcon } from 'lucide-react-native';
import { useTema } from './tema';

import CircleDot from 'lucide-react-native/icons/circle-dot';
import Trophy from 'lucide-react-native/icons/trophy';
import Volleyball from 'lucide-react-native/icons/volleyball';
import Car from 'lucide-react-native/icons/car';
import Clock from 'lucide-react-native/icons/clock';
import CalendarCheck from 'lucide-react-native/icons/calendar-check';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Ticket from 'lucide-react-native/icons/ticket';
import House from 'lucide-react-native/icons/house';
import Receipt from 'lucide-react-native/icons/receipt';
import CircleQuestionMark from 'lucide-react-native/icons/circle-help';
import Search from 'lucide-react-native/icons/search';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import X from 'lucide-react-native/icons/x';
import Plus from 'lucide-react-native/icons/plus';
import Minus from 'lucide-react-native/icons/minus';
import Check from 'lucide-react-native/icons/check';
import MapPin from 'lucide-react-native/icons/map-pin';
import Pencil from 'lucide-react-native/icons/pencil';
import Copy from 'lucide-react-native/icons/copy';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Phone from 'lucide-react-native/icons/phone';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Globe from 'lucide-react-native/icons/globe';
import Heart from 'lucide-react-native/icons/heart';
import Share2 from 'lucide-react-native/icons/share-2';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Banknote from 'lucide-react-native/icons/banknote';
import Wallet from 'lucide-react-native/icons/wallet';
import Info from 'lucide-react-native/icons/info';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import KeyRound from 'lucide-react-native/icons/key-round';
import UserRound from 'lucide-react-native/icons/user-round';
import Undo2 from 'lucide-react-native/icons/undo-2';
import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import Flag from 'lucide-react-native/icons/flag';
import Headset from 'lucide-react-native/icons/headset';
import Map from 'lucide-react-native/icons/map';
import Megaphone from 'lucide-react-native/icons/megaphone';
import Settings from 'lucide-react-native/icons/settings';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Tag from 'lucide-react-native/icons/tag';
import Webhook from 'lucide-react-native/icons/webhook';
import Star from 'lucide-react-native/icons/star';
import Bell from 'lucide-react-native/icons/bell';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import PackageCheck from 'lucide-react-native/icons/package-check';

// Íconos Lucide con nombres semánticos de Tuki. Un solo lugar para cambiar la familia o el trazo.
// Sin emojis: toda la iconografía sale de este archivo.
export type IconName =
  | 'futbol' | 'padel' | 'tenis' | 'basquet' | 'auto' | 'servicio' | 'turno' | 'calendario' | 'torneo' | 'ticket' | 'inicio' | 'actividad' | 'ayuda' | 'buscar' | 'volver' | 'cerrar' | 'mas' | 'menos' | 'check' | 'lugar' | 'nota' | 'copiar' | 'reiniciar' | 'reloj' | 'telefono' | 'whatsapp' | 'web' | 'favorito' | 'compartir' | 'flecha' | 'reclamo' | 'pago' | 'billetera' | 'alerta' | 'info' | 'ok' | 'sinConexion' | 'llave' | 'persona' | 'deshacer' | 'ordenar' | 'bandera' | 'soporte' | 'mapa' | 'megafono' | 'ajustes' | 'controles' | 'tarifa' | 'enlaces' | 'estrella' | 'estrellaLlena' | 'campana' | 'sello' | 'paquete';

const LUCIDE: Record<IconName, LucideIcon> = {
  futbol: CircleDot,
  padel: Trophy,
  tenis: Volleyball,
  basquet: CircleDot,
  auto: Car,
  servicio: Clock,
  turno: CalendarCheck,
  calendario: CalendarDays,
  torneo: Trophy,
  ticket: Ticket,
  inicio: House,
  actividad: Receipt,
  ayuda: CircleQuestionMark,
  buscar: Search,
  volver: ChevronLeft,
  cerrar: X,
  mas: Plus,
  menos: Minus,
  check: Check,
  lugar: MapPin,
  nota: Pencil,
  copiar: Copy,
  reiniciar: RotateCcw,
  reloj: Clock,
  telefono: Phone,
  whatsapp: MessageCircle,
  web: Globe,
  favorito: Heart,
  compartir: Share2,
  flecha: ChevronRight,
  reclamo: TriangleAlert,
  pago: Banknote,
  billetera: Wallet,
  alerta: TriangleAlert,
  info: Info,
  ok: CircleCheck,
  sinConexion: WifiOff,
  llave: KeyRound,
  persona: UserRound,
  deshacer: Undo2,
  ordenar: ArrowUpDown,
  bandera: Flag,
  soporte: Headset,
  mapa: Map,
  megafono: Megaphone,
  ajustes: Settings,
  controles: SlidersHorizontal,
  tarifa: Tag,
  enlaces: Webhook,
  estrella: Star,
  estrellaLlena: Star,
  campana: Bell,
  sello: ShieldCheck,
  paquete: PackageCheck,
};

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  relleno?: string;
}

export function Icon({ name, size = 24, color, relleno }: Props) {
  const { c } = useTema();
  const Componente = LUCIDE[name];
  const trazo = color ?? c.texto;
  return <Componente size={size} color={trazo} strokeWidth={1.85} fill={relleno ?? (name === 'estrellaLlena' ? trazo : 'none')} />;
}
