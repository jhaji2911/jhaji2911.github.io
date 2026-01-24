<script lang="ts">
	import { onMount } from 'svelte';
	
	export let depth = 50; // Depth of 3D effect in pixels
	export let intensity = 1; // Multiplier for effect intensity
	
	let container: HTMLElement;
	let mouseX = 0;
	let mouseY = 0;
	let isHovering = false;
	
	function handleMouseMove(e: MouseEvent) {
		if (!container || !isHovering) return;
		
		const rect = container.getBoundingClientRect();
		const x = e.clientX - rect.left;
		const y = e.clientY - rect.top;
		const centerX = rect.width / 2;
		const centerY = rect.height / 2;
		
		// Calculate rotation based on mouse position
		mouseX = ((x - centerX) / centerX) * depth * intensity;
		mouseY = ((centerY - y) / centerY) * depth * intensity;
	}
	
	function handleMouseEnter() {
		isHovering = true;
	}
	
	function handleMouseLeave() {
		isHovering = false;
		mouseX = 0;
		mouseY = 0;
	}
	
	onMount(() => {
		container.addEventListener('mousemove', handleMouseMove);
		container.addEventListener('mouseenter', handleMouseEnter);
		container.addEventListener('mouseleave', handleMouseLeave);
		
		return () => {
			container?.removeEventListener('mousemove', handleMouseMove);
			container?.removeEventListener('mouseenter', handleMouseEnter);
			container?.removeEventListener('mouseleave', handleMouseLeave);
		};
	});
</script>

<div 
	bind:this={container}
	class="card-3d-container"
	style="
		transform: 
			perspective(1000px) 
			rotateY({mouseX}deg) 
			rotateX({mouseY}deg)
			translateZ({isHovering ? 20 : 0}px)
			scale({isHovering ? 1.02 : 1});
		transition: transform {isHovering ? '0.1s' : '0.5s'} ease-out;
	"
>
	<!-- Background layer (furthest) -->
	<div class="layer layer-bg" style="transform: translateZ(-30px);">
		<slot name="background" />
	</div>
	
	<!-- Main content layer -->
	<div class="layer layer-main" style="transform: translateZ(0px);">
		<slot />
	</div>
	
	<!-- Foreground layer (closest) -->
	<div class="layer layer-fg" style="transform: translateZ(30px);">
		<slot name="foreground" />
	</div>
	
	<!-- Holographic shine effect -->
	<div 
		class="holographic-shine"
		style="
			background: radial-gradient(
				circle at {(mouseX / depth + 1) * 50}% {(1 - mouseY / depth) * 50}%,
				rgba(244, 197, 66, 0.3) 0%,
				rgba(124, 82, 149, 0.2) 30%,
				transparent 70%
			);
			opacity: {isHovering ? 1 : 0};
		"
	/>
</div>

<style lang="scss">
	.card-3d-container {
		position: relative;
		width: 100%;
		height: 100%;
		transform-style: preserve-3d;
		cursor: pointer;
	}
	
	.layer {
		position: absolute;
		width: 100%;
		height: 100%;
		transform-style: preserve-3d;
		backface-visibility: hidden;
		
		&-bg {
			opacity: 0.6;
			filter: blur(2px);
		}
		
		&-main {
			z-index: 2;
		}
		
		&-fg {
			z-index: 3;
			pointer-events: none;
		}
	}
	
	.holographic-shine {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		mix-blend-mode: overlay;
		transition: opacity 0.3s ease;
		z-index: 4;
	}
</style>
