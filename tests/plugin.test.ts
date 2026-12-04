import { describe, expect, it } from 'vitest';
import { App } from 'obsidian-test-mocks/obsidian';
import SubtitleSentenceMinerPlugin from '../src/main';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/settings';
import manifest from '../manifest.json';

describe('SubtitleSentenceMinerPlugin', () => {
	it('loads with default settings against an in-memory vault', async () => {
		const app = App.createConfigured__({ files: { 'notes/a.md': '# Hello world' } });
		const plugin = new SubtitleSentenceMinerPlugin(app as never, manifest as never);
		await plugin.loadSettings();
		expect(plugin.settings).toEqual(DEFAULT_SETTINGS);
	});

	it('repairs bad saved settings', () => {
		expect(normalizeSettings({ outputPath: 5 })).toEqual(DEFAULT_SETTINGS);
		expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
	});

	it('normalizes Windows output paths and trims saved template names', () => {
		const normalized = normalizeSettings({
			outputPath: '  Sentence cards\\Episode 1.md  ',
			templates: [
				{ name: '  Clean  ', body: '{{sentence}}' },
				{ name: 'Clean', body: '{{sentence}} {{answer}}' },
			],
		});
		expect(normalized.outputPath).toBe('Sentence cards/Episode 1.md');
		expect(normalized.templates).toEqual([{ name: 'Clean', body: '{{sentence}}' }]);
	});

	it('guards openSource, saveTemplate and createCards after onunload', async () => {
		const app = App.createConfigured__({ files: { 'subs/ep1.srt': '1\n00:00:01,000 --> 00:00:02,000\nHello.' } });
		const plugin = new SubtitleSentenceMinerPlugin(app as never, manifest as never);
		plugin.onunload();
		expect(plugin.pro).toBeNull();
		const file = app.vault.getAbstractFileByPath('subs/ep1.srt');
		expect(await plugin.openSource(file as never)).toBeNull();
		await expect(plugin.saveTemplate({ name: 'T', body: '{{sentence}}' })).rejects.toThrow('unloaded');
		await expect(plugin.createCards('Cards.md', [])).rejects.toThrow('unloaded');
	});
});
