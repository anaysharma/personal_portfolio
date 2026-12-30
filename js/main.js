(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  if (hasFinePointer) {
    const grid = document.querySelector('.dot-grid-glow');
    if (grid) {
      let rafId = null;
      let targetX = -999;
      let targetY = -999;

      const update = () => {
        grid.style.setProperty('--mx', `${targetX}px`);
        grid.style.setProperty('--my', `${targetY}px`);
        rafId = null;
      };

      window.addEventListener(
        'pointermove',
        (e) => {
          targetX = e.clientX;
          targetY = e.clientY;
          if (!rafId) rafId = requestAnimationFrame(update);
        },
        { passive: true },
      );

      document.addEventListener('pointerleave', () => {
        grid.style.setProperty('--mx', '-999px');
        grid.style.setProperty('--my', '-999px');
      });
    }
  }

  const titleEl = document.querySelector('[data-scramble]');
  if (titleEl && !prefersReducedMotion) {
    const finalText = titleEl.textContent.trim();
    const glyphs = '01_/#[]{}<>';
    let running = false;

    const scramble = () => {
      if (running) return;
      running = true;
      let frame = 0;
      const totalFrames = finalText.length * 2 + 6;

      const tick = () => {
        let out = '';
        for (let i = 0; i < finalText.length; i++) {
          const char = finalText[i];
          if (char === ' ') {
            out += ' ';
          } else if (frame >= i * 2 + 6) {
            out += char;
          } else {
            out += glyphs[Math.floor(Math.random() * glyphs.length)];
          }
        }
        titleEl.textContent = out;
        frame++;
        if (frame <= totalFrames) {
          requestAnimationFrame(tick);
        } else {
          titleEl.textContent = finalText;
          running = false;
        }
      };

      requestAnimationFrame(tick);
    };

    scramble();
    titleEl.addEventListener('mouseenter', scramble);
  }

  const copyBtn = document.querySelector('[data-copy-email]');
  if (copyBtn) {
    const defaultLabel = copyBtn.textContent.trim();
    const email = copyBtn.getAttribute('data-copy-email');
    let timeoutId = null;

    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const input = document.createElement('textarea');
        input.value = email;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }

      copyBtn.textContent = 'copied ✓';
      copyBtn.classList.add('is-copied');
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        copyBtn.textContent = defaultLabel;
        copyBtn.classList.remove('is-copied');
      }, 1600);
    });
  }
  const heroDock = document.querySelector('.hero-dock');
  const heroIntro = document.querySelector('.hero-intro');
  const techPills = Array.from(document.querySelectorAll('.tech-pill'));
  const root = document.documentElement;
  const desktopMQ = window.matchMedia('(min-width: 1024px)');
  let isDocked = false;
  let dockProgress = 0;

  const flipTechPills = (nextDocked) => {
    if (prefersReducedMotion || !techPills.length) {
      heroDock.classList.toggle('is-docked', nextDocked);
      return;
    }

    const introFirstRect = heroIntro ? heroIntro.getBoundingClientRect() : null;
    const firstRects = techPills.map((el) => el.getBoundingClientRect());

    heroDock.classList.toggle('is-docked', nextDocked);
    const introLastRect = heroIntro ? heroIntro.getBoundingClientRect() : null;
    const lastRects = techPills.map((el) => el.getBoundingClientRect());

    if (heroIntro && introFirstRect && introLastRect) {
      const idy = introFirstRect.top - introLastRect.top;
      heroIntro.style.transition = 'none';
      heroIntro.style.transform = `translate3d(0, ${idy.toFixed(1)}px, 0)`;
    }

    techPills.forEach((el, i) => {
      const dx = firstRects[i].left - lastRects[i].left;
      const dy = firstRects[i].top - lastRects[i].top;
      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (heroIntro) {
          heroIntro.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
          heroIntro.style.transform = 'translate3d(0, 0, 0)';
        }

        techPills.forEach((el, i) => {
          const delay = Math.min(i * 10, 180);
          el.style.transition = `transform 0.6s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, width 0.45s cubic-bezier(0.22, 1, 0.36, 1), height 0.45s cubic-bezier(0.22, 1, 0.36, 1), padding 0.45s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, background-color 0.2s ease`;
          el.style.transform = nextDocked ? 'translate3d(0, 0, 0)' : '';
        });
      });
    });
  };

  if (heroDock) {
    let rafId = null;

    const updateDock = () => {
      rafId = null;
      if (!desktopMQ.matches) {
        root.style.removeProperty('--dock');
        root.style.removeProperty('--content-alpha');
        if (isDocked) {
          isDocked = false;
          heroDock.classList.remove('is-docked');
        }
        return;
      }

      const threshold = Math.min(340, window.innerHeight * 0.45);
      dockProgress = Math.min(1, Math.max(0, window.scrollY / threshold));
      const eased = 1 - Math.pow(1 - dockProgress, 3);
      const alpha = Math.min(1, Math.pow(dockProgress, 0.8) * 1.15);

      root.style.setProperty('--dock', eased.toFixed(4));
      root.style.setProperty('--content-alpha', alpha.toFixed(4));

      const nextDocked = dockProgress >= 0.25;
      if (nextDocked !== isDocked) {
        isDocked = nextDocked;
        flipTechPills(nextDocked);
      }
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!rafId) rafId = requestAnimationFrame(updateDock);
      },
      { passive: true },
    );
    window.addEventListener('resize', updateDock, { passive: true });
    desktopMQ.addEventListener('change', updateDock);
    updateDock();
  }

  let isMobileRail = false;
  const introEl = document.getElementById('intro');
  const techStackEl = document.querySelector('.tech-stack');

  const flipMobileRail = (nextRail) => {
    if (!heroDock) return;

    if (techStackEl) {
      if (nextRail) {
        techStackEl.style.minHeight = `${techStackEl.offsetHeight}px`;
      } else {
        techStackEl.style.minHeight = '';
      }
    }

    if (prefersReducedMotion || !techPills.length) {
      heroDock.classList.toggle('is-mobile-rail', nextRail);
      return;
    }

    const firstRects = techPills.map((el) => el.getBoundingClientRect());
    heroDock.classList.toggle('is-mobile-rail', nextRail);
    const lastRects = techPills.map((el) => el.getBoundingClientRect());

    techPills.forEach((el, i) => {
      const dx = firstRects[i].left - lastRects[i].left;
      const dy = firstRects[i].top - lastRects[i].top;
      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        techPills.forEach((el, i) => {
          const delay = Math.min(i * 8, 160);
          el.style.transition = `transform 0.55s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, width 0.45s cubic-bezier(0.22, 1, 0.36, 1), height 0.45s cubic-bezier(0.22, 1, 0.36, 1), padding 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease, background-color 0.2s ease`;
          el.style.transform = 'translate3d(0, 0, 0)';
        });
      });
    });
  };

  if (heroDock) {
    let railRaf = null;
    const updateMobileRail = () => {
      railRaf = null;
      if (desktopMQ.matches) {
        if (techStackEl) techStackEl.style.minHeight = '';
        if (isMobileRail) {
          isMobileRail = false;
          heroDock.classList.remove('is-mobile-rail');
          techPills.forEach((el) => {
            el.style.transform = '';
            el.style.transition = '';
          });
        }
        return;
      }
      const triggerY = introEl ? introEl.offsetHeight * 0.45 : 320;
      const nextRail = window.scrollY > triggerY;
      if (nextRail !== isMobileRail) {
        isMobileRail = nextRail;
        flipMobileRail(nextRail);
      }
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!railRaf) railRaf = requestAnimationFrame(updateMobileRail);
      },
      { passive: true },
    );
    desktopMQ.addEventListener('change', updateMobileRail);
    updateMobileRail();
  }

  const allSkillItems = techPills;
  const techEntries = Array.from(document.querySelectorAll('[data-tech]'));

  const applyHighlight = (techCsv) => {
    if (!techCsv) {
      allSkillItems.forEach((el) => {
        el.classList.remove('is-active', 'is-dimmed');
      });
      return;
    }

    const activeSet = new Set(
      techCsv
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    );

    allSkillItems.forEach((el) => {
      const label = (el.getAttribute('data-label') || '').trim().toLowerCase();
      if (activeSet.has(label)) {
        el.classList.add('is-active');
        el.classList.remove('is-dimmed');
      } else {
        el.classList.remove('is-active');
        el.classList.add('is-dimmed');
      }
    });
  };

  if (techEntries.length && allSkillItems.length) {
    let scrollActiveEl = null;
    let hoveredEl = null;
    const visibleEntries = new Set();

    const syncHighlight = () => {
      const target = hoveredEl || scrollActiveEl;
      applyHighlight(target ? target.getAttribute('data-tech') : '');
    };

    const pickClosest = () => {
      if (!visibleEntries.size) {
        scrollActiveEl = null;
        syncHighlight();
        return;
      }
      const focusY = window.innerHeight * 0.42;
      let best = null;
      let bestDist = Infinity;
      visibleEntries.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        const dist = Math.abs(mid - focusY);
        if (dist < bestDist) {
          bestDist = dist;
          best = el;
        }
      });
      scrollActiveEl = best;
      syncHighlight();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visibleEntries.add(entry.target);
          else visibleEntries.delete(entry.target);
        });
        pickClosest();
      },
      {
        rootMargin: '-28% 0px -36% 0px',
        threshold: [0, 0.2, 0.5],
      },
    );

    techEntries.forEach((el) => {
      observer.observe(el);
      el.addEventListener('pointerenter', () => {
        hoveredEl = el;
        syncHighlight();
      });
      el.addEventListener('pointerleave', () => {
        hoveredEl = null;
        syncHighlight();
      });
    });

    window.addEventListener(
      'scroll',
      () => {
        if (visibleEntries.size) pickClosest();
      },
      { passive: true },
    );
  }
})();
