"use client";

import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";

export const staffAuthClient = createAuthClient({
  basePath: "/api/staff/auth",
  plugins: [twoFactorClient()],
});
