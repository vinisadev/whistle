import crypto from 'crypto';

const getKey = () => {
  const key = process.env.ENCRYPTION_KEY || '';
  // Expect 32-byte key provided as hex or base64
  if (!key) {
    throw new Error('ENCRYPTION_KEY is not set');
  }
  if (/^[0-9a-fA-F]{64}$/.test(key)) {
    return Buffer.from(key, 'hex'); // 32 bytes hex
  }
  const b64 = Buffer.from(key, 'base64');
  if (b64.length === 32) return b64;
  throw new Error('ENCRYPTION_KEY must be 32 bytes (hex-64 or base64-32)');
};

export function encryptSecret(plainText: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const cipherText = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${cipherText.toString('base64')}:${tag.toString('base64')}`;
}

export function decryptSecret(payload: string): string {
  const key = getKey();
  const [ivB64, dataB64, tagB64] = payload.split(':');
  const iv = Buffer.from(ivB64, 'base64');
  const data = Buffer.from(dataB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(data), decipher.final()]);
  return plain.toString('utf8');
}


