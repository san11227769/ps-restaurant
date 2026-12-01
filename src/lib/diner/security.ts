import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET must be configured for diner access.");
  return secret;
}

export function hashDinerAccessCode(code: string) {
  return createHmac("sha256", getSecret()).update(code).digest("hex");
}

export function verifyDinerAccessCode(code: string, expectedHash: string) {
  const actual = Buffer.from(hashDinerAccessCode(code), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function hashTableQrToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
