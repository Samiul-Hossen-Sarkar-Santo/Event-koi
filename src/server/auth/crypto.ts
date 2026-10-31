import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import bcrypt from "bcryptjs";

/**
 * Passwords are hashed with scrypt (built into Node.js, native and memory-hard).
 * It is several times faster to compute than pure-JavaScript bcrypt at a similar
 * security level, which keeps sign-in and sign-up snappy. Older bcrypt hashes
 * ("$2a$/$2b$...") still verify, so existing accounts keep working.
 */
const SCRYPT = { N: 1 << 15, r: 8, p: 1, keylen: 64 } as const;
const MAXMEM = 128 * SCRYPT.N * SCRYPT.r * 2;

function scrypt(password: string, salt: Buffer, keylen: number, opts: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => scryptCb(password, salt, keylen, opts, (err, key) => (err ? reject(err) : resolve(key))));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize("NFKC"), salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: MAXMEM });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (stored.startsWith("scrypt$")) {
    const [, n, r, p, saltB64, keyB64] = stored.split("$");
    const expected = Buffer.from(keyB64, "base64");
    const N = Number(n);
    const key = await scrypt(password.normalize("NFKC"), Buffer.from(saltB64, "base64"), expected.length, {
      N,
      r: Number(r),
      p: Number(p),
      maxmem: 128 * N * Number(r) * 2,
    });
    return key.length === expected.length && timingSafeEqual(key, expected);
  }
  if (stored.startsWith("$2")) return bcrypt.compare(password, stored);
  return false;
}

let dummyHash: Promise<string> | null = null;
/** A real hash used to keep login timing similar when the email does not exist. */
export function getDummyHash(): Promise<string> {
  if (!dummyHash) dummyHash = hashPassword("timing-equalizer-not-a-password");
  return dummyHash;
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
