import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { syncVersion, findPackageFiles, syncAllVersions } from './core';

describe('syncVersion', () => {
  let tempDir: string;
  let testFile: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'versync-test-'));
    testFile = path.join(tempDir, 'package.json');
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('应该更新文件中的版本号', () => {
    const content = '{\n  "name": "test",\n  "version": "1.0.0"\n}';
    fs.writeFileSync(testFile, content, 'utf8');

    const result = syncVersion(testFile, '2.0.0', tempDir);

    expect(result.updated).toBe(true);
    expect(result.file).toBe('package.json');

    const updated = fs.readFileSync(testFile, 'utf8');
    expect(updated).toContain('"version": "2.0.0"');
  });

  test('应该保留原始文件的缩进和格式', () => {
    const content = '{\n  "name": "test",\n  "version": "1.0.0"\n}';
    fs.writeFileSync(testFile, content, 'utf8');

    syncVersion(testFile, '2.0.0', tempDir);

    const updated = fs.readFileSync(testFile, 'utf8');
    expect(updated).toBe('{\n  "name": "test",\n  "version": "2.0.0"\n}');
  });

  test('应该处理不同缩进风格', () => {
    const content = '{\n    "name": "test",\n    "version": "1.0.0"\n}';
    fs.writeFileSync(testFile, content, 'utf8');

    syncVersion(testFile, '2.0.0', tempDir);

    const updated = fs.readFileSync(testFile, 'utf8');
    expect(updated).toBe('{\n    "name": "test",\n    "version": "2.0.0"\n}');
  });

  test('应该处理带空格的版本号格式', () => {
    const content = '{\n  "name": "test",\n  "version" : "1.0.0"\n}';
    fs.writeFileSync(testFile, content, 'utf8');

    syncVersion(testFile, '2.0.0', tempDir);

    const updated = fs.readFileSync(testFile, 'utf8');
    expect(updated).toContain('"version" : "2.0.0"');
  });

  test('当文件不存在时应该返回未更新', () => {
    const nonExistentFile = path.join(tempDir, 'nonexistent.json');

    const result = syncVersion(nonExistentFile, '2.0.0', tempDir);

    expect(result.updated).toBe(false);
    expect(result.file).toBe(nonExistentFile);
  });

  test('当版本号相同时应该返回未更新', () => {
    const content = '{\n  "name": "test",\n  "version": "1.0.0"\n}';
    fs.writeFileSync(testFile, content, 'utf8');

    const result = syncVersion(testFile, '1.0.0', tempDir);

    expect(result.updated).toBe(false);
  });

  test('应该处理复杂的 package.json', () => {
    const content = `{
  "name": "test",
  "version": "1.0.0",
  "dependencies": {
    "lodash": "^4.17.21"
  },
  "devDependencies": {
    "jest": "^29.0.0"
  }
}`;
    fs.writeFileSync(testFile, content, 'utf8');

    syncVersion(testFile, '2.0.0', tempDir);

    const updated = fs.readFileSync(testFile, 'utf8');
    expect(updated).toContain('"version": "2.0.0"');
    expect(updated).toContain('"lodash": "^4.17.21"');
    expect(updated).toContain('"jest": "^29.0.0"');
  });

  test('应该返回相对路径', () => {
    const content = '{\n  "version": "1.0.0"\n}';
    fs.writeFileSync(testFile, content, 'utf8');

    const result = syncVersion(testFile, '2.0.0', tempDir);

    expect(result.file).toBe('package.json');
  });
});

describe('findPackageFiles', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'versync-test-'));
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('应该找到根目录的 package.json', () => {
    const rootPackage = path.join(tempDir, 'package.json');
    fs.writeFileSync(rootPackage, '{"version": "1.0.0"}', 'utf8');

    const files = findPackageFiles(tempDir);

    expect(files).toHaveLength(1);
    expect(files).toContain(rootPackage);
  });

  test('应该找到 packages 目录下的所有 package.json', () => {
    const pkgsDir = path.join(tempDir, 'packages');
    fs.mkdirSync(pkgsDir);

    const pkg1 = path.join(pkgsDir, 'pkg1');
    const pkg2 = path.join(pkgsDir, 'pkg2');
    fs.mkdirSync(pkg1);
    fs.mkdirSync(pkg2);

    fs.writeFileSync(path.join(pkg1, 'package.json'), '{"version": "1.0.0"}', 'utf8');
    fs.writeFileSync(path.join(pkg2, 'package.json'), '{"version": "1.0.0"}', 'utf8');

    const files = findPackageFiles(tempDir);

    expect(files).toHaveLength(2);
    expect(files).toContain(path.join(pkg1, 'package.json'));
    expect(files).toContain(path.join(pkg2, 'package.json'));
  });

  test('应该同时找到根目录和 packages 目录的 package.json', () => {
    const rootPackage = path.join(tempDir, 'package.json');
    fs.writeFileSync(rootPackage, '{"version": "1.0.0"}', 'utf8');

    const pkgsDir = path.join(tempDir, 'packages');
    fs.mkdirSync(pkgsDir);

    const pkg1 = path.join(pkgsDir, 'pkg1');
    fs.mkdirSync(pkg1);
    fs.writeFileSync(path.join(pkg1, 'package.json'), '{"version": "1.0.0"}', 'utf8');

    const files = findPackageFiles(tempDir);

    expect(files).toHaveLength(2);
    expect(files).toContain(rootPackage);
    expect(files).toContain(path.join(pkg1, 'package.json'));
  });

  test('当没有 package.json 时应该返回空数组', () => {
    const files = findPackageFiles(tempDir);

    expect(files).toHaveLength(0);
  });

  test('应该忽略没有 package.json 的子目录', () => {
    const pkgsDir = path.join(tempDir, 'packages');
    fs.mkdirSync(pkgsDir);

    const pkg1 = path.join(pkgsDir, 'pkg1');
    const pkg2 = path.join(pkgsDir, 'pkg2');
    fs.mkdirSync(pkg1);
    fs.mkdirSync(pkg2);

    fs.writeFileSync(path.join(pkg1, 'package.json'), '{"version": "1.0.0"}', 'utf8');

    const files = findPackageFiles(tempDir);

    expect(files).toHaveLength(1);
    expect(files).toContain(path.join(pkg1, 'package.json'));
  });

  test('当 packages 目录不存在时应该只返回根目录', () => {
    const rootPackage = path.join(tempDir, 'package.json');
    fs.writeFileSync(rootPackage, '{"version": "1.0.0"}', 'utf8');

    const files = findPackageFiles(tempDir);

    expect(files).toHaveLength(1);
    expect(files).toContain(rootPackage);
  });
});

describe('syncAllVersions', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'versync-test-'));
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('应该同步所有找到的 package.json', () => {
    const rootPackage = path.join(tempDir, 'package.json');
    fs.writeFileSync(rootPackage, '{"version": "1.0.0"}', 'utf8');

    const pkgsDir = path.join(tempDir, 'packages');
    fs.mkdirSync(pkgsDir);

    const pkg1 = path.join(pkgsDir, 'pkg1');
    const pkg2 = path.join(pkgsDir, 'pkg2');
    fs.mkdirSync(pkg1);
    fs.mkdirSync(pkg2);

    fs.writeFileSync(path.join(pkg1, 'package.json'), '{"version": "1.0.0"}', 'utf8');
    fs.writeFileSync(path.join(pkg2, 'package.json'), '{"version": "1.0.0"}', 'utf8');

    const results = syncAllVersions({ targetVersion: '2.0.0', rootDir: tempDir });

    expect(results).toHaveLength(3);
    results.forEach(result => {
      expect(result.updated).toBe(true);
    });

    const rootContent = fs.readFileSync(rootPackage, 'utf8');
    const pkg1Content = fs.readFileSync(path.join(pkg1, 'package.json'), 'utf8');
    const pkg2Content = fs.readFileSync(path.join(pkg2, 'package.json'), 'utf8');

    expect(rootContent).toContain('"version": "2.0.0"');
    expect(pkg1Content).toContain('"version": "2.0.0"');
    expect(pkg2Content).toContain('"version": "2.0.0"');
  });

  test('应该返回所有文件的结果，包括未更新的', () => {
    const rootPackage = path.join(tempDir, 'package.json');
    fs.writeFileSync(rootPackage, '{"version": "1.0.0"}', 'utf8');

    const pkgsDir = path.join(tempDir, 'packages');
    fs.mkdirSync(pkgsDir);

    const pkg1 = path.join(pkgsDir, 'pkg1');
    fs.mkdirSync(pkg1);
    fs.writeFileSync(path.join(pkg1, 'package.json'), '{"version": "2.0.0"}', 'utf8');

    const results = syncAllVersions({ targetVersion: '2.0.0', rootDir: tempDir });

    expect(results).toHaveLength(2);
    expect(results[0].updated).toBe(true);
    expect(results[1].updated).toBe(false);
  });

  test('应该处理空目录', () => {
    const results = syncAllVersions({ targetVersion: '2.0.0', rootDir: tempDir });

    expect(results).toHaveLength(0);
  });

  test('应该使用正确的相对路径', () => {
    const rootPackage = path.join(tempDir, 'package.json');
    fs.writeFileSync(rootPackage, '{"version": "1.0.0"}', 'utf8');

    const results = syncAllVersions({ targetVersion: '2.0.0', rootDir: tempDir });

    expect(results[0].file).toBe('package.json');
  });
});
