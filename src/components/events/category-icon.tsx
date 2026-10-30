import {
  Bot,
  Briefcase,
  Calendar,
  Camera,
  CircleHelp,
  Code,
  FlaskConical,
  Gamepad2,
  Globe,
  GraduationCap,
  Lightbulb,
  Medal,
  Mic,
  Music,
  Palette,
  Presentation,
  Terminal,
  Trophy,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  code: Code,
  terminal: Terminal,
  briefcase: Briefcase,
  "help-circle": CircleHelp,
  medal: Medal,
  flask: FlaskConical,
  mic: Mic,
  bot: Bot,
  wrench: Wrench,
  presentation: Presentation,
  users: Users,
  music: Music,
  trophy: Trophy,
  "graduation-cap": GraduationCap,
  camera: Camera,
  globe: Globe,
  gamepad: Gamepad2,
  palette: Palette,
  lightbulb: Lightbulb,
  calendar: Calendar,
};

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon] ?? Calendar;
  return <Icon className={className} aria-hidden />;
}
