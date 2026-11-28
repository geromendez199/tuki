import ShoppingBag from 'lucide-react-native/icons/shopping-bag';
import UtensilsCrossed from 'lucide-react-native/icons/utensils-crossed';
import Camera from 'lucide-react-native/icons/camera';
import ShoppingBasket from 'lucide-react-native/icons/shopping-basket';
import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import Scissors from 'lucide-react-native/icons/scissors';
import Shirt from 'lucide-react-native/icons/shirt';
import Sofa from 'lucide-react-native/icons/sofa';
import Car from 'lucide-react-native/icons/car';
import Smartphone from 'lucide-react-native/icons/smartphone';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import Briefcase from 'lucide-react-native/icons/briefcase';
import Ticket from 'lucide-react-native/icons/ticket';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Gem from 'lucide-react-native/icons/gem';
import Pill from 'lucide-react-native/icons/pill';
import PawPrint from 'lucide-react-native/icons/paw-print';
// Importación por ícono: Metro no descarta código sin usar, y el índice de Lucide suma ~1.500 íconos al bundle.
import Bell from 'lucide-react-native/icons/bell';
import Banknote from 'lucide-react-native/icons/banknote';
import Bike from 'lucide-react-native/icons/bike';
import Check from 'lucide-react-native/icons/check';
import ChefHat from 'lucide-react-native/icons/chef-hat';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark';
import Clock from 'lucide-react-native/icons/clock';
import Star from 'lucide-react-native/icons/star';
import Globe from 'lucide-react-native/icons/globe';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Phone from 'lucide-react-native/icons/phone';
import Copy from 'lucide-react-native/icons/copy';
import House from 'lucide-react-native/icons/house';
import Info from 'lucide-react-native/icons/info';
import KeyRound from 'lucide-react-native/icons/key-round';
import MapPin from 'lucide-react-native/icons/map-pin';
import Minus from 'lucide-react-native/icons/minus';
import PackageCheck from 'lucide-react-native/icons/package-check';
import Pencil from 'lucide-react-native/icons/pencil';
import Pizza from 'lucide-react-native/icons/pizza';
import Plus from 'lucide-react-native/icons/plus';
import Receipt from 'lucide-react-native/icons/receipt';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Search from 'lucide-react-native/icons/search';
import Store from 'lucide-react-native/icons/store';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Undo2 from 'lucide-react-native/icons/undo-2';
import UserRound from 'lucide-react-native/icons/user-round';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import Wrench from 'lucide-react-native/icons/wrench';
import Heart from 'lucide-react-native/icons/heart';
import Share2 from 'lucide-react-native/icons/share-2';
import X from 'lucide-react-native/icons/x';
import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import Flag from 'lucide-react-native/icons/flag';
import Headset from 'lucide-react-native/icons/headset';
import Map from 'lucide-react-native/icons/map';
import Megaphone from 'lucide-react-native/icons/megaphone';
import Settings from 'lucide-react-native/icons/settings';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Tag from 'lucide-react-native/icons/tag';
import Wallet from 'lucide-react-native/icons/wallet';
import Webhook from 'lucide-react-native/icons/webhook';
import type { LucideIcon } from 'lucide-react-native';
import { useTema } from './tema';

// Íconos Lucide con nombres semánticos de Tuki. Un solo lugar para cambiar la familia o el trazo.
export type IconName =
  | 'mascota' | 'farmacia' | 'joya' | 'deporte'
  | 'carrito' | 'cubiertos' | 'camara' | 'almacen' | 'salud' | 'estetica' | 'ropa' | 'hogar' | 'auto' | 'tecnologia' | 'educacion' | 'profesional' | 'eventos'
  | 'inicio' | 'actividad' | 'ayuda' | 'buscar' | 'comida' | 'tienda' | 'servicio'
  | 'volver' | 'cerrar' | 'mas' | 'menos' | 'check' | 'lugar' | 'nota' | 'copiar'
  | 'reiniciar' | 'reloj' | 'flecha' | 'reclamo' | 'cocina' | 'reparto' | 'retiro'
  | 'pago' | 'alerta' | 'info' | 'ok' | 'sinConexion' | 'llave' | 'persona' | 'deshacer'
  | 'telefono' | 'whatsapp' | 'web' | 'favorito' | 'compartir'
  | 'ordenar' | 'bandera' | 'soporte' | 'mapa' | 'megafono' | 'ajustes' | 'controles' | 'tarifa' | 'billetera' | 'enlaces' | 'estrella' | 'estrellaLlena' | 'campana';

const LUCIDE: Record<IconName, LucideIcon> = {
  mascota: PawPrint,
  farmacia: Pill,
  joya: Gem,
  deporte: Dumbbell,
  carrito: ShoppingBag,
  cubiertos: UtensilsCrossed,
  camara: Camera,
  almacen: ShoppingBasket,
  salud: HeartPulse,
  estetica: Scissors,
  ropa: Shirt,
  hogar: Sofa,
  auto: Car,
  tecnologia: Smartphone,
  educacion: GraduationCap,
  profesional: Briefcase,
  eventos: Ticket,
  inicio: House,
  actividad: Receipt,
  ayuda: CircleQuestionMark,
  buscar: Search,
  comida: Pizza,
  tienda: Store,
  servicio: Wrench,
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
  cocina: ChefHat,
  reparto: Bike,
  retiro: PackageCheck,
  pago: Banknote,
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
  billetera: Wallet,
  enlaces: Webhook,
  estrella: Star,
  estrellaLlena: Star,
  campana: Bell,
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
