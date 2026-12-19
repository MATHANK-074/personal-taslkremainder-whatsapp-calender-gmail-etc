import crypto from "crypto";

const PREFIX = "enc:v1:";

function getKey() {
    const raw = process.env.TOKEN_ENCRYPTION_KEY || process.env.JWT_SECRET;
    if (!raw) {
        throw new Error("TOKEN_ENCRYPTION_KEY_MISSING");
    }
    return crypto.createHash("sha256").update(raw).digest();
}

export function encryptSecret(value) {
    if (!value) return value;
    if (String(value).startsWith(PREFIX)) return value;

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${PREFIX}${iv.toString("base64url")}.${tag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

export function decryptSecret(value) {
    if (!value || !String(value).startsWith(PREFIX)) return value;

    const encoded = String(value).slice(PREFIX.length).split(".");
    if (encoded.length !== 3) throw new Error("INVALID_ENCRYPTED_SECRET");

    const [ivEncoded, tagEncoded, ciphertextEncoded] = encoded;
    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        getKey(),
        Buffer.from(ivEncoded, "base64url")
    );
    decipher.setAuthTag(Buffer.from(tagEncoded, "base64url"));
    return Buffer.concat([
        decipher.update(Buffer.from(ciphertextEncoded, "base64url")),
        decipher.final(),
    ]).toString("utf8");
}

export function isEncryptedSecret(value) {
    return Boolean(value && String(value).startsWith(PREFIX));
}
