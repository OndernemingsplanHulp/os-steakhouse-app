import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "./werkbalk";

/** 404 binnen de app: met werkbalk, zodat terug en uitloggen bereikbaar blijven. */
export default function NietGevondenPagina() {
  return (
    <>
      <Werkbalk terug="/" />
      <NietGevonden />
    </>
  );
}
