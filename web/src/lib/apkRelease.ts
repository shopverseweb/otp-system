import fs from 'node:fs/promises';
import path from 'node:path';

export interface ResolvedRelease {
  ok: true;
  workerVersion: string;
  workerSha256: string;
  workerUrl: string;
  apkVersionCode: number;
  apkVersionName: string;
  apkUrl: string | null;
  apkFileName: string | null;
  apkFallbackUrl: string | null;
  releaseNotes: string;
  updatedAt: string;
}

interface DiskApkInfo {
  fileName: string;
  versionName: string;
  semver: [number, number, number];
  mtimeIso: string;
}

function parseSemver(ver: string): [number, number, number] {
  const m = String(ver || '').match(/(\d+)\.(\d+)\.(\d+)/);
  if (!m) return [0, 0, 0];
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareSemver(a: [number, number, number], b: [number, number, number]): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  return a[2] - b[2];
}

/**
 * Scans public/updates/ for versioned APK binaries (e.g. otp-worker-v2.0.4.apk)
 * and returns the highest semantic version actually present on disk.
 * Ensures the portal & OTA API NEVER show a stale version even if manifest.json wasn't edited manually.
 */
async function findLatestDiskApk(updatesDir: string): Promise<DiskApkInfo | null> {
  try {
    const entries = await fs.readdir(updatesDir);
    const candidates: DiskApkInfo[] = [];

    for (const fileName of entries) {
      if (!fileName.toLowerCase().endsWith('.apk')) continue;
      const m = fileName.match(/v(\d+\.\d+\.\d+)\.apk$/i);
      if (!m) continue;
      const versionName = m[1];
      const stat = await fs.stat(path.join(updatesDir, fileName)).catch(() => null);
      if (!stat || stat.size < 1024) continue;
      candidates.push({
        fileName,
        versionName,
        semver: parseSemver(versionName),
        mtimeIso: stat.mtime.toISOString(),
      });
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => compareSemver(b.semver, a.semver));
    return candidates[0];
  } catch {
    return null;
  }
}

export async function resolveLatestRelease(origin: string): Promise<ResolvedRelease | null> {
  const updatesDir = path.join(process.cwd(), 'public', 'updates');
  const manifestPath = path.join(updatesDir, 'manifest.json');

  let manifest: Record<string, unknown> = {};
  try {
    const raw = await fs.readFile(manifestPath, 'utf8');
    manifest = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    // Allow operating purely from disk APK even if manifest.json is missing
  }

  const diskApk = await findLatestDiskApk(updatesDir);
  if (!diskApk && Object.keys(manifest).length === 0) {
    return null;
  }

  const manifestVer = String(manifest.apkVersionName || '1.0.0').trim();
  const manifestCode = Number(manifest.apkVersionCode || 1);
  const manifestApkPath = typeof manifest.apkUrl === 'string' ? manifest.apkUrl.trim() : '';
  const fallbackUrl =
    typeof manifest.apkFallbackUrl === 'string' && manifest.apkFallbackUrl.trim()
      ? manifest.apkFallbackUrl.trim()
      : null;

  let effectiveVersionName = manifestVer;
  let effectiveVersionCode = manifestCode;
  let effectiveApkPath = manifestApkPath;
  let effectiveFileName: string | null = null;
  let effectiveUpdatedAt = String(manifest.updatedAt || new Date().toISOString());

  if (diskApk) {
    const cmp = compareSemver(diskApk.semver, parseSemver(manifestVer));
    const manifestIsExternal =
      manifestApkPath.startsWith('http://') || manifestApkPath.startsWith('https://');
    let manifestLocalExists = false;
    if (manifestApkPath && !manifestIsExternal) {
      const localPath = path.join(process.cwd(), 'public', manifestApkPath.replace(/^\/+/, ''));
      manifestLocalExists = await fs
        .access(localPath)
        .then(() => true)
        .catch(() => false);
    }

    // Automatically promote the newest APK on disk whenever it is newer than manifest.json
    // OR whenever manifest.json points to a missing local APK file.
    if (cmp > 0 || (!manifestIsExternal && !manifestLocalExists)) {
      effectiveVersionName = diskApk.versionName;
      effectiveApkPath = `/updates/${diskApk.fileName}`;
      effectiveFileName = diskApk.fileName;
      effectiveUpdatedAt = diskApk.mtimeIso;
      if (cmp > 0) {
        // Auto-bump versionCode above manifestCode so Android OTA recognizes the newer APK
        effectiveVersionCode = Math.max(manifestCode + 1, diskApk.semver[0] * 10000 + diskApk.semver[1] * 100 + diskApk.semver[2]);
      }
    } else if (!manifestIsExternal && manifestApkPath) {
      effectiveFileName = path.basename(manifestApkPath);
    }
  } else if (manifestApkPath && !manifestApkPath.startsWith('http')) {
    const localPath = path.join(process.cwd(), 'public', manifestApkPath.replace(/^\/+/, ''));
    const exists = await fs
      .access(localPath)
      .then(() => true)
      .catch(() => false);
    if (!exists && fallbackUrl) {
      effectiveApkPath = fallbackUrl;
    } else {
      effectiveFileName = path.basename(manifestApkPath);
    }
  }

  const workerPath = String(manifest.workerPath || '/updates/worker.cjs');
  const rawWorkerUrl = workerPath.startsWith('http') ? workerPath : `${origin}${workerPath}`;
  const workerSha256 = String(manifest.workerSha256 || '');
  const shaTag = workerSha256.slice(0, 12);
  const workerUrl =
    shaTag && !rawWorkerUrl.includes('?') ? `${rawWorkerUrl}?v=${shaTag}` : rawWorkerUrl;

  const apkUrl = effectiveApkPath
    ? effectiveApkPath.startsWith('http://') || effectiveApkPath.startsWith('https://')
      ? effectiveApkPath
      : `${origin}${effectiveApkPath}`
    : fallbackUrl;

  return {
    ok: true,
    workerVersion: String(manifest.workerVersion || '1.0.0'),
    workerSha256,
    workerUrl,
    apkVersionCode: effectiveVersionCode,
    apkVersionName: effectiveVersionName,
    apkUrl,
    apkFileName: effectiveFileName,
    apkFallbackUrl: fallbackUrl,
    releaseNotes: String(manifest.releaseNotes || ''),
    updatedAt: effectiveUpdatedAt,
  };
}
