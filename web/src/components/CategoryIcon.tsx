import {
  BarChart3,
  Briefcase,
  Calculator,
  ClipboardList,
  Clock,
  CreditCard,
  Factory,
  GitBranch,
  HardDrive,
  Headphones,
  Kanban,
  Key,
  Layers,
  Mail,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Monitor,
  Package,
  Palette,
  Receipt,
  Share2,
  Shield,
  ShieldCheck,
  ShoppingCart,
  UserCheck,
  Users,
  Video,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** Category `icon` keys from the API (lucide names) mapped to imported icons. */
const ICONS: Record<string, LucideIcon> = {
  "bar-chart-3": BarChart3,
  briefcase: Briefcase,
  calculator: Calculator,
  "clipboard-list": ClipboardList,
  clock: Clock,
  "credit-card": CreditCard,
  factory: Factory,
  "git-branch": GitBranch,
  "hard-drive": HardDrive,
  headphones: Headphones,
  kanban: Kanban,
  key: Key,
  mail: Mail,
  megaphone: Megaphone,
  "message-circle": MessageCircle,
  "message-square": MessageSquare,
  monitor: Monitor,
  package: Package,
  palette: Palette,
  receipt: Receipt,
  "share-2": Share2,
  shield: Shield,
  "shield-check": ShieldCheck,
  "shopping-cart": ShoppingCart,
  "user-check": UserCheck,
  users: Users,
  video: Video,
  wallet: Wallet,
  wrench: Wrench,
};

export interface CategoryIconProps {
  /** API icon key; unknown or missing keys draw a neutral layers glyph. */
  icon?: string | null;
  size?: number;
  className?: string;
}

export function CategoryIcon({ icon, size = 18, className = "" }: CategoryIconProps) {
  const Icon = (icon && ICONS[icon]) || Layers;
  return <Icon size={size} strokeWidth={1.6} aria-hidden="true" className={`category-icon ${className}`.trim()} />;
}
