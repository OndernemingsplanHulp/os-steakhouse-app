import type { ComponentProps } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/kern/ui/button";

/** "… toevoegen": knop met rand en plus, overal hetzelfde. */
export function ToevoegKnop({ children, ...props }: Omit<ComponentProps<typeof Button>, "variant">) {
  return (
    <Button type="button" variant="outline" {...props}>
      <Plus aria-hidden className="size-5" />
      {children}
    </Button>
  );
}
