<script lang="ts">
	import { onMount } from 'svelte';
	
	let scrollY = 0;
	let mouseX = 0;
	let mouseY = 0;
	let windowWidth = 0;
	let windowHeight = 0;
	
	// Parallax layers with different speeds and depths
	const layers = [
		{ id: 'far-mountains', speed: 0.1, depth: -200, opacity: 0.3 },
		{ id: 'bathhouse-bg', speed: 0.3, depth: -100, opacity: 0.5 },
		{ id: 'floating-lanterns', speed: 0.5, depth: -50, opacity: 0.7 },
		{ id: 'main-content', speed: 1, depth: 0, opacity: 1 },
		{ id: 'spirit-mist', speed: 1.5, depth: 50, opacity: 0.4 },
		{ id: 'soot-sprites-fg', speed: 2, depth: 100, opacity: 0.6 }
	];
	
	onMount(() => {
		windowWidth = window.innerWidth;
		windowHeight = window.innerHeight;
		
		const handleScroll = () => {
			scrollY = window.scrollY;
		};
		
		const handleMouseMove = (e: MouseEvent) => {
			mouseX = (e.clientX / windowWidth - 0.5) * 100;
			mouseY = (e.clientY / windowHeight - 0.5) * 100;
		};
		
		const handleResize = () => {
			windowWidth = window.innerWidth;
			windowHeight = window.innerHeight;
		};
		
		window.addEventListener('scroll', handleScroll);
		window.addEventListener('mousemove', handleMouseMove);
		window.addEventListener('resize', handleResize);
		
		return () => {
			window.removeEventListener('scroll', handleScroll);
			window.removeEventListener('mousemove', handleMouseMove);
			window.removeEventListener('resize', handleResize);
		};
	});
</script>

<div class="parallax-scene">
	<div class="parallax-layer layer-far-mountains" style="transform: translateY({scrollY * -0.4}px) translateX({mouseX * 0.1}px) translateZ(-200px); opacity: 0.3;">
		<!-- Far mountains layer -->
	</div>
	
	<div class="parallax-layer layer-bathhouse-bg" style="transform: translateY({scrollY * -0.2}px) translateX({mouseX * 0.3}px) translateZ(-100px); opacity: 0.5;">
		<!-- Bathhouse background -->
	</div>
	
	<div class="parallax-layer layer-floating-lanterns" style="transform: translateY({scrollY * 0}px) translateX({mouseX * 0.5}px) translateZ(-50px); opacity: 0.7;">
		<!-- Floating lanterns layer -->
	</div>
	
	<div class="parallax-layer layer-main-content" style="transform: translateY(0) translateX(0) translateZ(0px); opacity: 1;">
		<slot />
	</div>
	
	<div class="parallax-layer layer-spirit-mist" style="transform: translateY({scrollY * 0.5}px) translateX({mouseX * 1.5}px) translateZ(50px); opacity: 0.4;">
		<!-- Spirit mist layer -->
	</div>
	
	<div class="parallax-layer layer-soot-sprites-fg" style="transform: translateY({scrollY * 1}px) translateX({mouseX * 2}px) translateZ(100px); opacity: 0.6;">
		<!-- Foreground soot sprites -->
	</div>
</div>

<style lang="scss">
	.parallax-scene {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		perspective: 1000px;
		transform-style: preserve-3d;
		z-index: 0;
	}
	
	.parallax-layer {
		position: absolute;
		width: 100%;
		height: 100%;
		transform-style: preserve-3d;
		transition: transform 0.1s ease-out;
		
		&.layer-far-mountains {
			background: linear-gradient(180deg, 
				transparent 0%, 
				rgba(124, 82, 149, 0.1) 100%
			);
		}
		
		&.layer-bathhouse-bg {
			&::before {
				content: '';
				position: absolute;
				bottom: 0;
				left: 0;
				right: 0;
				height: 60%;
				background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600"><path d="M0 400 Q300 350 600 400 T1200 400 L1200 600 L0 600 Z" fill="%231a1f3a" opacity="0.3"/></svg>') no-repeat bottom center;
				background-size: cover;
			}
		}
		
		&.layer-floating-lanterns {
			pointer-events: none;
		}
		
		&.layer-main-content {
			position: relative;
			z-index: 10;
		}
		
		&.layer-spirit-mist {
			background: radial-gradient(
				ellipse at 50% 60%,
				rgba(157, 107, 180, 0.15) 0%,
				transparent 60%
			);
			animation: mist-drift 20s ease-in-out infinite;
		}
		
		&.layer-soot-sprites-fg {
			mix-blend-mode: screen;
		}
	}
	
	@keyframes mist-drift {
		0%, 100% {
			transform: translateX(0);
			opacity: 0.3;
		}
		50% {
			transform: translateX(30px);
			opacity: 0.5;
		}
	}
</style>
