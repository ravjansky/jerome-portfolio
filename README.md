# Jerome Caras - Web Portfolio

This is the source code for the personal portfolio of Jerome Caras, Senior Graphic & Web Designer, based in Olongapo, Philippines. 

**Live Site:** [jeromecaras.pages.dev](https://jeromecaras.pages.dev)

## Architecture & Technology
The portfolio was built prioritizing a cinematic, "GODTIER" generative aesthetic featuring:
- **Vanilla HTML/CSS/JS**: A zero-build-step, pure frontend architecture for immediate deployment and instant load times.
- **WebGL Background (OGL)**: A custom Vanilla JS port of a Vue LightRays component running via the lightweight `ogl` library, providing a high-performance, mouse-reactive background in the hero section.
- **Lenis Smooth Scroll**: Buttery smooth, momentum-based scrolling.
- **GSAP (GreenSock)**: Professional-grade scroll triggers, staggered text reveals, and parallax animations.
- **Responsive CSS Grids & Columns**: Managing complex layout asymmetries and masonry galleries optimally.

## Key Features
- **Dynamic Mouse-Reactive WebGL Hero**: Custom light rays that follow user interaction natively painted on the canvas.
- **Scroll-Jack Prevention**: A unique approach to embedding 3rd party Facebook `iframes` inside a Lenis smooth-scroll environment. Custom overlays block the native `iframe` scroll jacking while preserving the click-to-view functionality.
- **Cinematic Typography & Layout**: High contrast, extreme intentional whitespace, and editorial typography scaling using `clamp()` for perfect responsiveness.

## Installation / Local Development

1. Clone the repository
2. Install dependencies (only required for the WebGL `ogl` library):
   ```bash
   npm install
   ```
3. Because the WebGL script (`LightRays.js`) operates as an ES6 module (`<script type="module">`), you cannot just open `index.html` directly from the file system. You need a local server.
4. Run a local server (e.g., using python, PHP, or an npm package like `serve` or `live-server`):
   ```bash
   npx serve .
   ```

## Design Identity
*We are created to be creatives.* — ZION Designs
