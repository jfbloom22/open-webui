export const ARTIFACT_FULLSCREEN_UNAVAILABLE_MESSAGE =
	'Full screen is unavailable in this browser or embedded context.';

export type FullscreenElement = HTMLElement & {
	webkitRequestFullscreen?: () => void | Promise<void>;
};

type FullscreenDocument = Document & {
	webkitFullscreenElement?: Element | null;
	webkitExitFullscreen?: () => void | Promise<void>;
};

export function isStandaloneWebApp(
	win: Window | undefined = typeof window !== 'undefined' ? window : undefined
): boolean {
	if (!win) return false;
	const nav = win.navigator as Navigator & { standalone?: boolean };
	return (
		nav.standalone === true || (win.matchMedia?.('(display-mode: standalone)').matches ?? false)
	);
}

export function getFullscreenElement(doc: FullscreenDocument): Element | null {
	return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export async function requestArtifactFullscreen(element: FullscreenElement): Promise<void> {
	if (typeof element.requestFullscreen === 'function') {
		await element.requestFullscreen();
	} else if (typeof element.webkitRequestFullscreen === 'function') {
		await element.webkitRequestFullscreen();
	} else {
		throw new Error('Fullscreen API is unavailable');
	}
}

export async function exitArtifactFullscreen(doc: FullscreenDocument): Promise<void> {
	if (doc.fullscreenElement) await doc.exitFullscreen();
	else if (doc.webkitFullscreenElement) await doc.webkitExitFullscreen?.();
}
