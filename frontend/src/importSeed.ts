import { ApiError, api } from './api/client';
import type { Page, Village } from './api/types';

// Browser version of scripts/seed-real-villages.cjs: loads the sourced sample
// villages through the public API with the signed-in admin's session, so a
// fresh deployment can be filled without a terminal. Safe to run twice: a
// village that already exists (same Arabic name and governorate) is skipped.
// The data is read from seed/real-villages.json on the main branch, so the
// button always uses the latest reviewed seed file.
export const SEED_URL =
  'https://raw.githubusercontent.com/tasneemsawalha/Qaryati-Database/main/seed/real-villages.json';

export interface SeedItem {
  village: { arabicName: string; governorate: string } & Record<
    string,
    unknown
  >;
  population: Record<string, unknown>[];
  entries: Record<string, unknown>[];
}

export async function loadSeed(): Promise<SeedItem[]> {
  const res = await fetch(SEED_URL);
  if (!res.ok) throw new Error(`seed file: HTTP ${res.status}`);
  return ((await res.json()) as { villages: SeedItem[] }).villages;
}

export interface ImportProgress {
  done: number;
  total: number;
  current: string;
  created: number;
  skipped: number;
  records: number;
  waitingSeconds?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Calls the API, waiting and retrying when the per-minute rate limit is reached. */
async function call<T>(
  path: string,
  options: Parameters<typeof api>[1],
  onWait: (seconds: number) => void,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await api<T>(path, options);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 429 || attempt >= 5) throw e;
      const seconds = e.retryAfter ?? 30;
      for (let s = seconds; s > 0; s--) {
        onWait(s);
        await sleep(1000);
      }
      onWait(0);
    }
  }
}

export async function importSeed(
  items: SeedItem[],
  onProgress: (p: ImportProgress) => void,
) {
  const p: ImportProgress = {
    done: 0,
    total: items.length,
    current: '',
    created: 0,
    skipped: 0,
    records: 0,
  };
  const wait = (s: number) =>
    onProgress({ ...p, waitingSeconds: s || undefined });
  for (const item of items) {
    p.current = item.village.arabicName;
    onProgress({ ...p });
    const existing = await call<Page<Village>>(
      '/villages',
      { query: { search: item.village.arabicName, limit: 100 } },
      wait,
    );
    if (
      existing.data.some(
        (v) =>
          v.arabicName === item.village.arabicName &&
          v.governorate === item.village.governorate,
      )
    ) {
      p.skipped++;
    } else {
      const v = await call<Village>(
        '/villages',
        { method: 'POST', body: item.village },
        wait,
      );
      for (const body of item.population) {
        try {
          await call(
            `/villages/${v.id}/population`,
            { method: 'POST', body },
            wait,
          );
          p.records++;
        } catch (e) {
          // 409 = the same year and source is already recorded.
          if (!(e instanceof ApiError && e.status === 409)) throw e;
        }
      }
      for (const body of item.entries) {
        await call(`/villages/${v.id}/entries`, { method: 'POST', body }, wait);
        p.records++;
      }
      p.created++;
    }
    p.done++;
    onProgress({ ...p });
  }
  return p;
}
