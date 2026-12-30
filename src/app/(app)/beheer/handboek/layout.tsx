import { OnderdeelSlot } from "../../onderdeel-slot";

export const metadata = { title: "Handboek" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OnderdeelSlot inBeheer tegel="handboek">{children}</OnderdeelSlot>;
}
