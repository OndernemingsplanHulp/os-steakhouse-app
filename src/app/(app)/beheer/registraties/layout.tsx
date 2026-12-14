import { OnderdeelSlot } from "../../onderdeel-slot";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OnderdeelSlot tegel="registraties">{children}</OnderdeelSlot>;
}
