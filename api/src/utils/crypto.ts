const PBKDF2_ITERATIONS = 310_000;
const HASH_LENGTH_BITS = 256;
const HASH_FORMAT = "pbkdf2-sha256";

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function derivePasswordHash(
  password: string,
  salt: Uint8Array,
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    HASH_LENGTH_BITS,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length === 0) {
    throw new Error("Password must not be empty.");
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePasswordHash(password, salt);

  return [
    HASH_FORMAT,
    PBKDF2_ITERATIONS,
    toBase64(salt),
    toBase64(hash),
  ].join("$");
}

export async function verifyPassword(
  password: string,
  encodedHash: string,
): Promise<boolean> {
  const [format, iterations, encodedSalt, encodedDigest, extra] =
    encodedHash.split("$");
  if (
    format !== HASH_FORMAT ||
    iterations !== String(PBKDF2_ITERATIONS) ||
    !encodedSalt ||
    !encodedDigest ||
    extra !== undefined
  ) {
    return false;
  }

  let salt: Uint8Array;
  let expectedDigest: Uint8Array;
  try {
    salt = fromBase64(encodedSalt);
    expectedDigest = fromBase64(encodedDigest);
  } catch {
    return false;
  }
  if (salt.length !== 16 || expectedDigest.length !== HASH_LENGTH_BITS / 8) {
    return false;
  }

  const actualDigest = await derivePasswordHash(password, salt);
  let difference = 0;
  for (let index = 0; index < actualDigest.length; index += 1) {
    difference |= actualDigest[index] ^ expectedDigest[index];
  }
  return difference === 0;
}
