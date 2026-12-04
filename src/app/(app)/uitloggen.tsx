"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/kern/auth/client";
import { Button } from "@/kern/ui/button";

export function Uitloggen() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/inloggen");
        router.refresh();
      }}
    >
      Uitloggen
    </Button>
  );
}
