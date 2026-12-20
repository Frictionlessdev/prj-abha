import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadManifest, ManifestError, resolveSubjectFiles } from './manifest.js';

describe('manifest', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'abha-manifest-test-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  async function writeManifest(contents: object): Promise<string> {
    const manifestPath = path.join(dir, 'manifest.json');
    await writeFile(manifestPath, JSON.stringify(contents));
    return manifestPath;
  }

  it('rejects a manifest that is not valid JSON', async () => {
    const manifestPath = path.join(dir, 'manifest.json');
    await writeFile(manifestPath, '{ not json');
    await expect(loadManifest(manifestPath)).rejects.toThrow(ManifestError);
  });

  it('rejects a manifest missing the subjects object', async () => {
    const manifestPath = await writeManifest({ foo: 'bar' });
    await expect(loadManifest(manifestPath)).rejects.toThrow(/missing a "subjects"/);
  });

  it('rejects an unconfirmed subject - PDFs not in hand yet', async () => {
    const manifestPath = await writeManifest({
      subjects: { MATH: { book: null, confirmed: false, languages: {}, chapters: [] } },
    });
    const manifest = await loadManifest(manifestPath);
    await expect(resolveSubjectFiles(manifest, 'MATH', dir)).rejects.toThrow(/not confirmed/);
  });

  it('rejects a subject not present in the manifest', async () => {
    const manifestPath = await writeManifest({ subjects: {} });
    const manifest = await loadManifest(manifestPath);
    await expect(resolveSubjectFiles(manifest, 'SCI', dir)).rejects.toThrow(/no subject/);
  });

  it('fails fast listing every missing file, not just the first one', async () => {
    const manifestPath = await writeManifest({
      subjects: {
        SCI: {
          book: { en: 'Test Book', hi: 'Test' },
          confirmed: true,
          languages: { en: { dir: '.', frontMatter: 'front.pdf' }, hi: { dir: 'hi', frontMatter: 'front.pdf' } },
          chapters: [
            { number: 1, fileEn: 'ch1.pdf', fileHi: 'hi/ch1.pdf', titleEn: null, titleHi: null },
            { number: 2, fileEn: 'ch2.pdf', fileHi: 'hi/ch2.pdf', titleEn: null, titleHi: null },
          ],
        },
      },
    });
    const manifest = await loadManifest(manifestPath);

    await mkdir(path.join(dir, 'SCI'), { recursive: true });
    await writeFile(path.join(dir, 'SCI', 'ch1.pdf'), 'fake pdf');
    // ch1's Hindi pair and all of ch2 are deliberately left missing.

    let error: unknown;
    try {
      await resolveSubjectFiles(manifest, 'SCI', dir);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ManifestError);
    const message = (error as Error).message;
    expect(message).toContain('chapter 1 Hindi');
    expect(message).toContain('chapter 2 English');
    expect(message).toContain('chapter 2 Hindi');
  });

  it('resolves real paths when every file is present', async () => {
    const manifestPath = await writeManifest({
      subjects: {
        SCI: {
          book: { en: 'Test Book', hi: 'Test' },
          confirmed: true,
          languages: { en: { dir: '.', frontMatter: 'front.pdf' }, hi: { dir: 'hi', frontMatter: 'front.pdf' } },
          chapters: [{ number: 1, fileEn: 'ch1.pdf', fileHi: 'hi/ch1.pdf', titleEn: null, titleHi: null }],
        },
      },
    });
    const manifest = await loadManifest(manifestPath);

    await mkdir(path.join(dir, 'SCI', 'hi'), { recursive: true });
    await writeFile(path.join(dir, 'SCI', 'ch1.pdf'), 'fake pdf');
    await writeFile(path.join(dir, 'SCI', 'hi', 'ch1.pdf'), 'fake pdf');

    const resolved = await resolveSubjectFiles(manifest, 'SCI', dir);
    expect(resolved).toHaveLength(1);
    expect(resolved[0]?.pathEn).toBe(path.join(dir, 'SCI', 'ch1.pdf'));
    expect(resolved[0]?.pathHi).toBe(path.join(dir, 'SCI', 'hi', 'ch1.pdf'));
  });
});
