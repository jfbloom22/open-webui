import { describe, expect, it } from 'vitest';
import { getArtifactSandbox } from './artifactSandbox';

describe('getArtifactSandbox', () => {
	it('keeps tool-enabled artifact code isolated inside a same-origin wrapper', () => {
		expect(getArtifactSandbox(true)).toEqual({
			wrapper: 'allow-scripts allow-forms allow-modals allow-same-origin',
			content: 'allow-scripts allow-forms allow-modals'
		});
	});

	it('permits downloads and popups for open artifacts while keeping code isolated', () => {
		expect(getArtifactSandbox(false)).toEqual({
			wrapper:
				'allow-scripts allow-forms allow-modals allow-downloads allow-popups allow-same-origin',
			content: 'allow-scripts allow-forms allow-modals allow-downloads allow-popups'
		});
	});
});
