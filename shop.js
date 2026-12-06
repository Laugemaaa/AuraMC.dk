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
const productsById = new Map(products.map(product => [product.id, product]));
const cartDialog = document.querySelector('#cart-dialog');
const nameInput = document.querySelector('#minecraft-name');
const feedback = document.querySelector('#account-feedback');
const grid = document.querySelector('#product-grid');
let cart = [];
let selectedCategory = 'ranks';
try {
  const saved = JSON.parse(localStorage.getItem('auramc-store-cart') || '[]');
  if (Array.isArray(saved)) {
    const quantities = new Map();
    saved.forEach(item => {
      if (!item || !productsById.has(item.id) || !Number.isInteger(item.quantity) || item.quantity < 1) return;
      quantities.set(item.id, Math.min(99, (quantities.get(item.id) || 0) + item.quantity));
    });
    cart = [...quantities].map(([id, quantity]) => ({ id, quantity }));
  }
  const savedName = localStorage.getItem('auramc-store-name') || '';
  if (/^[A-Za-z0-9_]{3,16}$/.test(savedName)) nameInput.value = savedName;
} catch { /* The store still works if browser storage is unavailable. */ }

function persistCart() {
  try { localStorage.setItem('auramc-store-cart', JSON.stringify(cart)); } catch {}
  updateCartCount();
}
function updateCartCount() {
  document.querySelector('.cart-count').textContent = cart.reduce((total, item) => total + item.quantity, 0);
}
function notify(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function addToCart(product, button) {
  const item = cart.find(item => item.id === product.id);
  if (item?.quantity === 99) { notify('Du kan højst vælge 99 af samme produkt.'); return; }
  if (item) item.quantity += 1;
  else cart.push({ id: product.id, quantity: 1 });
  persistCart();
  notify(`${product.name} er tilføjet til din foreløbige kurv.`);
  button.classList.remove('added');
  requestAnimationFrame(() => button.classList.add('added'));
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
    card.innerHTML = `<div class="product-art" aria-hidden="true"><span class="product-emblem">${shopIcon(config.icon)}</span><span class="product-art-number">${category === 'keys' ? `${product.number}x` : ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][index]}</span></div><div class="product-copy"><span class="product-state">${category === 'ranks' ? 'Under udvikling' : 'Kommer snart'}</span><h3>${product.name}</h3><p>${product.description}</p><div class="product-price">Pris kommer</div><div class="product-actions"><button class="product-info" aria-label="Information om ${product.name}">ⓘ &nbsp; Info</button><button class="primary product-add" aria-label="Tilføj ${product.name} til kurv">${shopIcon('bag')} Tilføj</button></div></div>`;
    card.querySelector('.product-info').addEventListener('click', () => productInfo(product));
    card.querySelector('.product-add').addEventListener('click', event => addToCart(product, event.currentTarget));
    grid.append(card);
  });
}
function renderCart() {
  const container = document.querySelector('#cart-items');
  container.replaceChildren();
  const name = nameInput.value.trim();
  document.querySelector('#cart-account').textContent = /^[A-Za-z0-9_]{3,16}$/.test(name) ? `Minecraft-konto: ${name}` : 'Minecraft-konto er ikke valgt endnu.';
  if (!cart.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-cart';
    empty.textContent = 'Din kurv er tom. Udforsk kategorierne, og tilføj et produkt.';
    container.append(empty);
  }
  cart.forEach(item => {
    const product = productsById.get(item.id);
    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `<div class="cart-product"><strong>${product.name}</strong><span>Pris kommer${product.category === 'keys' ? ` · ${product.number} ${product.number === 1 ? 'key' : 'keys'} pr. pakke` : ''}</span></div><div class="quantity-controls"><button data-delta="-1" aria-label="Fjern én ${product.name}">−</button><span aria-label="Antal">${item.quantity}</span><button data-delta="1" aria-label="Tilføj én ${product.name}" ${item.quantity >= 99 ? 'disabled' : ''}>+</button></div><button class="remove-item" aria-label="Fjern ${product.name} fra kurven">×</button>`;
    row.querySelectorAll('[data-delta]').forEach(button => button.addEventListener('click', () => {
      item.quantity += Number(button.dataset.delta);
      if (item.quantity <= 0) cart = cart.filter(entry => entry.id !== item.id);
      persistCart(); renderCart();
    }));
    row.querySelector('.remove-item').addEventListener('click', () => { cart = cart.filter(entry => entry.id !== item.id); persistCart(); renderCart(); });
    container.append(row);
  });
  document.querySelector('.clear-cart').hidden = !cart.length;
  document.querySelector('.cart-summary').hidden = !cart.length;
}
nameInput.addEventListener('input', () => {
  const name = nameInput.value.trim();
  const valid = /^[A-Za-z0-9_]{3,16}$/.test(name);
  nameInput.setAttribute('aria-invalid', String(Boolean(name) && !valid));
  feedback.textContent = !name ? '' : valid ? 'Navnet er valgt. Gemmes kun i din browser.' : 'Brug 3–16 bogstaver, tal eller understregning.';
  try {
    if (valid) localStorage.setItem('auramc-store-name', name);
    else localStorage.removeItem('auramc-store-name');
  } catch {}
});
document.querySelectorAll('[data-icon]').forEach(element => element.innerHTML = shopIcon(element.dataset.icon));
document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
  renderCategory(button.dataset.category);
  history.replaceState(null, '', `#${selectedCategory}`);
}));
document.querySelectorAll('.sidebar .nav-item').forEach(item => item.classList.toggle('active', item.getAttribute('href') === 'shop.html'));
document.querySelector('.cart-toggle').addEventListener('click', () => { renderCart(); cartDialog.showModal(); });
document.querySelector('.cart-close').addEventListener('click', () => cartDialog.close());
cartDialog.addEventListener('click', event => {
  if (event.target !== cartDialog) return;
  const rect = cartDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) cartDialog.close();
});
document.querySelector('.clear-cart').addEventListener('click', () => { cart = []; persistCart(); renderCart(); });
window.addEventListener('hashchange', () => {
  const category = location.hash.slice(1);
  if (categories[category]) renderCategory(category);
});
updateCartCount();
renderCategory(categories[location.hash.slice(1)] ? location.hash.slice(1) : 'ranks');
