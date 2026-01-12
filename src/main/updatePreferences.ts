import { app } from 'electron';
import fs from 'fs';
import path from 'path';

export type UpdatePreferences = {
  autoUpdateEnabled: boolean;
};

const DEFAULT_PREFS: UpdatePreferences = {
  autoUpdateEnabled: false,
};

function getPrefsPath(): string {
  return path.join(app.getPath('userData'), 'update-preferences.json');
}

export function readUpdatePreferences(): UpdatePreferences {
  const prefsPath = getPrefsPath();
  try {
    if (!fs.existsSync(prefsPath)) return { ...DEFAULT_PREFS };
    const raw = fs.readFileSync(prefsPath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<UpdatePreferences> | null;
    return {
      autoUpdateEnabled: Boolean(parsed?.autoUpdateEnabled),
    };
  } catch (e) {
    console.warn('[updatePreferences] 读取失败，将使用默认值:', (e as Error).message);
    return { ...DEFAULT_PREFS };
  }
}

export function writeUpdatePreferences(prefs: UpdatePreferences): void {
  const prefsPath = getPrefsPath();
  const dir = path.dirname(prefsPath);
  const tmpPath = `${prefsPath}.tmp`;

  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(tmpPath, JSON.stringify(prefs, null, 2), 'utf-8');
    fs.renameSync(tmpPath, prefsPath);
  } catch (e) {
    // 尽量清理 tmp 文件，避免下次误读
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
    console.warn('[updatePreferences] 写入失败:', (e as Error).message);
  }
}

export function setAutoUpdateEnabled(enabled: boolean): UpdatePreferences {
  const next: UpdatePreferences = { autoUpdateEnabled: Boolean(enabled) };
  writeUpdatePreferences(next);
  return next;
}

