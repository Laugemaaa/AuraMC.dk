const shopIcons = {
  crown: '<path d="m3 7 5 5 4-8 4 8 5-5-3 13H6z"/><path d="M7 16h10"/>',
  kit: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z"/>',
  paw: '<ellipse cx="6" cy="8" rx="2" ry="3" transform="rotate(-25 6 8)"/><ellipse cx="18" cy="8" rx="2" ry="3" transform="rotate(25 18 8)"/><ellipse cx="10" cy="5" rx="2" ry="3"/><ellipse cx="14" cy="5" rx="2" ry="3"/><path d="M7 14c2-5 8-5 10 0 5 6-1 9-5 6-4 3-10 0-5-6Z"/>',
  key: '<circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-4-4 3-3m-6 0 3-3"/>',
  bag: '<path d="M5 7h14l2 14H3zM8 8V6a4 4 0 0 1 8 0v2"/>'
};
function shopIcon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shopIcons[name]}</svg>`;
}
const categories = {
  ranks: { name: 'Ranks', icon: 'crown', description: 'Tre ranks er på vej. Navne, fordele og priser er endnu ikke fastlagt.', singular: 'Rank' },
  kits: { name: 'Kits', icon: 'kit', description: 'To kits til dit eventyr på AuraMC. Det endelige indhold og priser kommer senere.', singular: 'Kit' },
  pets: { name: 'Pets', icon: 'paw', description: 'Der bliver syv dyr at vælge imellem. Dyretyper, navne og priser offentliggøres senere.', singular: 'Pet' },
  keys: { name: 'Keys', icon: 'key', description: 'Vælg en pakke med 1, 3 eller 5 keys. Priser og information om den tilhørende crate kommer senere.', singular: 'Keys' }
};
const products = [
  ...[1, 2, 3].map((n) => ({ id: `rank-${n}`, category: 'ranks', name: `Rank ${['I', 'II', 'III'][n - 1]}`, number: n, description: 'Navn og fordele kommer snart.' })),
  ...[1, 2].map(n => ({ id: `kit-${n}`, category: 'kits', name: `Kit ${n}`, number: n, description: 'Navn og indhold kommer snart.' })),
  ...[1, 2, 3, 4, 5, 6, 7].map(n => ({ id: `pet-${n}`, category: 'pets', name: `Pet ${String(n).padStart(2, '0')}`, number: n, description: 'Dyretype og navn kommer snart.' })),
  ...[1, 3, 5].map(n => ({ id: `keys-${n}`, category: 'keys', name: `${n}x ${n === 1 ? 'Key' : 'Keys'}`, number: n, description: `En pakke med ${n} ${n === 1 ? 'key' : 'keys'}.` }))
];
const grid = document.querySelector('#product-grid');
let selectedCategory = 'ranks';
// Retire browser state from the removed account field and shopping cart.
try {
  localStorage.removeItem('auramc-store-cart');
  localStorage.removeItem('auramc-store-name');
} catch {}

function buyNow(product) {
  if (product.checkoutUrl) {
    location.href = product.checkoutUrl;
    return;
  }
  document.querySelector('#dialog-label').textContent = 'KØB NU';
  document.querySelector('#dialog-title').textContent = `Køb ${product.name}`;
  const body = document.querySelector('#dialog-body');
  const message = document.createElement('p');
  message.textContent = 'Salget er ikke åbnet endnu. Du kan købe produktet her, når pris og betalingslink er klar.';
  body.replaceChildren(message);
  dialog.showModal();
}

function productInfo(product) {
  document.querySelector('#dialog-label').textContent = categories[product.category].name;
  document.querySelector('#dialog-title').textContent = product.name;
  const body = document.querySelector('#dialog-body');
  body.replaceChildren();
  const p = document.createElement('p');
  p.textContent = product.category === 'keys'
    ? `${product.name} er en pakke med ${product.number} ${product.number === 1 ? 'key' : 'keys'}. Pris, crate og leveringsoplysninger er endnu ikke fastlagt.`
    : `${product.name} er et foreløbigt produkt. ${categories[product.category].description}`;
  const note = document.createElement('p');
  note.className = 'small';
  note.textContent = 'Produktet kan endnu ikke købes. De færdige oplysninger bliver vist her før lancering.';
  body.append(p, note);
  dialog.showModal();
}
function renderCategory(category) {
  selectedCategory = category;
  const config = categories[category];
  document.querySelector('#category-title').textContent = config.name;
  document.querySelector('#category-description').textContent = config.description;
  document.querySelector('.catalog-icon').innerHTML = shopIcon(config.icon);
  document.querySelectorAll('.category').forEach(button => {
    const active = button.dataset.category === category;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  grid.replaceChildren();
  products.filter(product => product.category === category).forEach((product, index) => {
    const card = document.createElement('article');
    card.className = `product-card product-${category}`;
    card.style.setProperty('--product-hue', `${[272, 210, 292, 156, 330, 38, 185][index % 7]}`);
    card.style.setProperty('--card-delay', `${index * 45}ms`);
    card.innerHTML = `<div class="product-art" aria-hidden="true"><img class="product-illustration" src="assets/shop/${product.id}-drawn.png" alt="" width="512" height="512" loading="lazy" decoding="async"><span class="product-art-number">${category === 'keys' ? `${product.number}x` : ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][index]}</span></div><div class="product-copy"><span class="product-state">${category === 'ranks' ? 'Under udvikling' : 'Kommer snart'}</span><h3>${product.name}</h3><p>${product.description}</p><div class="product-price">Pris kommer</div><div class="product-actions"><button class="product-info" aria-label="Information om ${product.name}">ⓘ &nbsp; Info</button><button class="primary product-buy" aria-label="Køb nu: ${product.name}">${shopIcon('bag')} KØB NU</button></div></div>`;
    card.querySelector('.product-info').addEventListener('click', () => productInfo(product));
    card.querySelector('.product-buy').addEventListener('click', () => buyNow(product));
    grid.append(card);
  });
}

document.querySelectorAll('[data-icon]').forEach(element => element.innerHTML = shopIcon(element.dataset.icon));
document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
  renderCategory(button.dataset.category);
  history.replaceState(null, '', `#${selectedCategory}`);
}));
window.addEventListener('hashchange', () => {
  const category = location.hash.slice(1);
  if (categories[category]) renderCategory(category);
});
renderCategory(categories[location.hash.slice(1)] ? location.hash.slice(1) : 'ranks');
