import { OnderdeelSlot } from "../../onderdeel-slot";

export const metadata = { title: "Registraties" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OnderdeelSlot inBeheer tegel="registraties">{children}</OnderdeelSlot>;
}
