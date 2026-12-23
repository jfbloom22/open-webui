<script module lang="ts">
	// Only one surface owns app-level fullscreen, even in a split view with mounted hidden tabs.
	let exitAppOwner: (() => void) | undefined;
</script>

<script lang="ts">
	import { getContext, onDestroy, onMount, type Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import Icon from '$lib/components/chat/FileNav/Icon.svelte';
	import Tooltip from '$lib/components/common/Tooltip.svelte';
	import {
		ARTIFACT_FULLSCREEN_UNAVAILABLE_MESSAGE,
		exitArtifactFullscreen,
		getFullscreenElement,
		isStandaloneWebApp,
		requestArtifactFullscreen
	} from '$lib/utils/artifactFullscreen';

	let {
		active = true,
		enabled = true,
		children
	}: {
		active?: boolean;
		enabled?: boolean;
		children: Snippet<[Snippet]>;
	} = $props();
	const i18n = getContext<any>('i18n');
	let surface: HTMLDivElement;
	let appFullscreen = $state(false);
	let nativeFullscreen = $state(false);
	let pending = false;
	let destroyed = false;
	const fullscreen = $derived(appFullscreen || nativeFullscreen);

	function exitApp() {
		appFullscreen = false;
		if (exitAppOwner === exitApp) {
			exitAppOwner = undefined;
			document.body.classList.remove('artifact-app-fullscreen-active');
		}
	}

	export function exit() {
		exitApp();
		if (typeof document !== 'undefined' && surface && getFullscreenElement(document) === surface) {
			void exitArtifactFullscreen(document).catch(() => undefined);
		}
	}

	async function toggle() {
		if (pending || !active || !enabled) return;
		if (appFullscreen) return exitApp();
		pending = true;
		try {
			if (getFullscreenElement(document) === surface) {
				await exitArtifactFullscreen(document);
			} else if (isStandaloneWebApp()) {
				exitAppOwner?.();
				exitAppOwner = exitApp;
				appFullscreen = true;
				document.body.classList.add('artifact-app-fullscreen-active');
			} else {
				await requestArtifactFullscreen(surface);
				if (destroyed || !active || !enabled) exit();
			}
		} catch {
			toast.error($i18n.t(ARTIFACT_FULLSCREEN_UNAVAILABLE_MESSAGE));
		} finally {
			pending = false;
		}
	}

	function syncFullscreen() {
		nativeFullscreen = getFullscreenElement(document) === surface;
		if (nativeFullscreen && (!active || !enabled)) exit();
	}

	$effect(() => {
		if (!active || !enabled) exit();
	});
	onMount(() => {
		document.addEventListener('webkitfullscreenchange', syncFullscreen);
		return () => document.removeEventListener('webkitfullscreenchange', syncFullscreen);
	});
	onDestroy(() => {
		destroyed = true;
		exit();
	});
</script>

<svelte:document onfullscreenchange={syncFullscreen} />
<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape' && appFullscreen) exitApp();
	}}
/>

<div
	bind:this={surface}
	class={[
		'relative flex h-full min-h-0 w-full flex-col bg-base-0 dark:bg-base-850',
		{ 'artifact-app-fullscreen': appFullscreen }
	]}
>
	{@render children(fullscreenButton)}
</div>

{#snippet fullscreenButton()}
	{#if enabled}
		<Tooltip content={$i18n.t(fullscreen ? 'Exit full screen' : 'Open in full screen')}>
			<button
				type="button"
				aria-label={$i18n.t(fullscreen ? 'Exit full screen' : 'Open in full screen')}
				aria-pressed={fullscreen}
				class="flex h-5 w-5 items-center justify-center rounded text-base-400 transition-colors duration-100 hover:text-base-600 dark:text-base-500 dark:hover:text-base-300"
				onclick={toggle}
				><Icon
					name={fullscreen ? 'collapse' : 'expand'}
					class="size-2.75"
					strokeWidth={1.4}
				/></button
			>
		</Tooltip>
	{/if}
{/snippet}

<style>
	:global(body.artifact-app-fullscreen-active) {
		overflow: hidden;
	}
	:global(body.artifact-app-fullscreen-active #sidebar),
	:global(body.artifact-app-fullscreen-active #controls-resizer) {
		display: none !important;
	}
	.artifact-app-fullscreen {
		position: fixed;
		inset: 0;
		z-index: 100;
		width: 100vw;
		height: 100dvh;
		padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
			env(safe-area-inset-left);
	}
</style>
