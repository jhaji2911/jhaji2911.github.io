<script lang="ts">
	export let classes = '';
	
	// Easter Egg: Subtle magical shimmer effect
	let isHovering = false;
</script>

<h1
	class={`main-title font-[var(--title-f)] font-black tracking-[4px] text-center text-2.5em sm:text-[3em] md:text-[3.5em] lg:text-[4em] ${classes}`}
	style="background: linear-gradient(135deg, var(--main-text), var(--link), var(--accent-text-hover)); -webkit-background-clip: text; background-clip: text; background-size: 200% 200%;"
	on:mouseenter={() => isHovering = true}
	on:mouseleave={() => isHovering = false}
	title="Remember your name... 🌸"
>
	<slot />
</h1>

<style lang="scss">
	.main-title {
		position: relative;
		animation: bathhouse-shimmer 8s ease-in-out infinite;
		transition: all 0.3s ease;
		
		&:hover {
			animation: bathhouse-shimmer 2s ease-in-out infinite;
			filter: drop-shadow(0 0 10px rgba(244, 197, 66, 0.3));
		}
	}
</style>
