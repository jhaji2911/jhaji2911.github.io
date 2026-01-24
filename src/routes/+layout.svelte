<script lang="ts">
	import 'uno.css';
	import NavMenu from '$lib/components/NavMenu/NavMenu.svelte';
	import SpiritedEasterEgg from '$lib/components/SpiritedEasterEgg.svelte';
	import Bathhouse3D from '$lib/components/Bathhouse3D.svelte';
	import MouseFollower3D from '$lib/components/MouseFollower3D.svelte';
	import '$lib/index.scss';
	import { onHydrated, theme } from '$lib/stores/theme';
	import { onMount } from 'svelte';

	// ? moved to +layout.server.ts : will be deleted when we make sure that everything is alright
	// export const prerender = true;

	let scrollY = 0;
	let showNoFace = false;
	let sootSprites: Array<{x: number, y: number, z: number, delay: number, scale: number}> = [];
	let clickCount = 0;
	let magicMode = false;
	let mouseX = 0;
	let mouseY = 0;

	onMount(() => {
		onHydrated();
		
		// Easter Egg: Console welcome message
		console.log(
			'%c🌸 Welcome to the Bathhouse 🌸',
			'font-size: 20px; font-weight: bold; color: #c73e4a; text-shadow: 2px 2px 4px rgba(0,0,0,0.3);'
		);
		console.log(
			'%c✨ The spirit world greets you, traveler... ✨',
			'font-size: 14px; color: #9d6bb4; font-style: italic;'
		);
		console.log(
			'%cHidden secrets await those who seek:\n- Type "spirited" anywhere\n- Use the Konami code (↑↑↓↓←→←→BA)\n- Triple-click for magic mode\n- Scroll to meet No-Face\n- Watch for floating soot sprites',
			'font-size: 12px; color: #6fbc7f; line-height: 1.6;'
		);
		console.log(
			'%c"Once you do something, you never forget. Even if you can\'t remember." - Zeniba',
			'font-size: 11px; color: #d4a435; font-style: italic; margin-top: 10px;'
		);
		
		// Generate random soot sprites
		sootSprites = Array.from({ length: 25 }, () => ({
			x: Math.random() * 100,
			y: Math.random() * 100,
			z: Math.random() * 200 - 100,
			delay: Math.random() * 5,
			scale: 0.5 + Math.random() * 1
		}));

		// Easter Egg: No-Face appears after scrolling
		const handleScroll = () => {
			scrollY = window.scrollY;
			showNoFace = scrollY > 300;
		};
		window.addEventListener('scroll', handleScroll);

		// Easter Egg: Triple click activates "magic mode"
		const handleClick = () => {
			clickCount++;
			if (clickCount === 3) {
				magicMode = !magicMode;
				clickCount = 0;
				if (magicMode) {
					console.log('🌸 The spirit world welcomes you... 🌸');
				}
			}
			setTimeout(() => { clickCount = 0; }, 1000);
		};
		document.addEventListener('click', handleClick);

		return () => {
			window.removeEventListener('scroll', handleScroll);
			document.removeEventListener('click', handleClick);
		};
	});
</script>

<!-- Easter Egg Component: Type "spirited" or use Konami code -->
<SpiritedEasterEgg />

<!-- 3D Bathhouse Background Scene -->
<Bathhouse3D />

<!-- 3D Mouse Follower Effect -->
{#if magicMode}
	<MouseFollower3D />
{/if}

<div class={`body contents spirited-background perspective-container ${$theme ? 'theme-dark' : 'theme-light'} ${magicMode ? 'spirited-cursor' : ''}`}>
	<!-- 3D Floating Soot Sprites with depth -->
	{#each sootSprites as sprite}
		<div 
			class="soot-sprite-3d" 
			style="
				left: {sprite.x}%; 
				top: {sprite.y}%; 
				animation-delay: {sprite.delay}s;
				transform: translateZ({sprite.z}px) scale({sprite.scale});
			"
		/>
	{/each}

	<!-- Easter Egg: No-Face -->
	<div class="no-face-easter-egg {showNoFace ? 'appear' : ''}" title="Ah... Ah..." />

	<NavMenu />
	<div class="content container" style="transform-style: preserve-3d;">
		<slot />
	</div>
</div>

<style lang="scss">
	.content {
		display: flex;
		flex-direction: column;
		flex: 1;
		padding: 0px 0px;
		position: relative;
		z-index: 1;
	}

	.body {
		margin: 0px;
		background-color: var(--main);
		color: var(--main-text);
		font-family: var(--text-f);
		display: flex;
		flex-direction: column;
		transition-duration: 200ms;
		letter-spacing: 1px;
		min-height: 100vh;
		perspective: 1500px;
		transform-style: preserve-3d;
		overflow-x: hidden;
	}

	/* Enhanced 3D Soot Sprites */
	.soot-sprite-3d {
		position: fixed;
		width: 10px;
		height: 10px;
		background: radial-gradient(circle, var(--soot-sprite) 50%, transparent 70%);
		border-radius: 50%;
		pointer-events: none;
		animation: float-soot-3d 10s ease-in-out infinite;
		z-index: 5;
		opacity: 0;
		transform-style: preserve-3d;
		filter: drop-shadow(0 0 4px rgba(26, 26, 26, 0.5));
		
		&::before,
		&::after {
			content: '';
			position: absolute;
			width: 3px;
			height: 3px;
			background: white;
			border-radius: 50%;
			box-shadow: 0 0 2px rgba(255, 255, 255, 0.8);
		}
		
		&::before {
			top: 2px;
			left: 2px;
		}
		
		&::after {
			top: 2px;
			right: 2px;
		}
	}
	
	@keyframes float-soot-3d {
		0%, 100% {
			transform: translateY(0) translateX(0) rotateZ(0deg);
			opacity: 0.4;
		}
		25% {
			transform: translateY(-30px) translateX(15px) rotateZ(90deg);
			opacity: 0.8;
		}
		50% {
			transform: translateY(-20px) translateX(-10px) rotateZ(180deg);
			opacity: 0.6;
		}
		75% {
			transform: translateY(-40px) translateX(5px) rotateZ(270deg);
			opacity: 0.7;
		}
	}

	:global(p) {
		margin: 0px;
	}

	:global(h1, h2, h3, h4, h5, h6) {
		margin: 5px 0px;
	}
	
	/* Easter Egg: Magic mode with 3D effects */
	:global(.spirited-cursor *) {
		transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
		
		&:hover {
			transform: translateZ(10px) scale(1.03);
		}
	}
	
	/* 3D depth for all interactive elements */
	:global(.spirited-background) {
		transform-style: preserve-3d;
		
		& > * {
			transform-style: preserve-3d;
		}
	}
</style>
