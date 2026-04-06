import Papa from 'papaparse';
import type {
  CsvFormat,
  DiffGroup,
  DiffItem,
  DiffStatus,
  MergeGroup,
  MergeStrategy,
  ParsedCsvResult,
  PasswordEntry,
  ReusedPasswordGroup,
} from './password-types';

const RISK_SUBDOMAINS = [
  'dev',
  'uat',
  'test',
  'staging',
  'admin',
  'prod',
  'production',
  'api',
  'internal',
  'sandbox',
  'demo',
  'beta',
  'alpha',
];

const CLOUD_PROVIDERS = [
  'aws.amazon.com',
  'console.aws.amazon.com',
  'portal.azure.com',
  'console.cloud.google.com',
  'cloud.digitalocean.com',
];

function buildEntryId() {
  return crypto.randomUUID();
}

function detectFormat(headers: string[]): CsvFormat {
  const normalized = new Set(headers.map((header) => header.toLowerCase().trim()));

  if (
    normalized.has('login_uri') ||
    normalized.has('login_username') ||
    normalized.has('login_password')
  ) {
    return 'BITWARDEN';
  }

  if (normalized.has('url') && normalized.has('username') && normalized.has('password')) {
    return 'CHROME';
  }

  return 'UNKNOWN';
}

function normalizeUrl(url: string) {
  if (!url.trim()) {
    return { domain: '', hasRisk: false };
  }

  let domain = url.trim().toLowerCase().replace(/^https?:\/\//, '');
  domain = domain.split('/')[0].split('?')[0].split('#')[0].split(':')[0];

  if (CLOUD_PROVIDERS.some((item) => domain.includes(item))) {
    return {
      domain,
      hasRisk: true,
      riskReason: '云服务商域名需要谨慎处理',
    };
  }

  const parts = domain.split('.');
  const hasRisk = parts.some((part) => RISK_SUBDOMAINS.includes(part));

  if (parts[0] === 'www') {
    parts.shift();
    domain = parts.join('.');
  }

  const commonTlds = ['com', 'org', 'net', 'edu', 'gov', 'io', 'co', 'cn', 'uk', 'jp'];
  const secondLevelTlds = ['com.cn', 'co.uk', 'co.jp', 'com.au', 'co.nz'];

  if (parts.length >= 3) {
    const lastTwo = parts.slice(-2).join('.');
    if (secondLevelTlds.includes(lastTwo)) {
      domain = parts.slice(-3).join('.');
    } else if (commonTlds.includes(parts[parts.length - 1])) {
      domain = parts.slice(-2).join('.');
    }
  }

  return { domain, hasRisk };
}

function parseChromeRow(row: Record<string, string>, source: 'A' | 'B'): PasswordEntry | null {
  if (!row.url && !row.username) {
    return null;
  }

  const normalized = normalizeUrl(row.url ?? '');
  return {
    id: buildEntryId(),
    originalSource: source,
    domain: normalized.domain,
    url: row.url ?? '',
    username: row.username ?? '',
    password: row.password ?? '',
    notes: row.note ?? '',
  };
}

function parseBitwardenRow(row: Record<string, string>, source: 'A' | 'B'): PasswordEntry | null {
  if (row.type && row.type.toLowerCase() !== 'login') {
    return null;
  }

  if (!row.login_uri && !row.login_username && !row.login_password) {
    return null;
  }

  const normalized = normalizeUrl(row.login_uri ?? '');
  const noteParts = [row.notes, row.login_totp && `[TOTP: ${row.login_totp}]`, row.folder && `[Folder: ${row.folder}]`]
    .filter(Boolean)
    .join('\n');

  return {
    id: buildEntryId(),
    originalSource: source,
    domain: normalized.domain,
    url: row.login_uri ?? '',
    username: row.login_username ?? '',
    password: row.login_password ?? '',
    notes: noteParts,
  };
}

export function parsePasswordCsvText(content: string, source: 'A' | 'B'): ParsedCsvResult {
  const parsed = Papa.parse<Record<string, string>>(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  if (parsed.data.length === 0) {
    return {
      format: 'UNKNOWN',
      entries: [],
      errors: ['CSV 文件为空或格式无法识别'],
    };
  }

  const format = detectFormat(parsed.meta.fields ?? []);
  if (format === 'UNKNOWN') {
    return {
      format,
      entries: [],
      errors: ['仅支持 Chrome 或 Bitwarden 导出的密码 CSV'],
    };
  }

  const entries: PasswordEntry[] = [];
  const errors: string[] = [];

  parsed.data.forEach((row, index) => {
    try {
      const entry =
        format === 'CHROME' ? parseChromeRow(row, source) : parseBitwardenRow(row, source);
      if (entry) {
        entries.push(entry);
      }
    } catch (error) {
      errors.push(
        `第 ${index + 2} 行解析失败：${error instanceof Error ? error.message : '未知错误'}`,
      );
    }
  });

  parsed.errors.forEach((error) => {
    errors.push(`第 ${error.row} 行存在格式问题：${error.message}`);
  });

  return { format, entries, errors };
}

export function parsePasswordFile(file: File, source: 'A' | 'B'): Promise<ParsedCsvResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(parsePasswordCsvText(String(reader.result ?? ''), source));
    };

    reader.onerror = () => {
      resolve({
        format: 'UNKNOWN',
        entries: [],
        errors: ['文件读取失败'],
      });
    };

    reader.readAsText(file, 'utf-8');
  });
}

function generateKey(domain: string, username: string) {
  return `${domain.toLowerCase()}::${username.toLowerCase()}`;
}

export function diffPasswords(entriesA: PasswordEntry[], entriesB: PasswordEntry[]): DiffGroup[] {
  const mapA = new Map<string, PasswordEntry>();
  const mapB = new Map<string, PasswordEntry>();

  entriesA.forEach((entry) => {
    mapA.set(generateKey(entry.domain, entry.username), entry);
  });

  entriesB.forEach((entry) => {
    mapB.set(generateKey(entry.domain, entry.username), entry);
  });

  const allKeys = new Set([...mapA.keys(), ...mapB.keys()]);
  const grouped = new Map<string, DiffItem[]>();

  allKeys.forEach((key) => {
    const entryA = mapA.get(key);
    const entryB = mapB.get(key);

    let status: DiffStatus;
    if (entryA && entryB) {
      status = entryA.password === entryB.password ? 'SAME' : 'MODIFIED';
    } else if (entryA) {
      status = 'ONLY_A';
    } else {
      status = 'ONLY_B';
    }

    const domain = entryA?.domain || entryB?.domain || '';
    const username = entryA?.username || entryB?.username || '';
    const items = grouped.get(domain) ?? [];
    items.push({ key, domain, username, status, entryA, entryB });
    grouped.set(domain, items);
  });

  return Array.from(grouped.entries())
    .map(([domain, items]) => ({
      domain,
      hasRisk: items.some((item) => normalizeUrl(item.entryA?.url ?? item.entryB?.url ?? '').hasRisk),
      items: items.sort((a, b) => a.username.localeCompare(b.username)),
    }))
    .sort((a, b) => a.domain.localeCompare(b.domain));
}

export function getDiffStats(groups: DiffGroup[]) {
  return groups.reduce(
    (summary, group) => {
      if (group.hasRisk) {
        summary.riskDomains += 1;
      }

      group.items.forEach((item) => {
        summary.total += 1;
        summary[item.status] += 1;
      });

      return summary;
    },
    {
      total: 0,
      SAME: 0,
      MODIFIED: 0,
      ONLY_A: 0,
      ONLY_B: 0,
      riskDomains: 0,
    },
  );
}

export function findMergeCandidates(entries: PasswordEntry[]): MergeGroup[] {
  const groups = new Map<string, PasswordEntry[]>();

  entries.forEach((entry) => {
    const key = `${entry.domain}::${entry.username}::${entry.password}`;
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  });

  return Array.from(groups.values())
    .filter((entriesInGroup) => new Set(entriesInGroup.map((entry) => entry.url)).size > 1)
    .map((entriesInGroup) => ({
      domain: entriesInGroup[0].domain,
      username: entriesInGroup[0].username,
      password: entriesInGroup[0].password,
      entries: entriesInGroup,
      hasRisk: entriesInGroup.some((entry) => normalizeUrl(entry.url).hasRisk),
    }))
    .sort((a, b) => a.domain.localeCompare(b.domain));
}

export function applyMergeStrategy(entries: PasswordEntry[], strategy: MergeStrategy): PasswordEntry[] {
  const grouped = new Map<string, PasswordEntry>();

  entries.forEach((entry) => {
    const key = `${entry.domain}::${entry.username}::${entry.password}`;
    if (!grouped.has(key)) {
      grouped.set(
        key,
        strategy === 'ROOT_DOMAIN' ? { ...entry, url: `https://${entry.domain}/` } : entry,
      );
    }
  });

  return Array.from(grouped.values());
}

export function getReusedPasswords(entries: PasswordEntry[]): ReusedPasswordGroup[] {
  const groups = new Map<string, PasswordEntry[]>();

  entries.forEach((entry) => {
    if (!entry.password.trim()) {
      return;
    }

    groups.set(entry.password, [...(groups.get(entry.password) ?? []), entry]);
  });

  return Array.from(groups.entries())
    .filter(([, groupEntries]) => groupEntries.length > 1)
    .map(([password, groupEntries]) => ({
      password,
      entries: groupEntries,
      count: groupEntries.length,
    }))
    .sort((a, b) => b.count - a.count || a.password.localeCompare(b.password));
}

export function getExactPasswordMatches(entries: PasswordEntry[], password: string) {
  if (!password.trim()) {
    return [];
  }

  return entries.filter((entry) => entry.password === password);
}

export function exportPasswordCsv(entries: PasswordEntry[]) {
  return Papa.unparse(
    entries.map((entry) => ({
      name: '',
      url: entry.url,
      username: entry.username,
      password: entry.password,
      note: entry.notes,
    })),
  );
}

export function buildUnionEntries(entriesA: PasswordEntry[], entriesB: PasswordEntry[]) {
  const unique = new Map<string, PasswordEntry>();

  [...entriesA, ...entriesB].forEach((entry) => {
    unique.set(`${entry.domain}::${entry.username}::${entry.password}`, entry);
  });

  return Array.from(unique.values());
}

export function maskSecret(secret: string, visible: boolean) {
  if (visible) {
    return secret || '空密码';
  }

  return secret ? '•'.repeat(Math.min(12, Math.max(secret.length, 6))) : '空密码';
}
