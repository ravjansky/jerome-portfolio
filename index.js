/**
 * ZION Designs — Main JS
 * Motion system: only --ease-signature, --ease-smooth, --ease-float
 */

// Easing tokens — the only three we use
const EASE = {
  signature: 'cubic-bezier(0.22, 1, 0.36, 1)',
  smooth:    'cubic-bezier(0.4, 0.0, 0.2, 1)',
  float:     'cubic-bezier(0.25, 0.8, 0.25, 1)'
};

document.addEventListener('DOMContentLoaded', () => {

  // --- Initialize WebGL Light Rays ---
  const raysCanvas = document.getElementById('hero-rays-canvas');
  if (raysCanvas && window.LightRays) {
    new LightRays(raysCanvas, {
      raysOrigin: 'top-center',
      raysColor: '#a8bbbb',
      raysSpeed: 1.5,
      lightSpread: 0.8,
      rayLength: 1.2,
      followMouse: true,
      mouseInfluence: 0.1,
      noiseAmount: 0.1,
      distortion: 0.05
    });
  }

  // --- Initialize Lenis smooth scroll ---
  const lenis = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 1,
    smoothWheel: true
  });

  // Sync Lenis ↔ GSAP ScrollTrigger
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  
  // Register GSAP plugins
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

  // --- Respect reduced motion ---
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Loader fade-out
  const loaderEl = document.querySelector('.loader-overlay');

  if (prefersReducedMotion) {
    // Skip all animations, show everything immediately
    if (loaderEl) loaderEl.style.display = 'none';
    showAllContent();
    return;
  }

  // Animated loader exit
  gsap.to(loaderEl, {
    opacity: 0,
    duration: 1,
    ease: EASE.smooth,
    onComplete: () => {
      loaderEl.style.display = 'none';
      initAnimations();
    }
  });

  /**
   * For reduced-motion: just make everything visible, no animations
   */
  function showAllContent() {
    document.querySelectorAll('.hero__title-text').forEach(el => {
      el.style.transform = 'translateY(0)';
    });
    document.querySelectorAll('.hero__meta, .hero__profile-badge').forEach(el => {
      el.style.opacity = '1';
    });
  }

  /**
   * All scroll-triggered and entrance animations
   */
  function initAnimations() {

    // ─── 1. HERO ───

    const heroTl = gsap.timeline();

    // Stagger reveal title lines (inner text slides up from clip)
    heroTl.to('.hero__title-text', {
      y: 0,
      duration: 1.2,
      stagger: 0.15,
      ease: EASE.signature
    }, 0.3);

    // Fade in meta + profile badge
    heroTl.to('.hero__meta', {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: EASE.signature
    }, 1.0);

    heroTl.to('.hero__profile-badge', {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: EASE.signature
    }, 1.1);

    // Parallax: push rays canvas up slightly on scroll
    gsap.to('#hero-rays-canvas', {
      yPercent: 15,
      ease: 'none', // scrub = linear is fine, it's 1:1 scroll-linked
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });

    // ─── 2. IDENTITY / ABOUT ───

    const identityTl = gsap.timeline({
      scrollTrigger: {
        trigger: '.identity',
        start: 'top 75%'
      }
    });

    identityTl.fromTo('.identity__tagline',
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: EASE.signature }
    )
    .fromTo('.identity__tagline-indent',
      { x: -40, opacity: 0 },
      { x: 0, opacity: 1, duration: 1, ease: EASE.signature },
      '-=0.6'
    )
    .fromTo('.identity__grid > div',
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, stagger: 0.15, ease: EASE.smooth },
      '-=0.4'
    );

    // ─── 3. WORK SECTION ───

    gsap.fromTo('.work__header',
      { y: 50, opacity: 0 },
      {
        y: 0, opacity: 1, duration: 1, ease: EASE.signature,
        scrollTrigger: {
          trigger: '.work',
          start: 'top 75%'
        }
      }
    );

    // Stagger work cards
    gsap.fromTo('.work__card',
      { y: 80, opacity: 0 },
      {
        y: 0, opacity: 1,
        duration: 0.9,
        stagger: 0.12,
        ease: EASE.signature,
        scrollTrigger: {
          trigger: '.work__gallery',
          start: 'top 80%'
        }
      }
    );

    // ─── 4. CONTACT ───

    const contactTl = gsap.timeline({
      scrollTrigger: {
        trigger: '.contact',
        start: 'top 75%'
      }
    });

    contactTl.fromTo('.contact__title',
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: EASE.signature }
    )
    .fromTo('.contact-link, .social-link',
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: EASE.smooth },
      '-=0.5'
    );

    // ─── 5. SCROLL ORB ───
    const orb = document.querySelector('.scroll-orb');
    const orbPath = document.querySelector('#orb-path');

    if (orb && orbPath) {
      // Ensure it's visible and starting at base scale
      gsap.set(orb, { opacity: 1, scale: 1 });

      // 1. Subtle Infinite Pulse (Looping)
      const pulse = gsap.to(orb, {
        scale: 1.03, // Subtler pulse as requested
        opacity: 0.9,
        duration: 2,
        yoyo: true,
        repeat: -1,
        ease: EASE.float
      });

      // 2. Main Path Movement + Color Morph
      gsap.to(orb, {
        motionPath: {
          path: orbPath,
          align: orbPath,
          alignOrigin: [0.5, 0.5]
        },
        backgroundColor: "#3357FF", 
        ease: 'none',
        scrollTrigger: {
          trigger: '#smooth-content',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 2.5 // Maintain that liquid feel
        }
      });

      // 3. Final Scale Expansion (Ends at 4, stays visible)
      gsap.to(orb, {
        scale: 4,
        // Removed opacity/autoAlpha so it doesn't disappear
        ease: EASE.signature,
        scrollTrigger: {
          trigger: '.contact', 
          start: 'top 85%',
          end: 'bottom bottom',
          scrub: 1,
          // Pause the 1.03 pulse so the expansion can take over cleanly
          onEnter: () => pulse.pause(), 
          onLeaveBack: () => pulse.play(),
          immediateRender: false
        }
      });
    }
  }
});