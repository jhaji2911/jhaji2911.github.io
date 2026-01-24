# 🌸 Developer Cheatsheet - Spirited Away Theme

Quick reference for developers working with the Spirited Away portfolio theme.

## 🎨 Quick Color Reference

```scss
// Copy-paste ready color values

// Character Colors
#2d2838  // No-Face purple-gray
#1a1a1a  // Soot sprite black
#e8f4f8  // Haku dragon blue
#d4f1d4  // Radish spirit green
#c73e4a  // Bathhouse/Yubaba red
#d4a435  // Gold seal/coins

// Spirit World
#9d6bb4  // Enchanted purple (links)
#7c5295  // Deep spirit purple
#6fbc7f  // Kodama glow green
#6a9fdb  // Spirit river blue

// Dark Bathhouse
#0a0e1a  // Night sky
#1a1f3a  // Deep shadow
#1e2642  // Twilight

// Light Bathhouse
#fef9f0  // Paper lantern white
#f5e6d3  // Warm interior
#ebd9c5  // Soft tatami
```

## 🎭 CSS Variable Quick Access

```css
/* Use in any component */
var(--no-face)
var(--soot-sprite)
var(--haku-dragon)
var(--radish-spirit)
var(--bathhouse-red)
var(--gold-seal)
```

## ✨ Ready-to-Use Animation Classes

```html
<!-- Add these classes to elements -->
<div class="spirited-background">  <!-- Tile pattern overlay -->
<div class="spirited-cursor">      <!-- Soot sprite cursor -->
<div class="ghibli-sparkle">       <!-- Sparkle on hover -->
```

## 🎪 Animation Names

```css
animation: float-soot 8s ease-in-out infinite;
animation: lantern-glow 2s ease-in-out infinite;
animation: bathhouse-shimmer 8s linear infinite;
animation: no-face-lurk 10s ease-in-out infinite;
animation: spirit-fade 2s ease-in-out infinite;
animation: dragon-flow 15s ease infinite;
```

## 🎯 Easter Egg Triggers

```javascript
// Type anywhere on page
"spirited"

// Konami code
↑ ↑ ↓ ↓ ← → ← → B A

// Triple click
document.addEventListener('click', ...)

// Scroll threshold
window.scrollY > 300
```

## 🔧 Common Patterns

### Card with Lantern Glow
```scss
.my-card {
  box-shadow: 0 2px 8px rgba(244, 197, 66, 0.1);
  transition: box-shadow 0.4s ease;
  
  &:hover {
    box-shadow: 
      0 4px 20px rgba(244, 197, 66, 0.25),
      0 0 30px rgba(124, 82, 149, 0.15);
  }
}
```

### Magical Text Shimmer
```scss
.shimmer-text {
  background: linear-gradient(135deg, 
    var(--main-text),
    var(--link),
    var(--accent-text-hover)
  );
  background-size: 200% 200%;
  -webkit-background-clip: text;
  background-clip: text;
  animation: bathhouse-shimmer 8s ease-in-out infinite;
}
```

### Floating Element
```scss
.float-element {
  animation: float-soot 8s ease-in-out infinite;
}
```

## 📝 Adding New Easter Eggs

### In Layout Component
```svelte
<script>
  let secretActivated = false;
  
  onMount(() => {
    const handleSpecialKey = (e) => {
      if (e.key === 'yourkey') {
        secretActivated = true;
        console.log('🌸 Secret found! 🌸');
      }
    };
    window.addEventListener('keypress', handleSpecialKey);
    return () => window.removeEventListener('keypress', handleSpecialKey);
  });
</script>
```

### Console Easter Egg
```javascript
console.log(
  '%cYour Message',
  'font-size: 20px; color: #c73e4a; font-weight: bold;'
);
```

## 🎨 Ghibli Color Combinations

**Yubaba's Office** (bold & authoritative)
```
Background: #1a1f3a
Accent: #c73e4a
Gold: #d4a435
```

**Haku's River** (calm & mysterious)
```
Background: #1e2642
Water: #6a9fdb
Foam: #e8f4f8
```

**Soot Sprite Boiler Room** (cozy & dark)
```
Background: #0a0e1a
Sprites: #1a1a1a
Eyes: #ffffff
```

**Zeniba's Cottage** (warm & peaceful)
```
Background: #f5e6d3
Green: #d4f1d4
Gold: #d4a435
```

## 🚀 Performance Tips

```javascript
// Use CSS animations over JS
// ✅ Good
.element { animation: float-soot 8s ease-in-out infinite; }

// ❌ Avoid
setInterval(() => { /* move element */ }, 16);

// Limit particle count on mobile
const spriteCount = window.innerWidth > 768 ? 15 : 8;

// Use will-change for animated elements
.animated { will-change: transform, opacity; }
```

## 🐛 Common Issues & Fixes

**Soot sprites not showing?**
```javascript
// Check z-index
.soot-sprite { z-index: 1; }
```

**Animations too fast/slow?**
```scss
// Adjust timing
animation: float-soot 12s ease-in-out infinite; // Slower
```

**Colors not applying?**
```scss
// Make sure theme is loaded
:root[data-theme='dark'] { /* colors */ }
```

## 📦 File Locations

```
Theme Files:
├── src/lib/index.scss          // Main theme & animations
├── src/routes/+layout.svelte   // Soot sprites & No-Face
├── src/lib/components/
│   └── SpiritedEasterEgg.svelte // Secret code handler
│
Content:
├── src/lib/data/home.ts        // Homepage content
├── src/lib/data/app.ts         // Site title
└── src/app.html                // Meta tags
```

## 🎯 Quick Commands

```bash
# Development
npm run dev

# Build
npm run build

# Preview build
npm run preview

# Check types
npm run check
```

## 🌸 Adding More Spirited Away Elements

### New Character Theme
1. Pick colors from film scenes
2. Add CSS variables to `:root`
3. Create animation keyframes
4. Add to relevant components

### New Easter Egg
1. Choose trigger (key, scroll, click)
2. Add handler in `+layout.svelte`
3. Create visual effect
4. Document in `SPIRITED_AWAY_EASTER_EGGS.md`

## 💡 Pro Tips

- Keep animations subtle (2s+ duration)
- Use opacity 0.1-0.3 for overlays
- Test in both dark/light modes
- Mobile-first for new features
- Always add descriptive comments

---

**Remember**: Every element should feel magical but never overwhelming. ✨

*"The name is everything in this world."* - Use meaningful class names! 🏮
