const menu = document.querySelector('.menu');
const navigation = document.querySelector('#main-nav');
menu?.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
});
const cards = [...document.querySelectorAll('.searchable')];
if (cards.length) {
  const params = new URLSearchParams(location.search);
  const input = document.querySelector('#search');
  const form = input.closest('form');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  let category = ['guides','policy','news'].includes(params.get('category')) ? params.get('category') : 'all';
  input.value = params.get('q') || '';
  function update() {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let visible = 0;
    cards.forEach(card => {
      const matches = terms.every(term => (card.textContent + ' ' + card.dataset.search).toLowerCase().includes(term));
      const show = matches && (category === 'all' || card.dataset.category === category);
      card.hidden = !show;
      if (show) visible++;
    });
    buttons.forEach(button => {
      const active = button.dataset.filter === category;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelector('#result-count').textContent = `${visible} ${visible === 1 ? 'resource' : 'resources'} found`;
    document.querySelector('#no-results').hidden = visible !== 0;
  }
  form.addEventListener('submit', event => { event.preventDefault(); update(); document.querySelector('#resource-list').scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start'}); });
  input.addEventListener('input', update);
  buttons.forEach(button => button.addEventListener('click', () => {category = button.dataset.filter; update();}));
  update();
}

document.addEventListener('keydown', event => {if(event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true'){menu.click();menu.focus();}});
