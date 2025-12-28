import * as fs from 'fs';
import * as path from 'path';

export interface SyncOptions {
  targetVersion: string;
  rootDir: string;
}

export interface SyncResult {
  file: string;
  updated: boolean;
}

export const syncVersion = (
  file: string,
  targetVersion: string,
  rootDir: string
): SyncResult => {
  if (!fs.existsSync(file)) {
    return { file, updated: false };
  }

  const raw = fs.readFileSync(file, 'utf8');
  const updated = raw.replace(
    /("version"\s*:\s*")([^"]+)(")/,
    `$1${targetVersion}$3`
  );

  if (raw !== updated) {
    fs.writeFileSync(file, updated, 'utf8');
    return { file: path.relative(rootDir, file), updated: true };
  }

  return { file: path.relative(rootDir, file), updated: false };
};

export const findPackageFiles = (rootDir: string): string[] => {
  const files: string[] = [];

  const rootPackage = path.join(rootDir, 'package.json');
  if (fs.existsSync(rootPackage)) {
    files.push(rootPackage);
  }

  const pkgsDir = path.join(rootDir, 'packages');
  if (fs.existsSync(pkgsDir)) {
    const dirs = fs.readdirSync(pkgsDir);
    dirs.forEach(dir => {
      const pkgPath = path.join(pkgsDir, dir, 'package.json');
      if (fs.existsSync(pkgPath)) {
        files.push(pkgPath);
      }
    });
  }

  return files;
};

export const syncAllVersions = (options: SyncOptions): SyncResult[] => {
  const { targetVersion, rootDir } = options;
  const files = findPackageFiles(rootDir);

  return files.map(file => syncVersion(file, targetVersion, rootDir));
};
