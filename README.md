# Field Survey

Nishant Jha's portfolio, drawn as a living topographic survey. Live at **https://jhaji2911.github.io/**

- **Hero:** contour lines computed live with marching squares over 3D Perlin noise. Move the cursor to raise the terrain.
- **The ride (A1):** the career as a scroll-driven motorcycle ride, Mumbai → the Western Ghats → Pune → NH48 → Bengaluru → off the map. The landscape, signboards, day/night cycle and the speedometer are all drawn in canvas. The bike has spring-damper suspension, and your scroll speed is its speed.
- **Expeditions (B2):** live canvas plates for the featured projects, plus a logbook of shorter ones.
- **Résumé (D4):** `resume.html` renders one data source through three lenses (Agentic AI, Full-stack, Systems). `resume-*.pdf` are printed from it.

No framework, no build step, no dependencies. Day and night themes, and `prefers-reduced-motion` is respected.

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

To regenerate the PDFs after editing `resume.html`, print each lens to A4 from Chrome (`resume.html?lens=agentic`, `fullstack`, `systems`).
The previous SvelteKit site is preserved at the `v1-svelte` tag.
