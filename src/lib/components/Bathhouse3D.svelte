<script lang="ts">
	import { onMount } from 'svelte';
	
	let time = 0;
	let mouseX = 0.5;
	let mouseY = 0.5;
	
	interface Lantern {
		x: number;
		y: number;
		z: number;
		scale: number;
		speed: number;
		phase: number;
	}
	
	let lanterns: Lantern[] = [];
	
	onMount(() => {
		// Generate floating lanterns
		lanterns = Array.from({ length: 20 }, (_, i) => ({
			x: Math.random() * 100,
			y: Math.random() * 100,
			z: Math.random() * 300 - 150,
			scale: 0.5 + Math.random() * 1,
			speed: 0.3 + Math.random() * 0.7,
			phase: Math.random() * Math.PI * 2
		}));
		
		let animationFrame: number;
		const animate = () => {
			time += 0.01;
			animationFrame = requestAnimationFrame(animate);
		};
		animate();
		
		const handleMouseMove = (e: MouseEvent) => {
			mouseX = e.clientX / window.innerWidth;
			mouseY = e.clientY / window.innerHeight;
		};
		
		window.addEventListener('mousemove', handleMouseMove);
		
		return () => {
			cancelAnimationFrame(animationFrame);
			window.removeEventListener('mousemove', handleMouseMove);
		};
	});
	
	function getLanternTransform(lantern: Lantern): string {
		const floatY = Math.sin(time * lantern.speed + lantern.phase) * 20;
		const floatX = Math.cos(time * lantern.speed * 0.5 + lantern.phase) * 10;
		const rotateY = mouseX * 30 - 15;
		const rotateX = (1 - mouseY) * 20 - 10;
		
		return `
			translate3d(
				calc(${lantern.x}% + ${floatX}px),
				calc(${lantern.y}% + ${floatY}px),
				${lantern.z}px
			)
			rotateY(${rotateY}deg)
			rotateX(${rotateX}deg)
			scale(${lantern.scale})
		`;
	}
	
	function getLanternOpacity(lantern: Lantern): number {
		const pulse = (Math.sin(time * 2 + lantern.phase) + 1) * 0.5;
		return 0.5 + pulse * 0.5;
	}
</script>

<div class="bathhouse-3d-scene">
	<!-- 3D Bathhouse structure -->
	<div 
		class="bathhouse-structure"
		style="
			transform: 
				rotateY({(mouseX - 0.5) * 15}deg) 
				rotateX({(0.5 - mouseY) * 10}deg)
				translateZ(0);
		"
	>
		<!-- Main building layers -->
		<div class="building-layer layer-back" style="transform: translateZ(-100px);">
			<div class="roof"></div>
			<div class="walls"></div>
		</div>
		
		<div class="building-layer layer-mid" style="transform: translateZ(-50px);">
			<div class="roof"></div>
			<div class="walls"></div>
		</div>
		
		<div class="building-layer layer-front" style="transform: translateZ(0);">
			<div class="roof"></div>
			<div class="walls"></div>
			<div class="entrance"></div>
		</div>
	</div>
	
	<!-- Floating lanterns -->
	{#each lanterns as lantern}
		<div 
			class="floating-lantern"
			style="
				transform: {getLanternTransform(lantern)};
				opacity: {getLanternOpacity(lantern)};
			"
		>
			<div class="lantern-glow"></div>
			<div class="lantern-body"></div>
			<div class="lantern-light"></div>
		</div>
	{/each}
	
	<!-- Spirit particles -->
	<div class="spirit-particles">
		{#each Array(30) as _, i}
			<div 
				class="spirit-particle"
				style="
					left: {Math.random() * 100}%;
					top: {Math.random() * 100}%;
					animation-delay: {Math.random() * 5}s;
					animation-duration: {5 + Math.random() * 10}s;
				"
			/>
		{/each}
	</div>
</div>

<style lang="scss">
	.bathhouse-3d-scene {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		perspective: 2000px;
		perspective-origin: 50% 50%;
		transform-style: preserve-3d;
		pointer-events: none;
		z-index: -10;
		overflow: hidden;
	}
	
	.bathhouse-structure {
		position: absolute;
		top: 50%;
		left: 50%;
		transform-style: preserve-3d;
		transition: transform 0.2s ease-out;
		opacity: 0.15;
		filter: blur(1px);
	}
	
	.building-layer {
		position: absolute;
		transform-style: preserve-3d;
		
		.roof {
			width: 400px;
			height: 80px;
			background: linear-gradient(135deg, var(--bathhouse-red) 0%, #a32e3a 100%);
			clip-path: polygon(10% 0%, 90% 0%, 100% 100%, 0% 100%);
			position: relative;
			transform: translateX(-200px) translateY(-150px);
			box-shadow: 0 10px 30px rgba(199, 62, 74, 0.3);
			
			&::after {
				content: '';
				position: absolute;
				top: 0;
				left: 0;
				right: 0;
				height: 20px;
				background: linear-gradient(90deg, transparent, rgba(244, 197, 66, 0.3), transparent);
			}
		}
		
		.walls {
			width: 360px;
			height: 200px;
			background: linear-gradient(180deg, #2a3154 0%, #1e2642 100%);
			transform: translateX(-180px) translateY(-70px);
			border: 2px solid rgba(244, 197, 66, 0.2);
			box-shadow: inset 0 0 30px rgba(0, 0, 0, 0.5);
			
			&::before {
				content: '';
				position: absolute;
				top: 30px;
				left: 50%;
				transform: translateX(-50%);
				width: 80%;
				height: 120px;
				background: 
					repeating-linear-gradient(0deg, transparent, transparent 39px, rgba(244, 197, 66, 0.1) 39px, rgba(244, 197, 66, 0.1) 40px),
					repeating-linear-gradient(90deg, transparent, transparent 39px, rgba(244, 197, 66, 0.1) 39px, rgba(244, 197, 66, 0.1) 40px);
			}
		}
		
		.entrance {
			position: absolute;
			bottom: 0;
			left: 50%;
			transform: translateX(-50%);
			width: 60px;
			height: 100px;
			background: linear-gradient(180deg, rgba(244, 197, 66, 0.3) 0%, rgba(199, 62, 74, 0.2) 100%);
			border-radius: 30px 30px 0 0;
			box-shadow: 
				0 0 20px rgba(244, 197, 66, 0.5),
				inset 0 0 20px rgba(0, 0, 0, 0.7);
		}
		
		&.layer-back {
			opacity: 0.3;
			filter: blur(2px);
		}
		
		&.layer-mid {
			opacity: 0.6;
			filter: blur(1px);
		}
		
		&.layer-front {
			opacity: 1;
		}
	}
	
	.floating-lantern {
		position: absolute;
		width: 40px;
		height: 60px;
		transform-style: preserve-3d;
		transition: transform 0.1s linear;
		filter: drop-shadow(0 0 10px rgba(244, 197, 66, 0.6));
	}
	
	.lantern-body {
		position: absolute;
		width: 100%;
		height: 100%;
		background: linear-gradient(180deg, 
			rgba(244, 197, 66, 0.8) 0%,
			rgba(199, 62, 74, 0.6) 50%,
			rgba(244, 197, 66, 0.8) 100%
		);
		border-radius: 20px;
		border: 2px solid rgba(244, 197, 66, 0.9);
		
		&::before, &::after {
			content: '';
			position: absolute;
			left: 50%;
			transform: translateX(-50%);
			width: 60%;
			height: 8px;
			background: var(--gold-seal);
			border-radius: 4px;
		}
		
		&::before { top: 10px; }
		&::after { bottom: 10px; }
	}
	
	.lantern-light {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 20px;
		height: 30px;
		background: radial-gradient(
			ellipse at center,
			rgba(255, 255, 200, 0.9) 0%,
			rgba(244, 197, 66, 0.6) 40%,
			transparent 70%
		);
		animation: lantern-flicker 3s ease-in-out infinite;
	}
	
	.lantern-glow {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 80px;
		height: 80px;
		background: radial-gradient(
			circle at center,
			rgba(244, 197, 66, 0.4) 0%,
			rgba(244, 197, 66, 0.2) 40%,
			transparent 70%
		);
		animation: glow-pulse 2s ease-in-out infinite;
	}
	
	.spirit-particles {
		position: absolute;
		width: 100%;
		height: 100%;
	}
	
	.spirit-particle {
		position: absolute;
		width: 4px;
		height: 4px;
		background: radial-gradient(circle, rgba(157, 107, 180, 0.8), transparent);
		border-radius: 50%;
		animation: particle-float infinite ease-in-out;
		opacity: 0;
	}
	
	@keyframes lantern-flicker {
		0%, 100% { opacity: 1; }
		50% { opacity: 0.8; }
	}
	
	@keyframes glow-pulse {
		0%, 100% { 
			transform: translate(-50%, -50%) scale(1);
			opacity: 0.6;
		}
		50% { 
			transform: translate(-50%, -50%) scale(1.2);
			opacity: 0.8;
		}
	}
	
	@keyframes particle-float {
		0% {
			transform: translateY(0) translateX(0) scale(0);
			opacity: 0;
		}
		10% {
			opacity: 0.8;
			transform: scale(1);
		}
		50% {
			transform: translateY(-300px) translateX(50px) scale(1);
			opacity: 0.6;
		}
		100% {
			transform: translateY(-600px) translateX(100px) scale(0.5);
			opacity: 0;
		}
	}
</style>
