// script.js – Client-side logic with simulated server

const products = [
    { id: 1, name: "Neon Wireless Earbuds", price: 89.99, img: "earbuds", stock: 20 },
    { id: 2, name: "Rainbow Smartwatch", price: 249.99, img: "watch", stock: 12 },
    { id: 3, name: "Sunset Laptop Sleeve", price: 34.99, img: "sleeve", stock: 30 },
    { id: 4, name: "Aurora USB-C Hub", price: 59.99, img: "hub", stock: 18 },
    { id: 5, name: "Galaxy Mechanical Keyboard", price: 149.99, img: "keyboard", stock: 8 },
    { id: 6, name: "Prism Webcam 4K", price: 119.99, img: "webcam", stock: 15 }
];

let cart = [];
let currentOrder = null;

// DOM
const els = {
    products: document.getElementById('products'),
    cartItems: document.getElementById('cart-items'),
    cartCount: document.getElementById('cart-count'),
    cartTotal: document.getElementById('cart-total'),
    checkoutBtn: document.getElementById('checkout-btn'),
    checkoutForm: document.getElementById('checkout-form'),
    orderId: document.getElementById('order-id'),
    trackingNumber: document.getElementById('tracking-number'),
    trackBtn: document.getElementById('track-btn'),
    doTrack: document.getElementById('do-track'),
    trackInput: document.getElementById('track-input'),
    trackingStatus: document.getElementById('tracking-status'),
    sections: {
        products: document.getElementById('products-section'),
        cart: document.getElementById('cart-section'),
        checkout: document.getElementById('checkout-section'),
        confirm: document.getElementById('confirmation-section'),
        tracking: document.getElementById('tracking-section')
    }
};

// Render Products
function renderProducts() {
    els.products.innerHTML = '';
    products.forEach(p => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-img" style="background-image: url('https://picsum.photos/300/180?random=${p.id}')"></div>
            <div class="card-body">
                <div class="card-title">${p.name}</div>
                <div class="card-price">$$  {p.price.toFixed(2)}</div>
                <button class="btn btn-primary" ${p.stock === 0 ? 'disabled' : ''} 
                        onclick="addToCart(${p.id})">
                    ${p.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
            </div>
        `;
        els.products.appendChild(card);
    });
}

// Cart Management
function addToCart(id) {
    const product = products.find(p => p.id === id);
    if (!product || product.stock === 0) return;

    const item = cart.find(i => i.id === id);
    if (item) {
        if (item.quantity < product.stock) item.quantity++;
        else { alert('Not enough stock!'); return; }
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    product.stock--;
    updateCart();
    renderProducts();
}

function updateCart() {
    els.cartItems.innerHTML = '';
    let total = 0, count = 0;

    cart.forEach(item => {
        const price = item.price * item.quantity;
        total += price; count += item.quantity;
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <span><strong>${item.name}</strong> × ${item.quantity}</span>
            <span>  $${price.toFixed(2)}</span>
        `;
        els.cartItems.appendChild(div);
    });

    els.cartCount.textContent = count;
    els.cartTotal.textContent = `$${total.toFixed(2)}`;
    els.checkoutBtn.disabled = cart.length === 0;
}

// Navigation
function show(section) {
    Object.values(els.sections).forEach(s => s.classList.add('hidden'));
    els.sections[section].classList.remove('hidden');
}
document.querySelectorAll('.nav a').forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        const target = link.getAttribute('href').slice(1);
        if (target === 'cart') show('cart');
        else show('products');
    });
});

// Checkout
els.checkoutBtn.onclick = () => show('checkout');
els.checkoutForm.onsubmit = async e => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const payload = {
        items: cart,
        customer: {
            name: formData.getAll('input')[0].value,
            email: formData.getAll('input')[1].value,
            address: formData.getAll('textarea')[0].value
        },
        payment: {
            card: formData.getAll('input')[2].value,
            expiry: formData.getAll('input')[3].value,
            cvv: formData.getAll('input')[4].value
        }
    };

    try {
        const res = await server('/checkout', payload);
        currentOrder = res.order;
        show('confirm');
        els.orderId.textContent = currentOrder.id;
        els.trackingNumber.textContent = currentOrder.tracking;
        cart = [];
        updateCart();
        renderProducts();
    } catch (err) {
        alert('Payment failed. Try again.');
    }
};

// Tracking
els.trackBtn.onclick = () => {
    show('tracking');
    els.trackInput.value = currentOrder.tracking;
    trackShipment(currentOrder.tracking);
};
els.doTrack.onclick = () => trackShipment(els.trackInput.value.trim());

async function trackShipment(num) {
    if (!num) return;
    try {
        const status = await server(`/track/${num}`);
        renderTimeline(status);
    } catch {
        els.trackingStatus.innerHTML = '<p style="color:#e17055">Invalid tracking number.</p>';
    }
}

function renderTimeline(data) {
    const steps = [
        'Order Placed', 'Processing', 'Shipped',
        'In Transit', 'Out for Delivery', 'Delivered'
    ];
    let html = '';
    steps.forEach((step, i) => {
        const active = i <= data.step;
        const current = i === data.step;
        html += `
            <div class="timeline-step ${active ? 'active' : ''} ${current ? 'current' : ''}">
                <div class="dot"></div>
                <div>
                    ${step}
                    ${current ? `<br><small>${data.msg} • ${data.time}</small>` : ''}
                </div>
            </div>
        `;
    });
    els.trackingStatus.innerHTML = html;
}

// Simulated Server
async function server(endpoint, body) {
    await new Promise(r => setTimeout(r, 600 + Math.random() * 800));

    if (endpoint === '/checkout') {
        const outOfStock = body.items.some(it =>
            products.find(p => p.id === it.id).stock < 0
        );
        if (outOfStock) throw new Error('stock');
        return {
            order: {
                id: 'ORD' + Date.now().toString(36).toUpperCase().slice(-6),
                tracking: 'TRK' + Math.random().toString(36).substr(2, 9).toUpperCase()
            }
        };
    }

    if (endpoint.startsWith('/track/')) {
        const hash = endpoint.split('/').pop().split('').reduce((a,b)=>a+b.charCodeAt(0),0);
        const statuses = [
            { step: 0, msg: 'Order confirmed', time: 'Nov 8, 10:30 AM' },
            { step: 1, msg: 'Preparing package', time: 'Nov 8, 2:15 PM' },
            { step: 2, msg: 'Shipped via Express', time: 'Nov 9, 9:00 AM' },
            { step: 3, msg: 'At sorting center', time: 'Nov 9, 3:45 PM' },
            { step: 4, msg: 'Out for delivery', time: 'Nov 10, 8:00 AM' },
            { step: 5, msg: 'Delivered!', time: 'Nov 10, 11:20 AM' }
        ];
        return statuses[hash % statuses.length];
    }
}

// Init
renderProducts();
updateCart();
show('products');