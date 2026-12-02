# Field Survey

Nishant Jha's portfolio, drawn as a living topographic survey. Live at
**https://jhaji2911.github.io/my-portfolio-svelte/**

- **Hero:** contour lines computed live with marching squares over 3D Perlin noise. Move the cursor to raise the terrain. The readout gives coordinates and elevation, and the compass tracks you.
- **The route (A1):** the career is a mountain road. Scroll to draw it, and a rider follows. An odometer shows how far you've come.
- **Expeditions (B2):** every featured project has a plate drawn live in canvas: a cyclic cellular automaton for the multiverse, residents meeting in town, a mesh rerouting around a dead node, ghost tokens swapped at the proxy.
- **Instruments (C3)** is a map legend, and **Base camp (D4)** is the way to get in touch.

No framework, no build step, no dependencies: `index.html`, `styles.css` and `main.js`.
Day and night themes, `prefers-reduced-motion` respected, and animation pauses when it's offscreen.

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

Edit content directly in `index.html`. The previous SvelteKit site is preserved at the `v1-svelte` tag.
