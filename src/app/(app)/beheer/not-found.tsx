import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "../werkbalk";

/** 404 binnen Beheer: met de bovenbalk van Beheer. */
export default function NietGevondenInBeheer() {
  return (
    <>
      <Werkbalk app="/" terug="/beheer" />
      <NietGevonden />
    </>
  );
}
