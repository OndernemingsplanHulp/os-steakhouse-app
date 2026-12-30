import {
  Banknote,
  BookOpen,
  ChefHat,
  Clock,
  ConciergeBell,
  Info,
  ListChecks,
  MessagesSquare,
  Monitor,
  Package,
  ShieldCheck,
  SprayCan,
  Store,
  UserRound,
  Users,
  Wine,
  type LucideIcon,
} from "lucide-react";
import type { HoofdstukIcoon as Naam } from "@/modules/handboek/iconen";

const ICONEN: Record<Naam, LucideIcon> = {
  boek: BookOpen,
  keuken: ChefHat,
  bediening: ConciergeBell,
  bar: Wine,
  schoonmaak: SprayCan,
  veiligheid: ShieldCheck,
  personeel: Users,
  klok: Clock,
  lijst: ListChecks,
  info: Info,
  rol: UserRound,
  systemen: Monitor,
  locatie: Store,
  gast: MessagesSquare,
  voorraad: Package,
  geld: Banknote,
};

export function HoofdstukIcoon({ naam, className }: { naam: string; className?: string }) {
  const Icoon = ICONEN[naam as Naam] ?? BookOpen;
  return <Icoon aria-hidden className={className} strokeWidth={1.75} />;
}
