AOS.init({
  offset: 120,
  delay: 0,
  duration: 700,
  easing: 'ease',
  once: false,
  mirror: false,
  anchorPlacement: 'top-bottom'
});

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lanyard 3D Profile Card
  const lanyardContainer = document.getElementById('lanyard-container');
  if (lanyardContainer && typeof createLanyard === 'function') {
    const profileImg = window.PROFILE_IMAGE_BASE64 || './assets/images/13(compressed).jpg';
    createLanyard(lanyardContainer, {
      frontImage: profileImg,
      backImage: profileImg,
      cardColor: '#1d263b',
      strapColor: '#1b253d',
      finish: 'glossy',
      metal: 'silver',
      size: 0.48,
      strapLength: 0.42,
      strapWidth: 0.58,
      anchor: 'center',
      interactive: true,
      breeze: 0.25,
      gravity: 1,
      damping: 0.6,
      elasticity: 0.55
    });
  }

  // Initialize GooeyNav
  const container = document.getElementById('gooey-nav-container');
  if (!container || typeof createGooeyNav !== 'function') return;

  const items = [
    { label: 'Home', href: '#home', icon: '<i class="las la-home"></i>' },
    { label: 'Projects', href: '#work', icon: '<i class="las la-laptop-code"></i>' },
    { label: 'Publication', href: '#publication', icon: '<i class="las la-newspaper"></i>' },
    { label: 'About', href: '#about', icon: '<i class="las la-user"></i>' },
    { label: 'Document', href: '#document', icon: '<i class="las la-file-alt"></i>' },
    { label: 'Contact', href: '#contact', icon: '<i class="las la-envelope"></i>' }
  ];

  let isUserScrolling = false;
  let scrollTimeout;

  const gooeyNav = createGooeyNav(container, {
    items,
    initialActiveIndex: 0,
    theme: 'dark',
    color: '#6e93cc',
    activeTextColor: '#ffffff',
    colors: ['#6e93cc', '#8aaae5', '#a4c2f4'],
    size: 'md',
    frame: true,
    particleCount: 12,
    spread: 32,
    animationTime: 520,
    timeVariance: 280,
    gooeyness: 0.5,
    wobble: 0.25,
    hoverEffect: true,
    onChange: (index, item) => {
      if (item.href && item.href.startsWith('#')) {
        const targetEl = document.querySelector(item.href);
        if (targetEl) {
          isUserScrolling = true;
          clearTimeout(scrollTimeout);
          targetEl.scrollIntoView({ behavior: 'smooth' });
          scrollTimeout = setTimeout(() => {
            isUserScrolling = false;
          }, 800);
        }
      }
    }
  });

  // ScrollSpy to synchronize active tab when scrolling through sections
  const sectionElements = items.map(item => document.querySelector(item.href)).filter(Boolean);

  function syncNavOnScroll() {
    if (isUserScrolling) return;
    const scrollMiddle = window.scrollY + window.innerHeight * 0.35;

    for (let i = sectionElements.length - 1; i >= 0; i--) {
      const sec = sectionElements[i];
      if (sec && sec.offsetTop <= scrollMiddle) {
        gooeyNav.select(i);
        break;
      }
    }
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        syncNavOnScroll();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
});
