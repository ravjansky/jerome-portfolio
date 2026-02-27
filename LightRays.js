/**
 * LightRays — Pure WebGL light ray effect
 * No dependencies. No bundler needed.
 * Converted from the Vue/OGL component to vanilla WebGL.
 */
(function () {
  'use strict';

  class LightRays {
    constructor(canvas, options = {}) {
      if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
        console.warn('LightRays: No valid canvas element provided.');
        return;
      }

      this.canvas = canvas;
      this.options = {
        raysOrigin: 'top-center',
        raysColor: '#a8bbbb',
        raysSpeed: 1.5,
        lightSpread: 0.8,
        rayLength: 1.2,
        pulsating: false,
        fadeDistance: 1.0,
        saturation: 1.0,
        followMouse: true,
        mouseInfluence: 0.1,
        noiseAmount: 0.1,
        distortion: 0.05,
        ...options
      };

      this.rgbColor = this._hexToRgb(this.options.raysColor);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.mousePos = { x: 0.5, y: 0.5 };
      this.smoothMouse = { x: 0.5, y: 0.5 };
      this.running = true;
      this.startTime = performance.now();

      this._init();
    }

    _hexToRgb(hex) {
      const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return m
        ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255]
        : [1, 1, 1];
    }

    _getAnchorAndDir(origin, w, h) {
      const out = 0.2;
      switch (origin) {
        case 'top-left':      return { anchor: [0, -out * h], dir: [0, 1] };
        case 'top-right':     return { anchor: [w, -out * h], dir: [0, 1] };
        case 'left':          return { anchor: [-out * w, 0.5 * h], dir: [1, 0] };
        case 'right':         return { anchor: [(1 + out) * w, 0.5 * h], dir: [-1, 0] };
        case 'bottom-left':   return { anchor: [0, (1 + out) * h], dir: [0, -1] };
        case 'bottom-center': return { anchor: [0.5 * w, (1 + out) * h], dir: [0, -1] };
        case 'bottom-right':  return { anchor: [w, (1 + out) * h], dir: [0, -1] };
        default:              return { anchor: [0.5 * w, -out * h], dir: [0, 1] }; // top-center
      }
    }

    _init() {
      // Try WebGL2 first, fall back to WebGL1
      const gl = this.canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' })
              || this.canvas.getContext('webgl',  { alpha: true, antialias: false, powerPreference: 'high-performance' });

      if (!gl) {
        console.warn('LightRays: WebGL not available.');
        return;
      }

      this.gl = gl;

      // Compile shaders
      const vs = this._compileShader(gl, gl.VERTEX_SHADER, `
        attribute vec2 a_position;
        void main() {
          gl_Position = vec4(a_position, 0.0, 1.0);
        }
      `);

      const fs = this._compileShader(gl, gl.FRAGMENT_SHADER, `
        precision highp float;

        uniform float iTime;
        uniform vec2  iResolution;
        uniform vec2  rayPos;
        uniform vec2  rayDir;
        uniform vec3  raysColor;
        uniform float raysSpeed;
        uniform float lightSpread;
        uniform float rayLength;
        uniform float pulsating;
        uniform float fadeDistance;
        uniform float saturation;
        uniform vec2  mousePos;
        uniform float mouseInfluence;
        uniform float noiseAmount;
        uniform float distortion;

        float noise(vec2 st) {
          return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
        }

        float rayStrength(vec2 src, vec2 refDir, vec2 coord, float seedA, float seedB, float speed) {
          vec2 toCoord = coord - src;
          vec2 dirN = normalize(toCoord);
          float cosA = dot(dirN, refDir);
          float dAngle = cosA + distortion * sin(iTime * 2.0 + length(toCoord) * 0.01) * 0.2;
          float spread = pow(max(dAngle, 0.0), 1.0 / max(lightSpread, 0.001));
          float dist = length(toCoord);
          float maxDist = iResolution.x * rayLength;
          float lenFall = clamp((maxDist - dist) / maxDist, 0.0, 1.0);
          float fadeFall = clamp((iResolution.x * fadeDistance - dist) / (iResolution.x * fadeDistance), 0.5, 1.0);
          float pulse = pulsating > 0.5 ? (0.8 + 0.2 * sin(iTime * speed * 3.0)) : 1.0;
          float base = clamp(
            (0.45 + 0.15 * sin(dAngle * seedA + iTime * speed)) +
            (0.3 + 0.2 * cos(-dAngle * seedB + iTime * speed)),
            0.0, 1.0
          );
          return base * lenFall * fadeFall * spread * pulse;
        }

        void main() {
          vec2 coord = vec2(gl_FragCoord.x, iResolution.y - gl_FragCoord.y);

          vec2 fDir = rayDir;
          if (mouseInfluence > 0.0) {
            vec2 mScreen = mousePos * iResolution.xy;
            vec2 mDir = normalize(mScreen - rayPos);
            fDir = normalize(mix(rayDir, mDir, mouseInfluence));
          }

          vec4 r1 = vec4(1.0) * rayStrength(rayPos, fDir, coord, 36.2214, 21.11349, 1.5 * raysSpeed);
          vec4 r2 = vec4(1.0) * rayStrength(rayPos, fDir, coord, 22.3991, 18.0234, 1.1 * raysSpeed);

          vec4 fragColor = r1 * 0.5 + r2 * 0.4;

          if (noiseAmount > 0.0) {
            float n = noise(coord * 0.01 + iTime * 0.1);
            fragColor.rgb *= (1.0 - noiseAmount + noiseAmount * n);
          }

          float brightness = 1.0 - (coord.y / iResolution.y);
          fragColor.x *= 0.1 + brightness * 0.8;
          fragColor.y *= 0.3 + brightness * 0.6;
          fragColor.z *= 0.5 + brightness * 0.5;

          if (saturation != 1.0) {
            float gray = dot(fragColor.rgb, vec3(0.299, 0.587, 0.114));
            fragColor.rgb = mix(vec3(gray), fragColor.rgb, saturation);
          }

          fragColor.rgb *= raysColor;
          gl_FragColor = fragColor;
        }
      `);

      if (!vs || !fs) return;

      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error('LightRays: Program link failed:', gl.getProgramInfoLog(program));
        return;
      }

      this.program = program;
      gl.useProgram(program);

      // Full-screen quad (two triangles)
      const verts = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

      const posLoc = gl.getAttribLocation(program, 'a_position');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      // Cache uniform locations
      this.u = {};
      const names = [
        'iTime', 'iResolution', 'rayPos', 'rayDir', 'raysColor',
        'raysSpeed', 'lightSpread', 'rayLength', 'pulsating',
        'fadeDistance', 'saturation', 'mousePos', 'mouseInfluence',
        'noiseAmount', 'distortion'
      ];
      names.forEach(n => { this.u[n] = gl.getUniformLocation(program, n); });

      // Set static uniforms
      gl.uniform3fv(this.u.raysColor, this.rgbColor);
      gl.uniform1f(this.u.raysSpeed, this.options.raysSpeed);
      gl.uniform1f(this.u.lightSpread, this.options.lightSpread);
      gl.uniform1f(this.u.rayLength, this.options.rayLength);
      gl.uniform1f(this.u.pulsating, this.options.pulsating ? 1.0 : 0.0);
      gl.uniform1f(this.u.fadeDistance, this.options.fadeDistance);
      gl.uniform1f(this.u.saturation, this.options.saturation);
      gl.uniform1f(this.u.mouseInfluence, this.options.mouseInfluence);
      gl.uniform1f(this.u.noiseAmount, this.options.noiseAmount);
      gl.uniform1f(this.u.distortion, this.options.distortion);

      // Events
      this._onResize = this._resize.bind(this);
      window.addEventListener('resize', this._onResize, { passive: true });

      if (this.options.followMouse) {
        this._onMouse = this._mouseMove.bind(this);
        window.addEventListener('mousemove', this._onMouse, { passive: true });
      }

      this._resize();
      this._loop = this._render.bind(this);
      requestAnimationFrame(this._loop);
    }

    _compileShader(gl, type, src) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('LightRays: Shader compile error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    _resize() {
      if (!this.canvas || !this.gl) return;

      const parent = this.canvas.parentElement;
      if (!parent) return;

      const w = parent.clientWidth;
      const h = parent.clientHeight;

      this.canvas.width = w * this.dpr;
      this.canvas.height = h * this.dpr;
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';

      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      this.gl.uniform2f(this.u.iResolution, this.canvas.width, this.canvas.height);

      const { anchor, dir } = this._getAnchorAndDir(this.options.raysOrigin, this.canvas.width, this.canvas.height);
      this.gl.uniform2fv(this.u.rayPos, anchor);
      this.gl.uniform2fv(this.u.rayDir, dir);
    }

    _mouseMove(e) {
      const rect = this.canvas.getBoundingClientRect();
      this.mousePos.x = (e.clientX - rect.left) / rect.width;
      this.mousePos.y = (e.clientY - rect.top) / rect.height;
    }

    _render(now) {
      if (!this.running || !this.gl) return;

      const gl = this.gl;
      const t = (now - this.startTime) * 0.001;

      gl.uniform1f(this.u.iTime, t);

      // Smooth mouse lerp
      if (this.options.followMouse && this.options.mouseInfluence > 0) {
        const s = 0.92;
        this.smoothMouse.x = this.smoothMouse.x * s + this.mousePos.x * (1 - s);
        this.smoothMouse.y = this.smoothMouse.y * s + this.mousePos.y * (1 - s);
        gl.uniform2f(this.u.mousePos, this.smoothMouse.x, this.smoothMouse.y);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      requestAnimationFrame(this._loop);
    }

    destroy() {
      this.running = false;
      window.removeEventListener('resize', this._onResize);
      if (this._onMouse) window.removeEventListener('mousemove', this._onMouse);

      if (this.gl) {
        const ext = this.gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
      }
    }
  }

  // Expose globally
  window.LightRays = LightRays;
})();