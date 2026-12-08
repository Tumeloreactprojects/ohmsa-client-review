const chapterLinks = [...document.querySelectorAll('.contents a')];
const chapters = chapterLinks.map(link => document.getElementById(link.hash.slice(1)));
let pending = false;

function updateContents() {
  pending = false;
  const stickyBottom = document.querySelector('.masthead').getBoundingClientRect().bottom;
  const threshold = stickyBottom + 100;
  let active = 0;
  for (const [index, chapter] of chapters.entries()) {
    if (chapter.getBoundingClientRect().top <= threshold) active = index;
  }
  chapterLinks.forEach((link, index) => {
    if (index === active) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

function queueContentsUpdate() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(updateContents);
  }
}

window.addEventListener('scroll', queueContentsUpdate, { passive: true });
window.addEventListener('resize', queueContentsUpdate);
window.addEventListener('pageshow', queueContentsUpdate);
queueContentsUpdate();

const copyStatus = document.getElementById('copy-status');
const copyButtons = [...document.querySelectorAll('[data-copy]')];
for (const button of copyButtons) {
  button.addEventListener('click', async () => {
    const hex = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(hex);
      for (const item of copyButtons) item.lastElementChild.textContent = 'Copy';
      button.lastElementChild.textContent = 'Copied';
      copyStatus.textContent = hex + ' copied to the clipboard.';
    } catch {
      const selection = window.getSelection();
      const text = document.createRange();
      text.selectNodeContents(button.querySelector('code'));
      selection.removeAllRanges();
      selection.addRange(text);
      copyStatus.textContent = hex + ' selected. Use your device’s Copy command.';
    }
  });
}

const printButton = document.querySelector('.print-trigger');
printButton.hidden = false;
printButton.addEventListener('click', () => window.print());
