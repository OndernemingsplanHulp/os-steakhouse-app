"use client";
import { Button } from "@/kern/ui/button";

export function PrintKnop() {
  return (
    <Button type="button" onClick={() => window.print()}>
      Printen
    </Button>
  );
}
