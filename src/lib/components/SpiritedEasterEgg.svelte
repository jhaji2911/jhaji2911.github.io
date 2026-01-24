<script lang="ts">
	import { onMount } from 'svelte';
	
	let secretCodeSequence: string[] = [];
	const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
	let spiritActivated = false;
	let showMessage = false;
	
	// Easter Egg phrases from Spirited Away
	const spiritMessages = [
		"🌸 The bathhouse welcomes you... 🌸",
		"✨ Don't forget who you are ✨",
		"🎭 Ah... Ah... (No-Face appears) 🎭",
		"🐉 You're gonna get us all killed! - Haku 🐉",
		"🍜 Want to eat something delicious? 🍜",
		"⭐ I finally get a bouquet and it's a goodbye present... ⭐",
		"🎪 What's going on? Get back to work! - Yubaba 🎪"
	];
	
	let currentMessage = '';
	
	onMount(() => {
		const handleKeyPress = (e: KeyboardEvent) => {
			secretCodeSequence.push(e.key);
			if (secretCodeSequence.length > konamiCode.length) {
				secretCodeSequence.shift();
			}
			
			if (JSON.stringify(secretCodeSequence) === JSON.stringify(konamiCode)) {
				activateSpiritWorld();
				secretCodeSequence = [];
			}
		};
		
		// Easter Egg: Type "spirited" anywhere to activate
		let typedSequence = '';
		const handleSecretWord = (e: KeyboardEvent) => {
			typedSequence += e.key.toLowerCase();
			if (typedSequence.length > 8) {
				typedSequence = typedSequence.slice(-8);
			}
			
			if (typedSequence === 'spirited') {
				activateSpiritWorld();
				typedSequence = '';
			}
		};
		
		window.addEventListener('keydown', handleKeyPress);
		window.addEventListener('keypress', handleSecretWord);
		
		return () => {
			window.removeEventListener('keydown', handleKeyPress);
			window.removeEventListener('keypress', handleSecretWord);
		};
	});
	
	function activateSpiritWorld() {
		spiritActivated = true;
		currentMessage = spiritMessages[Math.floor(Math.random() * spiritMessages.length)];
		showMessage = true;
		
		// Add magical sparkles to body
		document.body.classList.add('spirit-world-active');
		
		setTimeout(() => {
			showMessage = false;
			setTimeout(() => {
				document.body.classList.remove('spirit-world-active');
			}, 1000);
		}, 4000);
	}
</script>

{#if showMessage}
	<div class="spirit-message" class:show={showMessage}>
		<div class="message-content">
			{currentMessage}
		</div>
	</div>
{/if}

<style lang="scss">
	.spirit-message {
		position: fixed;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%) scale(0.8);
		background: linear-gradient(135deg, 
			rgba(124, 82, 149, 0.95) 0%, 
			rgba(157, 107, 180, 0.95) 100%);
		color: var(--light-0);
		padding: 30px 50px;
		border-radius: 20px;
		font-size: 24px;
		font-weight: bold;
		text-align: center;
		z-index: 9999;
		opacity: 0;
		transition: all 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55);
		box-shadow: 
			0 10px 40px rgba(124, 82, 149, 0.6),
			0 0 80px rgba(244, 197, 66, 0.4),
			inset 0 0 20px rgba(255, 255, 255, 0.2);
		border: 3px solid var(--gold-seal);
		pointer-events: none;
		
		&.show {
			opacity: 1;
			transform: translate(-50%, -50%) scale(1);
		}
		
		.message-content {
			position: relative;
			text-shadow: 
				0 2px 4px rgba(0, 0, 0, 0.3),
				0 0 10px rgba(244, 197, 66, 0.5);
			letter-spacing: 2px;
			
			&::before,
			&::after {
				content: '✨';
				position: absolute;
				font-size: 30px;
				animation: sparkle-float 2s ease-in-out infinite;
			}
			
			&::before {
				left: -40px;
				top: -10px;
			}
			
			&::after {
				right: -40px;
				bottom: -10px;
				animation-delay: 1s;
			}
		}
	}
	
	@keyframes sparkle-float {
		0%, 100% {
			transform: translateY(0) rotate(0deg);
			opacity: 0.6;
		}
		50% {
			transform: translateY(-10px) rotate(180deg);
			opacity: 1;
		}
	}
	
	:global(body.spirit-world-active) {
		animation: spirit-pulse 2s ease-in-out;
	}
	
	@keyframes spirit-pulse {
		0%, 100% {
			filter: hue-rotate(0deg);
		}
		50% {
			filter: hue-rotate(20deg) brightness(1.1);
		}
	}
</style>
