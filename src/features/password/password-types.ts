export interface PasswordEntry {
  id: string;
  originalSource: 'A' | 'B';
  domain: string;
  url: string;
  username: string;
  password: string;
  notes: string;
}

export type CsvFormat = 'CHROME' | 'BITWARDEN' | 'UNKNOWN';
export type DiffStatus = 'SAME' | 'MODIFIED' | 'ONLY_A' | 'ONLY_B';
export type MergeStrategy = 'ROOT_DOMAIN' | 'KEEP_FIRST';

export interface ParsedCsvResult {
  format: CsvFormat;
  entries: PasswordEntry[];
  errors: string[];
}

export interface DiffItem {
  key: string;
  domain: string;
  username: string;
  status: DiffStatus;
  entryA?: PasswordEntry;
  entryB?: PasswordEntry;
}

export interface DiffGroup {
  domain: string;
  hasRisk: boolean;
  items: DiffItem[];
}

export interface MergeGroup {
  domain: string;
  username: string;
  password: string;
  entries: PasswordEntry[];
  hasRisk: boolean;
}

export interface ReusedPasswordGroup {
  password: string;
  entries: PasswordEntry[];
  count: number;
}
