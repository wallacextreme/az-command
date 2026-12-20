import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Bike,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  LayoutDashboard,
  MessageCircle,
  Minus,
  Moon,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  X,
  type IconNode,
} from 'lucide';

export const ICONS = {
  dashboard: LayoutDashboard,
  clients: Building2,
  operations: ClipboardList,
  huddle: Users,
  cash: Wallet,
  settings: Settings,
  plus: Plus,
  close: X,
  filter: Filter,
  sliders: SlidersHorizontal,
  search: Search,
  sun: Sun,
  moon: Moon,
  wifi: Wifi,
  wifiOff: WifiOff,
  download: Download,
  upload: Upload,
  csv: FileSpreadsheet,
  database: Database,
  trash: Trash2,
  refresh: RefreshCw,
  reset: RotateCcw,
  copy: Copy,
  check: Check,
  checkCircle: CheckCircle2,
  alert: AlertTriangle,
  clock: Clock,
  phone: PhoneCall,
  whatsapp: MessageCircle,
  bike: Bike,
  cart: ShoppingCart,
  fileText: FileText,
  target: Target,
  activity: Activity,
  calendar: Calendar,
  back: ArrowLeft,
  up: ArrowUpRight,
  down: ArrowDownRight,
  trendUp: TrendingUp,
  trendDown: TrendingDown,
  minus: Minus,
  smartphone: Smartphone,
} as const;

export type IconName = keyof typeof ICONS;

function renderIconNode(node: IconNode[number]): string {
  const [tag, attrs] = node;
  const attrStr = Object.entries(attrs)
    .map(([k, v]) => `${k}="${String(v)}"`)
    .join(' ');
  return `<${tag} ${attrStr}></${tag}>`;
}

export function icon(name: IconName, className = 'w-5 h-5'): string {
  const nodes = ICONS[name];
  const inner = nodes.map(renderIconNode).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 ${className}" aria-hidden="true">${inner}</svg>`;
}
