import { OnderdeelSlot } from "../../onderdeel-slot";

export const metadata = { title: "Taken & checklists" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OnderdeelSlot inBeheer tegel="taken">{children}</OnderdeelSlot>;
}
