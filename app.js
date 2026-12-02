'use strict';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const search = document.querySelector('.search input');

if (search) {
  const filters = new URLSearchParams(location.search);
  const aliases = new Map([['Web 平台', 'Web 工作台'], ['AI 产品', '智能工具']]);
  const requested = filters.get('category');
  const initial = aliases.get(requested) ?? requested;
  let category = filterButtons.some(button => button.dataset.filter === initial) ? initial : '全部';
  const grid = document.querySelector('.gallery .project-grid');
  const cards = [...grid.querySelectorAll('.project-card')];
  const countLabel = document.querySelector('.result-count');
  const empty = document.querySelector('.empty');

  function filterProjects(updateUrl = true) {
    const keyword = search.value.trim();
    const query = keyword.toLocaleLowerCase();
    let count = 0;
    for (const card of cards) {
      const matchesCategory = category === '全部' || card.dataset.category === category;
      const matchesKeyword = (card.dataset.title + ' ' + card.dataset.category).toLocaleLowerCase().includes(query);
      card.hidden = !(matchesCategory && matchesKeyword);
      if (!card.hidden) {
        card.classList.remove('reveal-pending');
        count++;
      }
    }
    for (const button of filterButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === category));
    }
    grid.classList.toggle('is-filtered', Boolean(query || category !== '全部'));
    countLabel.textContent = `显示 ${count} 个项目`;
    empty.hidden = count !== 0;
    if (updateUrl && location.protocol !== 'file:') {
      const params = new URLSearchParams();
      if (category !== '全部') params.set('category', category);
      if (keyword) params.set('q', keyword);
      history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash);
    }
  }

  search.value = filters.get('q') || '';
  filterProjects(Boolean(requested && aliases.has(requested)));
  search.addEventListener('input', () => filterProjects());
  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      category = button.dataset.filter;
      filterProjects();
    });
  }
  document.querySelector('[data-reset]').addEventListener('click', () => {
    category = '全部';
    search.value = '';
    filterProjects();
    search.focus();
  });
}

for (const list of document.querySelectorAll('.tab-list')) {
  const tabs = [...list.querySelectorAll('[role=tab]')];
  function activate(tab) {
    for (const candidate of tabs) {
      const active = candidate === tab;
      candidate.setAttribute('aria-selected', String(active));
      candidate.tabIndex = active ? 0 : -1;
      document.getElementById(candidate.dataset.tab).hidden = !active;
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      const targets = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      const target = tabs[targets[event.key]];
      activate(target);
      target.focus();
    });
  });
}

const dialog = document.querySelector('.lightbox');
const fullImage = document.getElementById('full-image');
const stage = dialog.querySelector('.lightbox-stage');
const caption = document.getElementById('image-caption');
const counter = document.getElementById('image-counter');
const original = document.getElementById('original-link');
const zoom = dialog.querySelector('[data-lb=zoom]');
const previous = dialog.querySelector('[data-lb=prev]');
const next = dialog.querySelector('[data-lb=next]');
const imageButtons = [...document.querySelectorAll('[data-image]')];
const images = imageButtons.filter(button => button.closest('figure'));
let current = 0;
let opener;
let closing = false;

function renderImage() {
  const image = images[current];
  if (!image) return;
  fullImage.src = image.dataset.image;
  fullImage.alt = caption.textContent = image.dataset.caption;
  counter.textContent = `${current + 1} / ${images.length}`;
  original.href = image.dataset.image;
  stage.classList.remove('zoomed');
  zoom.setAttribute('aria-pressed', 'false');
  zoom.textContent = '原始尺寸';
  previous.disabled = current === 0;
  next.disabled = current === images.length - 1;
  stage.scrollTo(0, 0);
}

for (const button of imageButtons) {
  button.addEventListener('click', () => {
    if (dialog.open) return;
    opener = button;
    current = Math.max(0, images.findIndex(image => image.dataset.image === button.dataset.image));
    renderImage();
    dialog.showModal();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (dialog.open && !closing) dialog.classList.add('is-open');
    }));
  });
}

function closeImage() {
  if (!dialog.open || closing) return;
  closing = true;
  dialog.classList.remove('is-open');
  setTimeout(() => {
    dialog.close();
    closing = false;
    opener?.focus({ preventScroll: true });
  }, motion.matches ? 0 : 240);
}
function moveImage(offset) {
  const index = current + offset;
  if (closing || index < 0 || index >= images.length) return;
  current = index;
  renderImage();
}
dialog.querySelector('[data-lb=close]').addEventListener('click', closeImage);
previous.addEventListener('click', () => moveImage(-1));
next.addEventListener('click', () => moveImage(1));
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeImage();
});
dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  moveImage(event.key === 'ArrowLeft' ? -1 : 1);
});
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target === stage) closeImage();
});
zoom.addEventListener('click', () => {
  const zoomed = stage.classList.toggle('zoomed');
  zoom.setAttribute('aria-pressed', String(zoomed));
  zoom.textContent = zoomed ? '适合窗口' : '原始尺寸';
  stage.scrollTo(0, 0);
});

for (const button of document.querySelectorAll('.copy')) {
  const label = button.querySelector('.copy-label');
  const originalLabel = label.textContent;
  let restoreTimer;
  let transitionTimer;
  function setLabel(value) {
    clearTimeout(transitionTimer);
    button.classList.add('is-changing');
    transitionTimer = setTimeout(() => {
      label.textContent = value;
      button.classList.remove('is-changing');
    }, motion.matches ? 0 : 150);
  }
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      setLabel('已复制 ✓');
    } catch {
      setLabel('请手动复制');
    }
    clearTimeout(restoreTimer);
    restoreTimer = setTimeout(() => setLabel(originalLabel), 2000);
  });
}

const header = document.querySelector('.site-header');
const progress = header.querySelector('.reading-progress');
const projectLinks = [...header.querySelectorAll('.project-nav a[href^="#"]')];
const projectTargets = projectLinks.map(link => document.getElementById(link.hash.slice(1)));
let updateQueued = false;

function updateReadingState() {
  const position = Math.max(0, scrollY);
  const range = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('is-scrolled', position > 16);
  progress.value = range > 0 ? Math.min(100, Math.round(position / range * 100)) : 0;

  if (projectTargets.length) {
    const readingLine = Math.max(header.offsetHeight + 30, innerHeight * .43);
    let currentProject = -1;
    projectTargets.forEach((target, index) => {
      if (target && target.getBoundingClientRect().top <= readingLine) currentProject = index;
    });
    projectLinks.forEach((link, index) => {
      if (index === currentProject) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  updateQueued = false;
}

function scheduleReadingUpdate() {
  if (updateQueued) return;
  updateQueued = true;
  requestAnimationFrame(updateReadingState);
}

addEventListener('scroll', scheduleReadingUpdate, { passive: true });
addEventListener('resize', scheduleReadingUpdate);
addEventListener('load', scheduleReadingUpdate, { once: true });
updateReadingState();

if ('IntersectionObserver' in window) {
  const links = [...document.querySelectorAll('.case-toc a')];
  if (links.length) {
    const chapters = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const link of links) {
          const active = link.hash === '#' + entry.target.id;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }
    }, { rootMargin: '-10% 0px -65% 0px' });
    document.querySelectorAll('.case-content > section').forEach(section => chapters.observe(section));
  }

  if (!motion.matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove('reveal-pending');
        reveal.unobserve(entry.target);
      }
    }, { threshold: 0.05 });
    const selectors = [
      '.section-heading', '.project-cover', '.project-info', '.about-teaser > *',
      '.case-section-copy', '.visual-review', '.footer-top'
    ];
    document.querySelectorAll(selectors.join(',')).forEach(element => {
      if (element.closest('[hidden]') || element.getBoundingClientRect().top < innerHeight) return;
      element.classList.add('reveal-item', 'reveal-pending');
      reveal.observe(element);
    });
  }
}
