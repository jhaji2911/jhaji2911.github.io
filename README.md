# Field Survey

Nishant Jha's portfolio, drawn as a living topographic survey. Live at **https://jhaji2911.github.io/**

- **Hero:** contour lines computed live with marching squares over 3D Perlin noise. Move the cursor to raise the terrain.
- **The ride (A1):** the career as a scroll-driven motorcycle ride from Mumbai through the Western Ghats and Pune to Bengaluru. The rider walks out of the garage and mounts the bike, then at the end dismounts and waves. The rider is a jointed figure posed with two-bone IK, and the bike has spring-damper suspension. Your scroll speed is the bike's speed.
- **Expeditions (B2):** live canvas plates for the featured projects, plus a logbook of shorter ones.
- **Résumé (D4):** `resume.html`, with `Nishant-Jha-Resume.pdf` printed from it.

No framework, no build step, no dependencies. Day and night themes, and `prefers-reduced-motion` is respected.

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

After editing `resume.html`, regenerate the PDF by printing it to A4 from Chrome and saving it as `Nishant-Jha-Resume.pdf`.
The previous SvelteKit site is preserved at the `v1-svelte` tag.
