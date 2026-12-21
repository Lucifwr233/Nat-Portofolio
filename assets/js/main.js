'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lanyardContainer = document.getElementById('lanyard-container');
  const portrait = document.getElementById('profile-header');
  if (lanyardContainer && typeof window.createLanyard === 'function' && window.THREE && !reducedMotion.matches) {
    let lanyard;
    const sceneWrapper = lanyardContainer.closest('.lanyard-scene-wrapper');
    const sizeStage = () => {
      const box = sceneWrapper.getBoundingClientRect();
      const hero = document.getElementById('home').getBoundingClientRect();
      // Keep the anchor in its hero column while the canvas covers the full page width.
      lanyardContainer.style.setProperty('--lanyard-left', -box.left + 'px');
      lanyardContainer.style.setProperty('--lanyard-top', -(box.top + window.scrollY) + 'px');
      lanyardContainer.style.setProperty('--lanyard-width', document.documentElement.clientWidth + 'px');
      lanyardContainer.style.setProperty('--lanyard-height', Math.max(window.innerHeight, hero.bottom + window.scrollY + 120) + 'px');
    };
    sizeStage();
    const stageObserver = new ResizeObserver(sizeStage);
    stageObserver.observe(sceneWrapper);
    window.addEventListener('resize', sizeStage);
    document.fonts.ready.then(sizeStage);
    const showStaticPortrait = () => {
      portrait.classList.remove('has-lanyard');
      stageObserver.disconnect();
      window.removeEventListener('resize', sizeStage);
      if (lanyard) lanyard.destroy();
      lanyard = null;
      lanyardContainer.replaceChildren();
    };
    try {
      // Embedded pixels remain safe for WebGL even when index.html is opened via file://.
      const profileImage = window.PROFILE_IMAGE_BASE64 || './assets/images/card-profile.jpg';
      lanyard = window.createLanyard(lanyardContainer, {
        frontImage: profileImage, backImage: profileImage,
        cardColor: '#2a334a', strapColor: '#2a334a', finish: 'matte', metal: 'silver',
        size: 0.61, strapLength: 0.39, strapWidth: 0.58, anchor: 'center',
        interactive: true, breeze: 0.15, gravity: 1, damping: 0.6, elasticity: 0.55
      });
      if (lanyard) {
        lanyard.ready.then(() => {
          if (lanyard) portrait.classList.add('has-lanyard');
        }).catch(showStaticPortrait);
        lanyardContainer.querySelector('canvas').addEventListener('webglcontextlost', showStaticPortrait, { once: true });
      } else {
        showStaticPortrait();
      }
    } catch (error) {
      showStaticPortrait();
      console.warn('Interactive portrait unavailable; showing the static portrait.', error);
    }
  }

  const dialog = document.getElementById('design-dialog');
  const dialogImage = document.getElementById('design-dialog-image');
  const dialogCaption = document.getElementById('design-dialog-caption');
  let lastDesignButton = null;
  document.querySelectorAll('[data-image]').forEach(button => {
    button.addEventListener('click', () => {
      lastDesignButton = button;
      dialogImage.src = button.dataset.image;
      dialogImage.alt = button.dataset.caption;
      dialogCaption.textContent = button.dataset.caption;
      dialog.showModal();
    });
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (lastDesignButton) lastDesignButton.focus({ preventScroll: true });
  });

  const filters = document.querySelectorAll('[data-filter]');
  const projects = document.querySelectorAll('#work [data-category]');
  function filterProjects(category) {
    document.querySelector('.projects-grid').dataset.view = category;
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === category));
    projects.forEach(project => {
      project.hidden = category === 'featured' ? !project.hasAttribute('data-featured') : project.dataset.category !== category;
    });
  }
  filters.forEach(button => button.addEventListener('click', () => filterProjects(button.dataset.filter)));
  filters[0].parentElement.hidden = false;
  filterProjects('featured');

  const tabs = Array.from(document.querySelectorAll('#achievements [role="tab"]'));
  function activateTab(selected) {
    tabs.forEach(tab => {
      const active = tab === selected;
      tab.setAttribute('aria-selected', active);
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', event => {
      const next = { ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      activateTab(tabs[next]);
      tabs[next].focus();
    });
  });
  tabs[0].parentElement.hidden = false;
  activateTab(tabs[0]);

  // Preserve older shared links and reveal the correct panel before scrolling.
  const destinations = {
    '#games': ['work', () => filterProjects('games')],
    '#design': ['work', () => filterProjects('design')],
    '#document': ['achievements', () => activateTab(tabs[1])],
    '#publication': ['achievements', () => activateTab(tabs[0])]
  };
  function revealDestination(hash) {
    const destination = destinations[hash];
    if (!destination) return;
    const [id, reveal] = destination;
    reveal();
    document.getElementById(id).scrollIntoView();
  }
  window.addEventListener('hashchange', () => revealDestination(location.hash));
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    if (destinations[link.hash]) link.addEventListener('click', event => {
      event.preventDefault();
      revealDestination(link.hash);
      history.replaceState(null, '', link.hash);
    });
  });
  revealDestination(location.hash);

  const navContainer = document.getElementById('gooey-nav-container');
  if (!navContainer || typeof window.createGooeyNav !== 'function') return;
  const fallbackNav = navContainer.querySelector('.fallback-nav');
  const items = Array.from(fallbackNav.querySelectorAll('a'), link => ({
    label: link.textContent, href: link.hash,
    icon: '<i class="las la-' + link.dataset.icon + '" aria-hidden="true"></i>'
  }));
  let nav;
  let scrollDestination = null;
  let scrollReleaseTimer;
  const navigationTheme = () => {
    const light = document.documentElement.dataset.theme === 'light';
    return {
      theme: light ? 'light' : 'dark', color: light ? '#365f9f' : '#486fa8',
      activeTextColor: '#ffffff',
      colors: light ? ['#365f9f', '#577ab0', '#8aaae5'] : ['#6e93cc', '#8aaae5', '#a4c2f4']
    };
  };
  try {
    nav = window.createGooeyNav(navContainer, {
      items, initialActiveIndex: 0, ...navigationTheme(), size: 'md', frame: true,
      particleCount: reducedMotion.matches ? 0 : 8, spread: 25, animationTime: 420,
      timeVariance: 180, gooeyness: 0.5, wobble: 0.2, hoverEffect: true,
      onChange: (_index, item) => {
        const section = document.querySelector(item.href);
        if (section) {
          clearTimeout(scrollReleaseTimer);
          const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          scrollDestination = Math.max(0, Math.min(
            document.documentElement.scrollHeight - window.innerHeight,
            section.getBoundingClientRect().top + window.scrollY - padding
          ));
          // Scroll tracking must not select sections we pass on the way to the clicked link.
          scrollReleaseTimer = setTimeout(() => {
            scrollDestination = null;
            syncNavigation();
          }, 2500);
          section.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
          try { history.replaceState(null, '', item.href); } catch (_) { /* file:// can restrict history updates. */ }
        }
      }
    });
    if (fallbackNav) fallbackNav.remove();
    navContainer.querySelector('nav').setAttribute('aria-label', 'Main navigation');
  } catch (error) {
    const incompleteNav = navContainer.querySelector('.gooey-nav');
    if (incompleteNav) incompleteNav.remove();
    console.warn('Animated navigation unavailable; using standard links.', error);
    return;
  }

  window.addEventListener('portfolio-theme-change', () => nav.setTheme(navigationTheme()));

  const sectionMap = items.map((item, index) => ({ element: document.querySelector(item.href), index }));
  let ticking = false;
  const syncNavigation = () => {
    ticking = false;
    if (scrollDestination !== null) {
      if (Math.abs(window.scrollY - scrollDestination) > 2) return;
      scrollDestination = null;
      clearTimeout(scrollReleaseTimer);
    }
    const marker = window.scrollY + window.innerHeight * 0.3;
    const visibleSections = sectionMap.filter(({ element }) => element && element.offsetTop <= marker);
    const active = visibleSections[visibleSections.length - 1];
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    nav.select(atBottom ? items.length - 1 : active ? active.index : 0);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(syncNavigation);
    }
  }, { passive: true });
  const releaseScrollDestination = () => {
    scrollDestination = null;
    clearTimeout(scrollReleaseTimer);
    syncNavigation();
  };
  window.addEventListener('wheel', releaseScrollDestination, { passive: true });
  window.addEventListener('touchstart', releaseScrollDestination, { passive: true });
  window.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) releaseScrollDestination();
  });
  syncNavigation();
});
