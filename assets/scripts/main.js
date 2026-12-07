let allProducts = [];
let cart = [];
const favoriteIds = new Set();

const productsContainer = document.querySelector('.products-grid');
const loader = document.getElementById('loader');
const searchInput = document.getElementById('searchInput');
const searchResultCount = document.getElementById('searchResultCount');
const favoritesZone = document.getElementById('favoritesZone');
const favoritesList = document.getElementById('favoritesList');
const cartOverlay = document.getElementById('cartOverlay');
const openCartBtn = document.getElementById('openCartBtn');
const closeCartBtn = document.getElementById('closeCartBtn');
const cartItemsContainer = document.getElementById('cartItemsContainer');
const orderForm = document.getElementById('checkoutOrderForm');

async function fetchProducts() {
  const response = await fetch('https://fakestoreapi.com/products?limit=8');
  if (!response.ok) {
    throw new Error('Помилка завантаження товарів');
  }
  const products = await response.json();
  return products.map(item => ({
    ...item,
    price: Number((item.price * 40).toFixed(2))
  }));
}

function renderProducts(products) {
  if (!products || products.length === 0) {
    productsContainer.innerHTML = '<p class="no-products">Товарів не знайдено</p>';
    return;
  }

  productsContainer.innerHTML = products.map(product => `
    <article class="product-card" draggable="true" data-id="${product.id}">
      <img src="${product.image}" alt="${product.title}" draggable="false">
      <h3>${product.title}</h3>
      <p class="price">${product.price.toFixed(2)} грн</p>
      <button class="btn btn-buy" data-id="${product.id}">Купити</button>
    </article>
  `).join('');
}

async function initShop() {
  try {
    loader.classList.remove('hidden');
    productsContainer.innerHTML = '';
    const data = await fetchProducts();
    allProducts = data;
    loader.classList.add('hidden');
    renderProducts(data);
  } catch (error) {
    loader.textContent = 'Не вдалося завантажити каталог.';
  }
}

searchInput.addEventListener('input', (event) => {
  const searchQuery = event.target.value.trim().toLowerCase();

  const matchedProducts = allProducts.filter(product => {
    return product.title.toLowerCase().includes(searchQuery);
  });

  if (searchQuery.length > 0) {
    searchResultCount.textContent = `Знайдено товарів: ${matchedProducts.length}`;
  } else {
    searchResultCount.textContent = '';
  }

  renderProducts(matchedProducts);
});

function addToCart(productId) {
  const product = allProducts.find(item => item.id === Number(productId));
  if (!product) return;

  const existingItem = cart.find(item => item.id === product.id);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      quantity: 1
    });
  }

  renderCartItems();
  updateCartSummary();
}

function renderCartItems() {
  if (cart.length === 0) {
    cartItemsContainer.innerHTML = '<p>Кошик порожній</p>';
    return;
  }

  cartItemsContainer.innerHTML = cart.map(item => `
    <div class="cart-item-row">
      <span>${item.title} (x${item.quantity})</span>
      <strong>${(item.price * item.quantity).toFixed(2)} грн</strong>
    </div>
  `).join('');
}

function updateCartSummary() {
  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotalSum = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const cartBadge = document.getElementById('num') || document.getElementById('cartCountBadge');
  const cartPriceElement = document.getElementById('total') || document.getElementById('cartTotalPrice');
  const modalTotalElement = document.getElementById('cartTotalSum');

  if (cartBadge) cartBadge.textContent = totalItems;
  if (cartPriceElement) cartPriceElement.textContent = `${subtotalSum.toFixed(2)} грн`;
  if (modalTotalElement) modalTotalElement.textContent = subtotalSum.toFixed(2);

  return subtotalSum;
}

productsContainer.addEventListener('click', (event) => {
  if (event.target.classList.contains('btn-buy')) {
    const productId = event.target.dataset.id;
    addToCart(productId);
  }
});

productsContainer.addEventListener('dragstart', (event) => {
  const card = event.target.closest('.product-card');
  if (card) {
    event.dataTransfer.setData('text/plain', card.dataset.id);
    card.classList.add('dragging');
  }
});

productsContainer.addEventListener('dragend', (event) => {
  const card = event.target.closest('.product-card');
  if (card) {
    card.classList.remove('dragging');
  }
});

favoritesZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  favoritesZone.classList.add('drag-over');
});

favoritesZone.addEventListener('dragleave', () => {
  favoritesZone.classList.remove('drag-over');
});

favoritesZone.addEventListener('drop', (event) => {
  event.preventDefault();
  favoritesZone.classList.remove('drag-over');

  const productId = event.dataTransfer.getData('text/plain');
  const product = allProducts.find(item => item.id === Number(productId));

  if (product && !favoriteIds.has(product.id)) {
    favoriteIds.add(product.id);
    favoritesList.innerHTML += `<div class="fav-item">⭐ ${product.title}</div>`;
  }
});

function openCartModal() {
  renderCartItems();
  updateCartSummary();
  cartOverlay.classList.remove('hidden');
}

function closeCartModal() {
  cartOverlay.classList.add('hidden');
}

openCartBtn.addEventListener('click', openCartModal);
closeCartBtn.addEventListener('click', closeCartModal);
cartOverlay.addEventListener('click', (event) => {
  if (event.target === cartOverlay) {
    closeCartModal();
  }
});

if (orderForm) {
  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(orderForm);

    const rawName = formData.get('clientName') || '';
    const rawPhone = formData.get('clientPhone') || '';
    const rawEmail = formData.get('clientEmail') || '';
    const rawPromo = formData.get('orderPromo') || '';

    const cleanName = rawName.trim().replace(/\s+/g, ' ');
    const cleanPhone = rawPhone.replaceAll(/[\s\(\)\-]/g, '');
    const cleanEmail = rawEmail.trim().toLowerCase();
    const cleanPromo = rawPromo.trim().toUpperCase();

    const isFormValid = validateCheckoutForm(cleanName, cleanPhone, cleanEmail);
    if (!isFormValid) {
      return;
    }

    completeCheckoutProcess(cleanName, cleanPhone, cleanEmail, cleanPromo);
  });
}

function validateCheckoutForm(name, phone, email) {
  let isValid = true;

  document.getElementById('nameError').textContent = '';
  document.getElementById('phoneError').textContent = '';
  document.getElementById('emailError').textContent = '';

  const words = name.split(' ').filter(Boolean);
  if (words.length < 2 || name.length < 5) {
    document.getElementById('nameError').textContent = "Введіть повне ім'я та прізвище (щонайменше 2 слова).";
    isValid = false;
  }

  const phonePattern = /^\+?380\d{9}$/;
  if (!phonePattern.test(phone)) {
    document.getElementById('phoneError').textContent = "Введіть коректний номер у форматі +380XXXXXXXXX.";
    isValid = false;
  }

  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailPattern.test(email)) {
    document.getElementById('emailError').textContent = "Введіть дійсну поштову адресу (наприклад, user@mail.com).";
    isValid = false;
  }

  return isValid;
}

function completeCheckoutProcess(name, phone, email, promo) {
  if (cart.length === 0) {
    alert("Ваш кошик порожній! Спочатку додайте товари до кошика.");
    return;
  }

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  let discountPercent = 0;
  if (promo === 'SALE10') {
    discountPercent = 10;
  }

  const discountAmount = Math.round(subtotal * (discountPercent / 100));
  const finalAmount = Math.max(0, subtotal - discountAmount);

  const orderData = {
    customer: {
      name: name,
      phone: phone,
      email: email
    },
    items: cart.map(item => ({
      id: item.id,
      title: item.title,
      quantity: item.quantity,
      price: item.price,
      cost: Number((item.price * item.quantity).toFixed(2))
    })),
    promoCode: promo || null,
    discountAmount: discountAmount,
    totalToPay: Number(finalAmount.toFixed(2)),
    createdAt: new Date().toISOString()
  };

  console.log("Замовлення сформовано (JSON Payload):", orderData);
  alert(`Дякуємо, ${name}! Замовлення на суму ${finalAmount} грн успішно прийнято.`);

  cart = [];
  updateCartSummary();
  orderForm.reset();

  if (typeof closeCartModal === 'function') {
    closeCartModal();
  }
}

initShop();