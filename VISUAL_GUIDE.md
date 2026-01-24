# 🎨 Spirited Away Visual Guide

## Quick Reference for Theme Colors & Effects

### 🌙 Dark Mode (Bathhouse Night)
The mysterious, enchanting atmosphere of the bathhouse after dark.

**Background Layers:**
- Deep night sky: `#0a0e1a`
- Bathhouse shadow: `#1a1f3a`
- Spirit world twilight: `#1e2642`
- Twilight depths: `#2a3154`

**Text Colors:**
- Main text: Paper lantern white
- Accent text: Soft twilight tones
- Links: Enchanted purple glow

### ☀️ Light Mode (Bathhouse Day)
Warm, inviting golden hour at the bathhouse.

**Background Layers:**
- Paper lantern white: `#fef9f0`
- Warm bathhouse interior: `#f5e6d3`
- Soft tatami: `#ebd9c5`
- Bathhouse gold trim: `#e0ccb8`

**Text Colors:**
- Main text: Deep shadow
- Accent text: Wooden tones
- Links: Spirit realm purple

### 🎭 Character-Inspired Colors

```scss
// Available throughout the app
var(--no-face)        // #2d2838 - Mysterious purple-gray
var(--soot-sprite)    // #1a1a1a - Carbon black with white eyes
var(--haku-dragon)    // #e8f4f8 - Pale blue shimmer
var(--radish-spirit)  // #d4f1d4 - Gentle green
var(--bathhouse-red)  // #c73e4a - Yubaba's signature red
var(--gold-seal)      // #d4a435 - Magical gold
```

### ✨ Interactive Effects

| Element | Effect | Trigger |
|---------|--------|---------|
| Cards | Lantern glow | Hover |
| Title | Bathhouse shimmer | Hover |
| Soot Sprites | Float animation | Always active |
| No-Face | Slide in | Scroll > 300px |
| Background | Tile pattern | Subtle overlay |
| Cursor | Soot sprite | Magic mode (triple-click) |

### 🎪 Animation Timing

```scss
float-soot:        8s ease-in-out infinite
lantern-glow:      Pulsing every 2-3 seconds
bathhouse-shimmer: 8s normal, 2s on hover
no-face-lurk:      0.5s slide-in
spirit-fade:       Gentle 2s pulse
```

### 📐 Layout Breakpoints

The bathhouse adapts to all screen sizes:

- **Desktop** (>1200px): Full bathhouse view
- **Tablet** (768px-1200px): Comfortable scrolling
- **Mobile** (<768px): Vertical spirit world journey

### 🎨 Using Theme Colors in Components

```svelte
<!-- In your Svelte components -->
<div style="background: var(--bathhouse-red);">
  Yubaba's office
</div>

<div style="color: var(--gold-seal);">
  Magical gold text
</div>

<div class="ghibli-sparkle">
  Hover me for sparkles! ✨
</div>
```

### 🌊 Gradient Patterns

**Main Title Gradient:**
```scss
background: linear-gradient(135deg, 
  var(--main-text),     // Start
  var(--link),          // Middle
  var(--accent-text-hover) // End
);
```

**Card Shadow (Lantern Glow):**
```scss
box-shadow: 
  0 4px 20px rgba(244, 197, 66, 0.25),  // Golden glow
  0 0 30px rgba(124, 82, 149, 0.15);    // Purple spirit aura
```

### 🎭 Component Classes

Use these special classes for Ghibli effects:

```scss
.spirited-background    // Adds tile pattern overlay
.spirited-cursor        // Soot sprite cursor
.ghibli-sparkle         // Sparkle on hover
.no-face-easter-egg     // The lurking No-Face
.soot-sprite            // Individual floating sprite
```

### 🌸 Best Practices

1. **Subtle is Better**: Effects should enhance, not distract
2. **Respect the Palette**: Stick to defined Spirited Away colors
3. **Animation Timing**: Keep animations slow and gentle (2s+)
4. **Accessibility**: Maintain readable contrast ratios
5. **Performance**: Use CSS animations over JavaScript when possible

### 🎨 Color Combination Tips

**For Cards:**
- Border: `var(--border)` with `var(--border-hover)`
- Glow: Gold (`#f4c542`) at low opacity (0.1-0.3)
- Background: Main with subtle gradient

**For Text:**
- Headings: Main text with title shimmer
- Body: Secondary text for readability
- Links: Spirit purple with hover transition

**For Accents:**
- Success: Forest spirit green
- Warning: Bathhouse red
- Info: Haku dragon blue
- Special: Gold seal

### 📱 Responsive Magic

```scss
@media (max-width: 768px) {
  // Reduce soot sprite count for performance
  // Simplify animations
  // Maintain magic, optimize delivery
}
```

---

**Pro Tip**: The best Ghibli experiences are felt, not just seen. Every animation should evoke the gentle, magical feeling of Spirited Away. 🌸✨
