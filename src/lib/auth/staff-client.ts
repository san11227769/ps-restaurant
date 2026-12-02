"use client";

import { createAuthClient } from "better-auth/react";

export const staffAuthClient = createAuthClient({
  basePath: "/api/staff/auth",
});
