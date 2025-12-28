import * as path from 'path';
import { syncAllVersions } from './core';

jest.mock('./core');
jest.mock('path');

const mockSyncAllVersions = syncAllVersions as jest.MockedFunction<typeof syncAllVersions>;

describe('index.ts CLI', () => {
  let originalArgv: string[];
  let originalExit: (code?: number) => never;
  let originalCwd: () => string;
  let mockExit: jest.Mock;
  let mockCwd: jest.Mock;
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    originalArgv = process.argv;
    originalExit = process.exit;
    originalCwd = process.cwd;

    mockExit = jest.fn().mockImplementation(() => {
      throw new Error('process.exit called');
    });
    mockCwd = jest.fn().mockReturnValue('/test/dir');
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

    process.exit = mockExit as any;
    process.cwd = mockCwd;
  });

  afterEach(() => {
    process.argv = originalArgv;
    process.exit = originalExit;
    process.cwd = originalCwd;
    consoleLogSpy.mockRestore();
    jest.clearAllMocks();
  });

  test('当没有提供版本号时应该输出错误并退出', async () => {
    await jest.isolateModulesAsync(async () => {
      process.argv = ['node', 'index.js'];

      await expect(import('./index')).rejects.toThrow('process.exit called');

      expect(mockExit).toHaveBeenCalledWith(1);
      expect(consoleLogSpy).toHaveBeenCalledWith('\x1b[31mError:\x1b[0m Please provide a version (e.g., vs 2.0.0)');
    });
  });

  test('当提供版本号时应该同步所有版本', async () => {
    await jest.isolateModulesAsync(async () => {
      process.argv = ['node', 'index.js', '2.0.0'];
      mockSyncAllVersions.mockReturnValue([
        { file: 'package.json', updated: true },
        { file: 'packages/pkg1/package.json', updated: true }
      ]);

      await import('./index');

      expect(mockSyncAllVersions).toHaveBeenCalledWith({
        targetVersion: '2.0.0',
        rootDir: '/test/dir'
      });
      expect(consoleLogSpy).toHaveBeenCalledWith('\x1b[36mVersync:\x1b[0m Updating to 2.0.0...\n');
      expect(consoleLogSpy).toHaveBeenCalledWith('\x1b[32m  ✓\x1b[0m package.json');
      expect(consoleLogSpy).toHaveBeenCalledWith('\x1b[32m  ✓\x1b[0m packages/pkg1/package.json');
      expect(consoleLogSpy).toHaveBeenCalledWith('\n\x1b[32mDone.\x1b[0m');
    });
  });

  test('应该显示未更新的文件', async () => {
    await jest.isolateModulesAsync(async () => {
      process.argv = ['node', 'index.js', '2.0.0'];
      mockSyncAllVersions.mockReturnValue([
        { file: 'package.json', updated: true },
        { file: 'packages/pkg1/package.json', updated: false }
      ]);

      await import('./index');

      expect(consoleLogSpy).toHaveBeenCalledWith('\x1b[32m  ✓\x1b[0m package.json');
      expect(consoleLogSpy).not.toHaveBeenCalledWith('\x1b[32m  ✓\x1b[0m packages/pkg1/package.json');
    });
  });

  test('应该处理空结果', async () => {
    await jest.isolateModulesAsync(async () => {
      process.argv = ['node', 'index.js', '2.0.0'];
      mockSyncAllVersions.mockReturnValue([]);

      await import('./index');

      expect(mockSyncAllVersions).toHaveBeenCalledWith({
        targetVersion: '2.0.0',
        rootDir: '/test/dir'
      });
      expect(consoleLogSpy).toHaveBeenCalledWith('\x1b[36mVersync:\x1b[0m Updating to 2.0.0...\n');
      expect(consoleLogSpy).toHaveBeenCalledWith('\n\x1b[32mDone.\x1b[0m');
    });
  });
});
