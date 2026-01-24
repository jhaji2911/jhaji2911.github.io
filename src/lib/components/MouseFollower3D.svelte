<script lang="ts">
	import { onMount } from 'svelte';
	
	let cursorX = 0;
	let cursorY = 0;
	let trailing: Array<{x: number, y: number, opacity: number}> = [];
	let isMoving = false;
	let moveTimeout: ReturnType<typeof setTimeout>;
	
	onMount(() => {
		// Initialize trailing particles
		trailing = Array.from({ length: 10 }, () => ({
			x: 0,
			y: 0,
			opacity: 0
		}));
		
		const handleMouseMove = (e: MouseEvent) => {
			cursorX = e.clientX;
			cursorY = e.clientY;
			isMoving = true;
			
			clearTimeout(moveTimeout);
			moveTimeout = setTimeout(() => {
				isMoving = false;
			}, 100);
			
			// Update trailing particles
			for (let i = trailing.length - 1; i > 0; i--) {
				trailing[i] = { ...trailing[i - 1] };
				trailing[i].opacity = (1 - i / trailing.length) * 0.6;
			}
			trailing[0] = { x: cursorX, y: cursorY, opacity: 0.8 };
		};
		
		window.addEventListener('mousemove', handleMouseMove);
		
		return () => {
			window.removeEventListener('mousemove', handleMouseMove);
			clearTimeout(moveTimeout);
		};
	});
</script>

<div class="mouse-follower-3d">
	<!-- Main cursor orb -->
	<div 
		class="cursor-orb"
		class:active={isMoving}
		style="
			left: {cursorX}px; 
			top: {cursorY}px;
		"
	>
		<div class="orb-inner"></div>
		<div class="orb-ring"></div>
		<div class="orb-glow"></div>
	</div>
	
	<!-- Trailing particles -->
	{#each trailing as trail, i}
		<div 
			class="trail-particle"
			style="
				left: {trail.x}px;
				top: {trail.y}px;
				opacity: {trail.opacity};
				transform: scale({1 - i * 0.08}) translateZ({i * 5}px);
			"
		/>
	{/each}
	
	<!-- Spirit wisps around cursor -->
	{#if isMoving}
		{#each Array(3) as _, i}
			<div 
				class="spirit-wisp"
				style="
					left: {cursorX}px;
					top: {cursorY}px;
					animation-delay: {i * 0.15}s;
				"
			/>
		{/each}
	{/if}
</div>

<style lang="scss">
	.mouse-follower-3d {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		z-index: 9999;
		transform-style: preserve-3d;
		perspective: 1000px;
	}
	
	.cursor-orb {
		position: absolute;
		width: 40px;
		height: 40px;
		transform: translate(-50%, -50%) translateZ(50px);
		transition: transform 0.15s cubic-bezier(0.175, 0.885, 0.32, 1.275);
		transform-style: preserve-3d;
		
		&.active {
			transform: translate(-50%, -50%) translateZ(50px) scale(1.2);
		}
	}
	
	.orb-inner {
		position: absolute;
		width: 100%;
		height: 100%;
		background: radial-gradient(
			circle at 30% 30%,
			rgba(244, 197, 66, 0.9) 0%,
			rgba(199, 62, 74, 0.7) 50%,
			rgba(124, 82, 149, 0.5) 100%
		);
		border-radius: 50%;
		box-shadow: 
			0 0 20px rgba(244, 197, 66, 0.6),
			inset 0 0 10px rgba(255, 255, 255, 0.3);
		animation: orb-pulse 2s ease-in-out infinite;
		transform: translateZ(10px);
	}
	
	.orb-ring {
		position: absolute;
		width: 100%;
		height: 100%;
		border: 2px solid rgba(244, 197, 66, 0.6);
		border-radius: 50%;
		animation: ring-rotate 3s linear infinite;
		transform: translateZ(5px);
		
		&::before,
		&::after {
			content: '';
			position: absolute;
			width: 4px;
			height: 4px;
			background: rgba(244, 197, 66, 1);
			border-radius: 50%;
			box-shadow: 0 0 10px rgba(244, 197, 66, 0.8);
		}
		
		&::before {
			top: -2px;
			left: 50%;
			transform: translateX(-50%);
		}
		
		&::after {
			bottom: -2px;
			left: 50%;
			transform: translateX(-50%);
		}
	}
	
	.orb-glow {
		position: absolute;
		width: 150%;
		height: 150%;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%) translateZ(-5px);
		background: radial-gradient(
			circle at center,
			rgba(244, 197, 66, 0.4) 0%,
			rgba(124, 82, 149, 0.2) 40%,
			transparent 70%
		);
		border-radius: 50%;
		animation: glow-pulse-outer 3s ease-in-out infinite;
	}
	
	.trail-particle {
		position: absolute;
		width: 20px;
		height: 20px;
		background: radial-gradient(
			circle at center,
			rgba(157, 107, 180, 0.8) 0%,
			transparent 70%
		);
		border-radius: 50%;
		transform-origin: center;
		transform-style: preserve-3d;
		transition: all 0.2s ease-out;
		filter: blur(1px);
	}
	
	.spirit-wisp {
		position: absolute;
		width: 8px;
		height: 8px;
		background: radial-gradient(
			circle at center,
			rgba(244, 197, 66, 1) 0%,
			transparent 70%
		);
		border-radius: 50%;
		animation: wisp-float 1.5s ease-out forwards;
		transform: translate(-50%, -50%);
	}
	
	@keyframes orb-pulse {
		0%, 100% {
			transform: translateZ(10px) scale(1);
			box-shadow: 
				0 0 20px rgba(244, 197, 66, 0.6),
				inset 0 0 10px rgba(255, 255, 255, 0.3);
		}
		50% {
			transform: translateZ(15px) scale(1.1);
			box-shadow: 
				0 0 30px rgba(244, 197, 66, 0.8),
				inset 0 0 15px rgba(255, 255, 255, 0.5);
		}
	}
	
	@keyframes ring-rotate {
		0% {
			transform: translateZ(5px) rotateZ(0deg);
		}
		100% {
			transform: translateZ(5px) rotateZ(360deg);
		}
	}
	
	@keyframes glow-pulse-outer {
		0%, 100% {
			transform: translate(-50%, -50%) translateZ(-5px) scale(1);
			opacity: 0.6;
		}
		50% {
			transform: translate(-50%, -50%) translateZ(-5px) scale(1.3);
			opacity: 0.8;
		}
	}
	
	@keyframes wisp-float {
		0% {
			transform: translate(-50%, -50%) translateY(0) scale(1);
			opacity: 1;
		}
		100% {
			transform: translate(-50%, -50%) translateY(-100px) scale(0);
			opacity: 0;
		}
	}
</style>
