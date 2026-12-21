import { describe, expect, it } from 'vitest';
import { getArtifactSandbox } from './artifactSandbox';

describe('getArtifactSandbox', () => {
	it('keeps closed artifacts sandboxed by default', () => {
		expect(getArtifactSandbox(true, false)).toBe('allow-scripts allow-forms allow-modals');
	});

	it('keeps open artifacts sandboxed by default', () => {
		expect(getArtifactSandbox(false, false)).toBe(
			'allow-scripts allow-forms allow-modals allow-downloads allow-popups'
		);
	});

	it('applies the explicit same-origin setting to closed artifacts', () => {
		expect(getArtifactSandbox(true, true)).toBe(
			'allow-scripts allow-forms allow-modals allow-same-origin'
		);
	});

	it('applies the explicit same-origin setting to open artifacts', () => {
		expect(getArtifactSandbox(false, true)).toBe(
			'allow-scripts allow-forms allow-modals allow-downloads allow-popups allow-same-origin'
		);
	});
});
