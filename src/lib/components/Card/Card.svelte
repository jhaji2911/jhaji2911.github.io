<script lang="ts">
	import { convertNamedToHexColor, type NamedColor } from '$lib/utils/colors';
	import { changeColorOpacity, isHexColor } from '@riadh-adrani/utils';
	import { onMount } from 'svelte';
	import type { MouseEventHandler } from 'svelte/elements';

	let el: HTMLElement;

	export let color = '#ffffff00';

	export let margin = '0px';
	export let tiltDegree = 5;
	export let classes: Array<string> = [];
	export let href: undefined | string = undefined;
	export let bgImg: string | undefined = undefined;

	$: computedColor = isHexColor(color) ? color : convertNamedToHexColor(color as NamedColor);
	$: borderColor = changeColorOpacity(computedColor, 0.5);
	$: dropColor = changeColorOpacity(computedColor, 0.15);
	$: bgColor = changeColorOpacity(computedColor, 0.01);

	$: {
		if (el) {
			el.style.setProperty('--border-color', borderColor);
			el.style.setProperty('--drop-color', dropColor);
			el.style.setProperty('--bg-color', bgColor);
		}
	}

	// svelte typing is broken...
	const onHover: MouseEventHandler<HTMLDivElement> = (ev) => {
		const target = ev.currentTarget;

		const rect = target.getBoundingClientRect();

		const x = ev.clientX - rect.left;
		const y = ev.clientY - rect.top;

		el.style.setProperty('--drop-x', `${x}px`);
		el.style.setProperty('--drop-y', `${y}px`);

		const width = el.offsetWidth;
		const height = el.offsetHeight;

		const cX = rect.x + width / 2;
		const cY = rect.y + height / 2;

		const mX = ev.clientX - cX;
		const mY = ev.clientY - cY;

		// Enhanced 3D tilt with more dramatic effect
		const rY = ((tiltDegree * 1.5 * mX) / (width / 2)).toFixed(2);
		const rX = ((-1 * (tiltDegree * 1.5 * mY)) / (height / 2)).toFixed(2);

		el.style.setProperty('--rot-x', `${rX}deg`);
		el.style.setProperty('--rot-y', `${rY}deg`);
		
		// Add depth translation based on mouse position
		const translateZ = Math.sqrt(mX * mX + mY * mY) / 10;
		el.style.setProperty('--translate-z', `${translateZ}px`);
	};

	onMount(() => {
		el.style.setProperty('margin', margin);
		el.style.setProperty('--bg-img', bgImg ? `url(${bgImg})` : '');
	});
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<svelte:element
	this={href ? 'a' : 'div'}
	{href}
	bind:this={el}
	on:mousemove={onHover}
	class={`card text-inherit decoration-none inline-flex flex-col border-1px border-solid border-[var(--border)] rounded-15px duration relative ${classes.join(
		' '
	)}`}
	style:bgColor={'red'}
>
	<div class="card-bg-img flex-1 flex flex-col p-25px rounded-15px">
		<slot />
	</div>
</svelte:element>

<style lang="scss">
	.card {
		--border-color: transparent;
		--bg-color: transparent;
		--drop-color: transparent;

		--bg-img: url();

		--drop-x: 0;
		--drop-y: 0;

		--rot-x: 0;
		--rot-y: 0;
		--translate-z: 0;

		background: linear-gradient(90deg, var(--main) 0%, var(--main) 60%, var(--main-60) 100%),
			no-repeat right 40% / 40% var(--bg-img);

		/* Enhanced 3D effects */
		box-shadow: 
			0 10px 30px rgba(244, 197, 66, 0.1),
			0 2px 8px rgba(0, 0, 0, 0.2);
		transition: all 0.3s cubic-bezier(0.23, 1, 0.320, 1), box-shadow 0.4s ease;
		transform-style: preserve-3d;

		&-bg-img {
			position: relative;
			transform-style: preserve-3d;
			
			/* 3D depth layers */
			&::before {
				content: '';
				position: absolute;
				top: -5px;
				left: -5px;
				right: -5px;
				bottom: -5px;
				background: linear-gradient(
					135deg,
					rgba(244, 197, 66, 0.1) 0%,
					rgba(124, 82, 149, 0.1) 100%
				);
				border-radius: 15px;
				transform: translateZ(-10px);
				opacity: 0;
				transition: opacity 0.3s ease;
				pointer-events: none;
			}
			
			/* Bathhouse tile pattern overlay with 3D depth */
			&::after {
				content: '';
				position: absolute;
				top: 0;
				left: 0;
				right: 0;
				bottom: 0;
				background-image: 
					repeating-linear-gradient(
						45deg,
						transparent,
						transparent 10px,
						rgba(244, 197, 66, 0.03) 10px,
						rgba(244, 197, 66, 0.03) 11px
					);
				border-radius: 15px;
				pointer-events: none;
				opacity: 0;
				transition: opacity 0.3s ease;
				transform: translateZ(5px);
			}
			
			&:hover {
				background-color: var(--bg-color);
				background-image: radial-gradient(
					circle at var(--drop-x) var(--drop-y),
					var(--drop-color),
					transparent
				);
				
				&::before,
				&::after {
					opacity: 1;
				}
			}
		}

		&:hover {
			transform: 
				perspective(1200px) 
				rotateX(var(--rot-x)) 
				rotateY(var(--rot-y)) 
				translateZ(var(--translate-z))
				scale(1.02);
			border-color: var(--border-hover);
			
			/* Dramatic 3D shadow effect */
			box-shadow: 
				0 20px 60px rgba(244, 197, 66, 0.3), 
				0 0 40px rgba(124, 82, 149, 0.2),
				0 5px 15px rgba(0, 0, 0, 0.3),
				inset 0 1px 0 rgba(255, 255, 255, 0.1);
		}
	}
</style>
