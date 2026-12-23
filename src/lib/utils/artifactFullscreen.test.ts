import { describe, expect, it, vi } from 'vitest';
import {
	exitArtifactFullscreen,
	getFullscreenElement,
	isStandaloneWebApp,
	requestArtifactFullscreen,
	type FullscreenElement
} from './artifactFullscreen';

const mockWindow = (options: { standalone?: boolean; displayModeStandalone?: boolean }): Window =>
	({
		navigator: { standalone: options.standalone },
		matchMedia: vi.fn(() => ({ matches: options.displayModeStandalone ?? false }))
	}) as unknown as Window;

describe('isStandaloneWebApp', () => {
	it('returns false when window is unavailable', () => {
		expect(isStandaloneWebApp(undefined)).toBe(false);
	});

	it('detects iOS standalone home-screen web apps', () => {
		expect(isStandaloneWebApp(mockWindow({ standalone: true }))).toBe(true);
	});

	it('detects display-mode: standalone', () => {
		expect(isStandaloneWebApp(mockWindow({ displayModeStandalone: true }))).toBe(true);
	});

	it('returns false in a normal browser tab', () => {
		expect(isStandaloneWebApp(mockWindow({}))).toBe(false);
	});
});

describe('native artifact fullscreen', () => {
	it('prefers the standard Fullscreen API', async () => {
		const requestFullscreen = vi.fn().mockResolvedValue(undefined);
		const webkitRequestFullscreen = vi.fn();
		await requestArtifactFullscreen({
			requestFullscreen,
			webkitRequestFullscreen
		} as unknown as FullscreenElement);
		expect(requestFullscreen).toHaveBeenCalledOnce();
		expect(webkitRequestFullscreen).not.toHaveBeenCalled();
	});

	it('falls back to WebKit fullscreen', async () => {
		const webkitRequestFullscreen = vi.fn().mockResolvedValue(undefined);
		await requestArtifactFullscreen({ webkitRequestFullscreen } as unknown as FullscreenElement);
		expect(webkitRequestFullscreen).toHaveBeenCalledOnce();
	});

	it('throws when no fullscreen API is available', async () => {
		await expect(requestArtifactFullscreen({} as FullscreenElement)).rejects.toThrow(
			'Fullscreen API is unavailable'
		);
	});

	it('reads and exits standard fullscreen', async () => {
		const fullscreenElement = {} as Element;
		const exitFullscreen = vi.fn().mockResolvedValue(undefined);
		const doc = { fullscreenElement, exitFullscreen } as unknown as Document;
		expect(getFullscreenElement(doc)).toBe(fullscreenElement);
		await exitArtifactFullscreen(doc);
		expect(exitFullscreen).toHaveBeenCalledOnce();
	});

	it('reads and exits WebKit fullscreen', async () => {
		const webkitFullscreenElement = {} as Element;
		const webkitExitFullscreen = vi.fn().mockResolvedValue(undefined);
		const doc = { webkitFullscreenElement, webkitExitFullscreen } as unknown as Document;
		expect(getFullscreenElement(doc)).toBe(webkitFullscreenElement);
		await exitArtifactFullscreen(doc);
		expect(webkitExitFullscreen).toHaveBeenCalledOnce();
	});
});
