const SANDBOX = 'allow-scripts allow-forms allow-modals';
const OPEN_SANDBOX = `${SANDBOX} allow-downloads allow-popups`;

export function getArtifactSandbox(closed: boolean) {
	const content = closed ? SANDBOX : OPEN_SANDBOX;
	// The app-controlled wrapper must match the WebUI origin for frame-ancestors 'self'.
	// Generated content remains opaque, including when it navigates to a different response.
	return { wrapper: `${content} allow-same-origin`, content };
}
