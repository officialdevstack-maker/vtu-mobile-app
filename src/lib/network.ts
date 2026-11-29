// src/lib/network.ts

export type NetworkOption = {
  id: string;
  name: string;
};

const NETWORK_PREFIXES = [
  { key: 'mtn', prefixes: ['07025', '07026', '0703', '0704', '0706', '0803', '0806', '0810', '0813', '0814', '0816', '0903', '0906', '0913', '0916'] },
  { key: 'airtel', prefixes: ['0701', '0708', '0802', '0808', '0812', '0901', '0902', '0904', '0907', '0912'] },
  { key: 'glo', prefixes: ['0805', '0807', '0811', '0815', '0905', '0915'] },
  { key: '9mobile', prefixes: ['0809', '0817', '0818', '0908', '0909'] },
] as const;

function normalizePhoneDigits(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('234') && digits.length >= 13) return `0${digits.slice(3)}`;
  return digits;
}

function networkMatchesName(name: string, key: string): boolean {
  const normalized = name.toLowerCase();
  if (key === '9mobile') return normalized.includes('9mobile') || normalized.includes('etisalat');
  return normalized.includes(key);
}

export function detectPhoneNetwork(
  input: string,
  networks: NetworkOption[],
): NetworkOption | null {
  const phone = normalizePhoneDigits(input);
  if (phone.length < 4) return null;

  for (const network of NETWORK_PREFIXES) {
    if (!network.prefixes.some((prefix) => phone.startsWith(prefix))) continue;
    return networks.find((item) => networkMatchesName(item.name, network.key)) ?? null;
  }

  return null;
}

export function networkShortName(name: string): string {
  const normalized = name.toLowerCase();
  if (normalized.includes('mtn')) return 'MTN';
  if (normalized.includes('airtel')) return 'Airtel';
  if (normalized.includes('glo')) return 'Glo';
  if (normalized.includes('9mobile') || normalized.includes('etisalat')) return '9M';
  return name.trim().slice(0, 8);
}

export function networkColor(name: string): string {
  const normalized = name.toLowerCase();
  if (normalized.includes('mtn')) return '#F2B632';
  if (normalized.includes('airtel')) return '#C8432B';
  if (normalized.includes('glo')) return '#1E8E4F';
  if (normalized.includes('9mobile') || normalized.includes('etisalat')) return '#6B7A1F';
  return '#12343B';
}
