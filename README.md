# Primes_Game

An interactive web-based visualizer for Prime Walks, implemented with a high-contrast Neo-Brutalist design system.

The application computes mathematical paths in real-time using a prime number sieve, rendering coordinate paths on a 2D canvas with customizable gradients, zoom/pan navigation, animation controls, and image export capabilities.

---

## Gallery

| | |
| :---: | :---: |
| ![Walk 1](Snímek%20obrazovky%202026-07-03%20210106.png) | ![Walk 2](Snímek%20obrazovky%202026-07-03%20210131.png) |
| ![Walk 3](Snímek%20obrazovky%202026-07-03%20210141.png) | ![Walk 4](Snímek%20obrazovky%202026-07-03%20211733.png) |
| ![Walk 5](Snímek%20obrazovky%202026-07-03%20212207.png) | |

---

## Features

- **Performance**: High-speed path generation for millions of steps utilizing an allocated Uint8Array sieve and chunked segment rendering.
- **Camera Navigation**: Real-time panning and cursor-relative zoom with mouse wheel and touch gestures.
- **Customization**: Choice of 8 color gradient themes and adjustable neon glow intensity.
- **Controls**: Interactive play, pause, step-by-step drawing, and speed adjustments.
- **Export**: Offscreen high-resolution canvas rendering to export clean PNG images cropped to the walk's bounding box.
- **Layout**: Fully responsive layout optimized for mobile and desktop screens.

---

## Technical Concept

The application plots a coordinate path starting at (0, 0):
1. For each step `n`, the walk moves one unit forward in the current direction.
2. If `n` is a prime number (identified via the Sieve of Eratosthenes), the direction rotates 90 degrees (either Clockwise or Counter-Clockwise depending on configuration).
3. The color transition represents progress along the path from `t = 0` to `t = 1`.

---

## Setup and Usage

The project is client-side only and has no external build dependencies.

Open `index.html` directly in any modern web browser.
