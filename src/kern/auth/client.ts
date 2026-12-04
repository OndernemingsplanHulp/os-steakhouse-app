"use client";
import { twoFactorClient, usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [
    usernameClient(),
    // Doorsturen naar de codepagina gebeurt in het inlogformulier zelf.
    twoFactorClient(),
  ],
});
