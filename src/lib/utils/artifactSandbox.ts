const SANDBOX = 'allow-scripts allow-forms allow-modals';
const OPEN_SANDBOX = `${SANDBOX} allow-downloads allow-popups`;

export function getArtifactSandbox(closed: boolean, allowSameOrigin: boolean): string {
	const sandbox = closed ? SANDBOX : OPEN_SANDBOX;
	return allowSameOrigin ? `${sandbox} allow-same-origin` : sandbox;
}
