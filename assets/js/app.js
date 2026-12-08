/**
 * Tinyco Interactive Storefront & PWA Engine
 */
(function () {
  const CART_KEY = 'tinyco_cart_v1';
  const FEEDBACK_KEY = 'tinyco_feedback_v1';
  const root = document.body.dataset.root || './';
  const currentPage = document.body.dataset.page || 'home';
  const cfg = window.TINYCO_CONFIG;

  const ICON_SVG = {
    brushSparkle: `<svg class="tiny-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z"/><path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7"/><path d="M5 3v4M3 5h4"/></svg>`,
    scissors: `<svg class="tiny-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/></svg>`,
    bookOpen: `<svg class="tiny-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
    newspaper: `<svg class="tiny-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>`,
    lightbulb: `<svg class="tiny-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`,
    bookmark: `<svg class="tiny-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`
  };

  let deferredInstallPrompt = null;
  let liveProducts = [];
  let liveCategories = [];
  let liveChristmas = [];
  let liveSiteMedia = {};

  function assetPath(rel) {
    if (!rel) return root + 'assets/images/cat-keychain.svg';
    if (rel.startsWith('data:') || rel.startsWith('http') || rel.startsWith('../')) return rel;
    return root + rel;
  }

  function getActiveCategories() {
    return liveCategories.length ? liveCategories : window.TINYCO_CATEGORIES || [];
  }

  function getActiveProducts() {
    return liveProducts;
  }

  function getCategoryLabel(slug) {
    const found = getActiveCategories().find((c) => c.slug === slug || c.id === slug);
    return found ? found.name : slug;
  }

  function getProductPricing(p) {
    if (window.TinycoDB && typeof window.TinycoDB.computePricing === 'function') {
      return window.TinycoDB.computePricing(p);
    }
    const orig = Number(p.originalPrice || 0);
    const price = Number(p.price || orig);
    return {
      originalPrice: orig,
      finalPrice: price,
      discountPercent: orig > price ? Math.round(((orig - price) / orig) * 100) : 0,
      hasDiscount: orig > price
    };
  }

  function getProductMainImg(p) {
    if (window.TinycoDB && typeof window.TinycoDB.getMainImage === 'function') {
      return window.TinycoDB.getMainImage(p);
    }
    return { src: p.image || 'assets/images/cat-keychain.svg', alt: p.name };
  }

  function isProductAvailable(p) {
    if (window.TinycoDB && typeof window.TinycoDB.isAvailableForPurchase === 'function') {
      return window.TinycoDB.isAvailableForPurchase(p);
    }
    return p.status !== 'Out of Stock' && Number(p.stock ?? 1) > 0;
  }

  function pagePath(slug) {
    if (!slug || slug === 'home') return root + 'index.html';
    return root + slug + '/index.html';
  }

  function formatRupiah(amount) {
    return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
  }

  function discountPercent(original, current) {
    if (!original || original <= current) return 0;
    return Math.round(((original - current) / original) * 100);
  }

  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadges();
  }

  function addToCart(productId, qty = 1, note = '') {
    const product = getActiveProducts().find((p) => p.id === productId);
    if (!product) return;

    if (!isProductAvailable(product)) {
      showToast(`Maaf, "${product.name}" sedang habis (Out of Stock).`);
      return;
    }

    const pricing = getProductPricing(product);
    const mainImg = getProductMainImg(product);
    const catLabel = getCategoryLabel(product.category);

    const cart = getCart();
    const existing = cart.find((item) => item.id === productId && (item.note || '') === (note || ''));
    if (existing) {
      existing.qty += qty;
      existing.price = pricing.finalPrice;
      existing.originalPrice = pricing.originalPrice;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        categoryLabel: catLabel,
        price: pricing.finalPrice,
        originalPrice: pricing.originalPrice,
        image: mainImg.src,
        qty: qty,
        note: note
      });
    }
    saveCart(cart);
    showToast(`"${product.name}" berhasil dimasukkan ke keranjang!`);
  }

  function updateCartBadges() {
    const cart = getCart();
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = totalQty;
      el.classList.toggle('d-none', totalQty === 0);
    });
  }

  function showToast(message) {
    let container = document.getElementById('tinyco-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'tinyco-toast-container';
      container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      container.style.zIndex = '1090';
      document.body.appendChild(container);
    }

    const toastEl = document.createElement('div');
    toastEl.className = 'toast tiny-toast border-0 align-items-center show';
    toastEl.setAttribute('role', 'alert');
    toastEl.innerHTML = `
      <div class="d-flex align-items-center p-2">
        <div class="toast-body d-flex align-items-center gap-2">
          <i class="bi bi-bag-check-fill text-warning fs-5"></i>
          <span>${message}</span>
        </div>
        <a href="${pagePath('cart')}" class="btn btn-sm btn-light rounded-pill fw-semibold me-2 text-nowrap">Lihat Cart</a>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close"></button>
      </div>
    `;
    toastEl.querySelector('.btn-close').addEventListener('click', () => toastEl.remove());
    container.appendChild(toastEl);
    setTimeout(() => {
      if (toastEl.parentNode) toastEl.remove();
    }, 3800);
  }

  function openWhatsApp(text) {
    const url = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
  }

  /* ========================================================================
     Render Shared Header & Footer
     ======================================================================== */
  function renderHeader() {
    const mount = document.getElementById('site-header');
    if (!mount) return;

    const navItems = [
      { id: 'home', label: 'Home', slug: 'home' },
      { id: 'product', label: 'Our Product', slug: 'product' },
      { id: 'shop', label: 'Shop', slug: 'shop' },
      { id: 'contact', label: 'Contact', slug: 'contact' },
      { id: 'sample-page', label: 'More', slug: 'sample-page' }
    ];

    mount.innerHTML = `
      <nav class="navbar navbar-expand-lg tiny-navbar fixed-top" id="tinyMainNav">
        <div class="container py-1">
          <button type="button" class="tiny-logo-btn" id="tinyLogoTrigger" title="Klik untuk membaca Artikel Tinyco">
            <img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco" class="tiny-logo-img">
          </button>

          <div class="d-flex align-items-center gap-2 d-lg-none">
            <a href="${pagePath('cart')}" class="btn btn-sm btn-tiny-blush btn-pop position-relative px-3" aria-label="Keranjang Belanja">
              <i class="bi bi-bag-heart"></i>
              <span class="cart-badge-pill ms-1 d-none" data-cart-count>0</span>
            </a>
            <button class="navbar-toggler border-0 shadow-none" type="button" data-bs-toggle="collapse" data-bs-target="#tinyNavCollapse" aria-controls="tinyNavCollapse" aria-expanded="false" aria-label="Toggle navigation">
              <span class="navbar-toggler-icon"></span>
            </button>
          </div>

          <div class="collapse navbar-collapse" id="tinyNavCollapse">
            <ul class="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-1 align-items-lg-center">
              ${navItems
                .map(
                  (item) => `
                  <li class="nav-item">
                    <a class="nav-link tiny-nav-link ${item.extraClass || ''} ${currentPage === item.id ? 'active' : ''}" href="${pagePath(item.slug)}">${item.label}</a>
                  </li>`
                )
                .join('')}
              <li class="nav-item dropdown">
                <a class="nav-link tiny-nav-link dropdown-toggle ${
                  getActiveCategories().some((c) => c.slug === currentPage) ? 'active' : ''
                }" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                  Kategori
                </a>
                <ul class="dropdown-menu border-0 shadow-lg rounded-4 p-2">
                  ${getActiveCategories()
                    .map((cat) => {
                      const knownPages = ['keychains', 'mirror', 'bros', 'clawclip', 'hairclip', 'hairband', 'bouquet'];
                      const href = knownPages.includes(cat.slug) ? pagePath(cat.slug) : pagePath('shop') + '?cat=' + encodeURIComponent(cat.slug);
                      return `
                    <li>
                      <a class="dropdown-item rounded-3 py-2 d-flex justify-content-between align-items-center ${
                        currentPage === cat.slug ? 'active bg-danger-subtle text-dark fw-semibold' : ''
                      }" href="${href}">
                        <span>${cat.name}</span>
                        <small class="text-muted ms-3">${cat.subtitle || ''}</small>
                      </a>
                    </li>`;
                    })
                    .join('')}
                </ul>
              </li>
            </ul>

            <div class="d-flex align-items-center gap-2 mt-2 mt-lg-0">
              <button type="button" class="btn btn-sm btn-tiny-outline btn-pop" data-open-custom>
                ${ICON_SVG.brushSparkle} <span class="ms-1">Custom</span>
              </button>
              <a href="${pagePath('cart')}" class="btn btn-sm btn-tiny-primary btn-pop d-none d-lg-inline-flex align-items-center gap-2">
                <i class="bi bi-bag-heart-fill"></i>
                <span>Cart</span>
                <span class="cart-badge-pill bg-white text-dark d-none" data-cart-count>0</span>
              </a>
            </div>
          </div>
        </div>
      </nav>
    `;

    const syncNavOffset = () => {
      const nav = document.getElementById('tinyMainNav');
      const collapse = document.getElementById('tinyNavCollapse');
      if (nav && (!collapse || !collapse.classList.contains('show'))) {
        document.body.style.paddingTop = nav.offsetHeight + 'px';
      }
    };
    syncNavOffset();
    window.addEventListener('resize', syncNavOffset);

    window.addEventListener('scroll', () => {
      const nav = document.getElementById('tinyMainNav');
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
    });
  }

  function renderFooter() {
    const mount = document.getElementById('site-footer');
    if (!mount) return;

    mount.innerHTML = `
      <footer class="tiny-footer">
        <div class="container">
          <div class="row g-4 pb-4">
            <div class="col-lg-4 col-md-6">
              <div class="mb-3">
                <span class="tiny-footer-logo-wrap">
                  <img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco" style="height:38px;width:auto;">
                </span>
              </div>
              <p class="small opacity-75 mb-3">
                Kerajinan tangan aksesori kawat bulu (chenille stem) berdesain minimalis dan hangat dari Solo. Cocok untuk pecinta DIY, hadiah wisuda, dan pemanis gaya harianmu.
              </p>
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-sm btn-tiny-blush btn-pop" id="footerArticleBtn">
                  ${ICON_SVG.bookOpen} <span class="ms-1">Baca Artikel Tinyco</span>
                </button>
                <button type="button" class="btn btn-sm btn-outline-light rounded-pill btn-pop d-none" id="pwaInstallBtn">
                  <i class="bi bi-download me-1"></i> Install App
                </button>
              </div>
            </div>

            <div class="col-lg-2 col-md-6 col-6">
              <h6 class="fw-bold mb-3">Navigasi</h6>
              <ul class="list-unstyled small d-flex flex-column gap-2">
                <li><a href="${pagePath('home')}">Home</a></li>
                <li><a href="${pagePath('product')}">Our Product</a></li>
                <li><a href="${pagePath('shop')}">Shop</a></li>
                <li><a href="${pagePath('best-seller')}">Best Seller</a></li>
                <li><a href="${pagePath('cart')}">Cart</a></li>
                <li><a href="${pagePath('contact')}">Contact</a></li>
                <li><a href="${pagePath('sample-page')}">More</a></li>
                <li><a href="${pagePath('admin')}">Admin Dashboard</a></li>
              </ul>
            </div>

            <div class="col-lg-3 col-md-6 col-6">
              <h6 class="fw-bold mb-3">Kategori</h6>
              <ul class="list-unstyled small d-flex flex-column gap-2">
                ${getActiveCategories()
                  .map((c) => {
                    const knownPages = ['keychains', 'mirror', 'bros', 'clawclip', 'hairclip', 'hairband', 'bouquet'];
                    const href = knownPages.includes(c.slug) ? pagePath(c.slug) : pagePath('shop') + '?cat=' + encodeURIComponent(c.slug);
                    return `<li><a href="${href}">${c.name} <span class="opacity-50">${c.subtitle ? '(' + c.subtitle + ')' : ''}</span></a></li>`;
                  })
                  .join('')}
              </ul>
            </div>

            <div class="col-lg-3 col-md-6">
              <h6 class="fw-bold mb-3">Lokasi &amp; Sosial</h6>
              <ul class="list-unstyled small d-flex flex-column gap-2">
                <li>
                  <a href="${cfg.mapsUrl}" target="_blank" rel="noopener">
                    <i class="bi bi-geo-alt-fill text-warning me-2"></i>${cfg.address}
                  </a>
                </li>
                <li>
                  <a href="${cfg.instagramUrl}" target="_blank" rel="noopener">
                    <i class="bi bi-instagram text-warning me-2"></i>Instagram: ${cfg.instagramHandle}
                  </a>
                </li>
                <li>
                  <a href="#" data-open-custom>
                    <i class="bi bi-whatsapp text-warning me-2"></i>Pesan Custom via WhatsApp
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <hr class="tiny-footer-divider">

          <div class="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 pt-2 small opacity-75">
            <span>&copy; ${new Date().getFullYear()} Tinyco Craft Studio — Handmade in Solo.</span>
            <span>Minimalist Fuzzy Wire Accessories PWA</span>
          </div>
        </div>
      </footer>
    `;

    const artBtn = document.getElementById('footerArticleBtn');
    if (artBtn) artBtn.addEventListener('click', openArticleModal);

    const installBtn = document.getElementById('pwaInstallBtn');
    if (installBtn && deferredInstallPrompt) {
      installBtn.classList.remove('d-none');
      installBtn.addEventListener('click', triggerPwaInstall);
    }
  }

  /* ========================================================================
     Shared Modals: Artikel Tinyco, Detail Produk, Pesan Custom
     ======================================================================== */
  function ensureGlobalModals() {
    if (document.getElementById('tinyArticleModal')) return;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <!-- Modal: Artikel Tinyco (Logo Click) -->
      <div class="modal fade" id="tinyArticleModal" tabindex="-1" aria-labelledby="tinyArticleModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content border-0 rounded-4 overflow-hidden shadow-lg">
            <div class="modal-header border-0 px-4 pt-4 pb-2" style="background: linear-gradient(135deg, #F2D7DB, #D88C9A);">
              <div>
                <span class="tiny-pill-tag mb-2">
                  <img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco Logo" style="height:18px;width:auto;object-fit:contain;">
                  Brand Story &amp; Artikel
                </span>
                <h3 class="modal-title fw-bold mb-0" id="tinyArticleModalLabel">Tentang Tinyco: Hangatnya Karya Kawat Bulu dari Solo</h3>
              </div>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
              <div class="row g-4 align-items-center mb-3">
                <div class="col-md-5 text-center">
                  <div class="p-3 rounded-4 shadow-sm" style="background:#FAF7F2; border:1px solid var(--tiny-border);">
                    <img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco Official Logo" class="img-fluid" style="max-height:180px; width:100%; object-fit:contain; object-position:center center;">
                  </div>
                </div>
                <div class="col-md-7">
                  <div class="d-inline-flex align-items-center gap-2 small fw-semibold mb-2" style="color:var(--tiny-burgundy);">
                    <img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco" style="height:16px;width:auto;object-fit:contain;">
                    <span>Berita &amp; Cerita Studio</span>
                  </div>
                  <p class="mb-2">
                    <strong>Tinyco</strong> lahir dari kecintaan terhadap kerajinan tangan (<em>DIY craft</em>) menggunakan kawat bulu (<em>chenille stem</em>) yang lembut, lentur, dan penuh warna.
                  </p>
                  <p class="mb-2">
                    Berlokasi di <strong>Jl. Sidomukti Utara 2, Solo</strong>, setiap helai kawat bulu kami rangkai secara manual menjadi aksesori harian yang manis: mulai dari gantungan kunci tulip, cermin hias, bros hijab, jedai bunga, hairclip, bando, hingga buket bunga abadi.
                  </p>
                  <p class="mb-0 text-muted small">
                    Kami percaya benda kecil buatan tangan mampu membawa senyum hangat—baik untuk dipakai sendiri maupun diberikan sebagai hadiah personal bagi orang tersayang.
                  </p>
                </div>
              </div>
              <div class="p-3 rounded-4" style="background:#FDF7F8; border:1px dashed rgba(90,15,26,0.28);">
                <h6 class="fw-bold mb-2 d-flex align-items-center gap-2">
                  <img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco" style="height:18px;width:auto;object-fit:contain;">
                  <span>Kenapa Memilih Karya Tinyco?</span>
                </h6>
                <div class="row g-2 small">
                  <div class="col-sm-4 d-flex align-items-center gap-2"><img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco" style="height:14px;width:auto;object-fit:contain;"> 100% Handmade &amp; Rapi</div>
                  <div class="col-sm-4 d-flex align-items-center gap-2"><img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco" style="height:14px;width:auto;object-fit:contain;"> Bebas Request Warna</div>
                  <div class="col-sm-4 d-flex align-items-center gap-2"><img src="${assetPath('assets/images/tinyco-logo.png')}" alt="Tinyco" style="height:14px;width:auto;object-fit:contain;"> Harga Ramah Pelajar</div>
                </div>
              </div>
            </div>
            <div class="modal-footer border-0 px-4 pb-4 pt-0 justify-content-between">
              <a href="${pagePath('article')}" class="btn btn-tiny-blush btn-pop">Halaman Artikel</a>
              <div class="d-flex gap-2">
                <a href="${pagePath('product')}" class="btn btn-tiny-outline btn-pop">Eksplor Our Product</a>
                <a href="${pagePath('shop')}" class="btn btn-tiny-primary btn-pop">Belanja di Shop</a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal: Detail Produk (Product Card Click) -->
      <div class="modal fade" id="tinyProductModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered">
          <div class="modal-content border-0 rounded-4 overflow-hidden shadow-lg">
            <div class="modal-body p-0">
              <button type="button" class="btn-close position-absolute top-0 end-0 m-3 z-3" data-bs-dismiss="modal" aria-label="Close"></button>
              <div class="row g-0">
                <div class="col-md-5 d-flex flex-column align-items-center justify-content-center p-4" style="background: linear-gradient(150deg, #F2D7DB, #FFFFFF);">
                  <img id="modalProdImg" src="" alt="" class="img-fluid rounded-3" style="max-height: 240px; object-fit: contain;">
                  <div id="modalProdThumbs" class="d-flex flex-wrap gap-2 justify-content-center mt-2"></div>
                </div>
                <div class="col-md-7 p-4 d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex align-items-center gap-2 mb-2">
                      <span id="modalProdCat" class="tiny-pill-tag">Kategori</span>
                      <span id="modalProdBadge" class="badge rounded-pill d-none" style="background:#D88C9A;color:#3D0910;">Best Seller</span>
                    </div>
                    <h3 id="modalProdName" class="fw-bold mb-2">Nama Produk</h3>
                    <div class="mb-3">
                      <span id="modalProdOrig" class="price-original fs-6"></span>
                      <span id="modalProdPrice" class="price-discount fs-4"></span>
                      <span id="modalProdDisc" class="badge rounded-pill ms-2" style="background:#5A0F1A;color:#F2D7DB;"></span>
                    </div>
                    <p id="modalProdDesc" class="text-muted small mb-3"></p>
                    <p id="modalProdDetails" class="small mb-3"></p>
                  </div>

                  <div>
                    <div class="row g-2 align-items-center mb-3">
                      <div class="col-auto">
                        <label class="small fw-semibold">Jumlah</label>
                      </div>
                      <div class="col-auto">
                        <div class="input-group input-group-sm" style="width:115px;">
                          <button class="btn btn-outline-secondary" type="button" id="modalQtyMinus">-</button>
                          <input type="number" class="form-control text-center" id="modalQtyInput" value="1" min="1" max="50">
                          <button class="btn btn-outline-secondary" type="button" id="modalQtyPlus">+</button>
                        </div>
                      </div>
                    </div>
                    <div class="d-flex flex-wrap gap-2">
                      <button type="button" class="btn btn-tiny-primary btn-pop flex-grow-1" id="modalAddToCartBtn">
                        <i class="bi bi-bag-plus me-1"></i> Masukkan Keranjang
                      </button>
                      <button type="button" class="btn btn-tiny-blush btn-pop" id="modalCustomSimilarBtn">
                        <i class="bi bi-palette me-1"></i> Custom Warna
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal: Pesan Custom (Custom Note + Sample Photos -> WhatsApp) -->
      <div class="modal fade" id="tinyCustomModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content border-0 rounded-4 overflow-hidden shadow-lg">
            <div class="modal-header border-0 px-4 pt-4 pb-2" style="background: linear-gradient(120deg, #D88C9A, #F2D7DB);">
              <div>
                <span class="tiny-pill-tag mb-1">${ICON_SVG.brushSparkle} Custom Studio</span>
                <h4 class="modal-title fw-bold mb-0">Pesan Custom Aksesoris Kawat Bulu</h4>
              </div>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
              <div class="alert border-0 rounded-4 mb-4" style="background:#FDF7F8; border-left:4px solid #5A0F1A !important;">
                <h6 class="fw-bold mb-1 d-flex align-items-center gap-2">${ICON_SVG.brushSparkle} <span>Note &amp; Panduan Custom:</span></h6>
                <ul class="small mb-0 ps-3">
                  <li>Bisa pilih jenis produk (Keychain, Mirror, Bros, Clawclip, Hairclip, Hairband, atau Bouquet).</li>
                  <li>Bebas request kombinasi warna (contoh: Burgundy + Blush Pink, Biru Denim + Cream).</li>
                  <li>Estimasi pengerjaan handmade 1–3 hari kerja sesuai jumlah antrean.</li>
                </ul>
              </div>

              <h6 class="fw-bold mb-2">Contoh Inspirasi Custom:</h6>
              <div class="row g-2 mb-4">
                <div class="col-4">
                  <div class="p-2 rounded-3 text-center bg-light border">
                    <img id="modalCustomSampleImg1" src="${assetPath(liveSiteMedia.customOrder?.src || 'assets/images/custom-order.jpg')}" alt="Contoh Custom Order" class="img-fluid rounded-2 mb-1" style="height:82px;width:100%;object-fit:contain;object-position:center center;">
                    <div class="small fw-semibold">Custom Order</div>
                  </div>
                </div>
                <div class="col-4">
                  <div class="p-2 rounded-3 text-center bg-light border">
                    <img id="modalCustomSampleImg2" src="${assetPath(liveSiteMedia.bouquetWarna?.src || 'assets/images/bouquet-warna.jpg')}" alt="Bouquet Warna Pilihan" class="img-fluid rounded-2 mb-1" style="height:82px;width:100%;object-fit:contain;object-position:center center;">
                    <div class="small fw-semibold">Bouquet Warna Pilihan</div>
                  </div>
                </div>
                <div class="col-4">
                  <div class="p-2 rounded-3 text-center bg-light border">
                    <img id="modalCustomSampleImg3" src="${assetPath(liveSiteMedia.charmInisial?.src || 'assets/images/charm-inisial.jpg')}" alt="Charm &amp; Inisial" class="img-fluid rounded-2 mb-1" style="height:82px;width:100%;object-fit:contain;object-position:center center;">
                    <div class="small fw-semibold">Charm &amp; Inisial</div>
                  </div>
                </div>
              </div>

              <form id="tinyCustomForm" class="row g-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold">Nama Kamu</label>
                  <input type="text" class="form-control rounded-3" id="customName" placeholder="Misal: Dinda" required>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold">Kategori Custom</label>
                  <select class="form-select rounded-3" id="customCategory">
                    ${window.TINYCO_CATEGORIES.map((c) => `<option value="${c.name}">${c.name} (${c.subtitle})</option>`).join('')}
                  </select>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold">Pilihan Warna Kawat Bulu</label>
                  <input type="text" class="form-control rounded-3" id="customColors" placeholder="Contoh: Rich Burgundy #5A0F1A, Dusty Rose #D88C9A, Blush #F2D7DB" required>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold">Catatan / Detail Model</label>
                  <textarea class="form-control rounded-3" id="customNotes" rows="2" placeholder="Tuliskan detail bunga, jumlah tangkai, atau kartu ucapan..." required></textarea>
                </div>
                <div class="col-12 d-grid mt-3">
                  <button type="submit" class="btn btn-tiny-primary btn-pop py-2">
                    <i class="bi bi-whatsapp me-2"></i> Lanjut Pesan Custom ke WhatsApp
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrapper);

    // Wire Custom Form submit -> WhatsApp
    document.getElementById('tinyCustomForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('customName').value.trim();
      const cat = document.getElementById('customCategory').value;
      const colors = document.getElementById('customColors').value.trim();
      const notes = document.getElementById('customNotes').value.trim();
      const msg =
        `Halo Tinyco! Saya ingin pesan *Custom Aksesoris Kawat Bulu*:\n\n` +
        `• Nama: ${name}\n` +
        `• Kategori: ${cat}\n` +
        `• Request Warna: ${colors}\n` +
        `• Catatan Model: ${notes}\n\n` +
        `Mohon info estimasi harga dan pengerjaannya ya. Terima kasih!`;
      openWhatsApp(msg);
    });
  }

  function openArticleModal() {
    ensureGlobalModals();
    const modal = new bootstrap.Modal(document.getElementById('tinyArticleModal'));
    modal.show();
  }

  function openCustomModal(prefillText = '') {
    ensureGlobalModals();
    if (prefillText) {
      const notesEl = document.getElementById('customNotes');
      if (notesEl) notesEl.value = prefillText;
    }
    const modal = new bootstrap.Modal(document.getElementById('tinyCustomModal'));
    modal.show();
  }

  function openProductModal(productId) {
    const product = getActiveProducts().find((p) => p.id === productId);
    if (!product) return;
    ensureGlobalModals();

    const pricing = getProductPricing(product);
    const mainImg = getProductMainImg(product);
    const available = isProductAvailable(product);
    const imgs = Array.isArray(product.images) && product.images.length ? product.images : [mainImg];

    const heroImg = document.getElementById('modalProdImg');
    heroImg.src = assetPath(mainImg.src);
    heroImg.alt = mainImg.alt || product.name;

    const thumbWrap = document.getElementById('modalProdThumbs');
    if (thumbWrap) {
      thumbWrap.innerHTML =
        imgs.length > 1
          ? imgs
              .map(
                (im, idx) =>
                  `<img src="${assetPath(im.src)}" alt="${im.alt || product.name}" data-modal-thumb="${idx}" style="width:44px;height:44px;object-fit:cover;border-radius:8px;cursor:pointer;border:2px solid ${
                    im.src === mainImg.src ? 'var(--tiny-burgundy)' : 'transparent'
                  };">`
              )
              .join('')
          : '';
      thumbWrap.querySelectorAll('[data-modal-thumb]').forEach((el) => {
        el.addEventListener('click', () => {
          const t = imgs[Number(el.dataset.modalThumb)];
          if (t) {
            heroImg.src = assetPath(t.src);
            heroImg.alt = t.alt || product.name;
          }
        });
      });
    }

    document.getElementById('modalProdCat').textContent = getCategoryLabel(product.category);
    document.getElementById('modalProdName').textContent = product.name;
    const origEl = document.getElementById('modalProdOrig');
    origEl.textContent = pricing.hasDiscount ? formatRupiah(pricing.originalPrice) : '';
    document.getElementById('modalProdPrice').textContent = formatRupiah(pricing.finalPrice);
    document.getElementById('modalProdDisc').textContent = pricing.hasDiscount ? `Hemat ${pricing.discountPercent}%` : '';
    document.getElementById('modalProdDesc').textContent = product.shortDesc || '';
    document.getElementById('modalProdDetails').textContent =
      (product.details || '') + (product.sku ? ` (SKU: ${product.sku} · Stok: ${product.stock ?? 0})` : '');
    document.getElementById('modalProdBadge').classList.toggle('d-none', !product.isBestSeller);

    const qtyInput = document.getElementById('modalQtyInput');
    qtyInput.value = 1;
    qtyInput.max = Math.max(1, Number(product.stock) || 1);

    document.getElementById('modalQtyMinus').onclick = () => {
      const val = parseInt(qtyInput.value, 10) || 1;
      if (val > 1) qtyInput.value = val - 1;
    };
    document.getElementById('modalQtyPlus').onclick = () => {
      const val = parseInt(qtyInput.value, 10) || 1;
      if (val < (Number(product.stock) || 50)) qtyInput.value = val + 1;
    };

    const modalEl = document.getElementById('tinyProductModal');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

    const addBtn = document.getElementById('modalAddToCartBtn');
    addBtn.disabled = !available;
    addBtn.innerHTML = available
      ? '<i class="bi bi-bag-plus me-1"></i> Masukkan Keranjang'
      : '<i class="bi bi-x-circle me-1"></i> Out of Stock';

    addBtn.onclick = () => {
      const qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);
      addToCart(product.id, qty);
      modal.hide();
    };

    document.getElementById('modalCustomSimilarBtn').onclick = () => {
      modal.hide();
      setTimeout(() => {
        openCustomModal(`Ingin custom warna mirip produk "${product.name}".`);
      }, 250);
    };

    modal.show();
  }

  /* ========================================================================
     Reusable Product Card HTML Builder
     ======================================================================== */
  function createProductCardHTML(product) {
    const pricing = getProductPricing(product);
    const mainImg = getProductMainImg(product);
    const catLabel = getCategoryLabel(product.category);
    const available = isProductAvailable(product);
    return `
      <div class="col-6 col-sm-4 col-md-3 col-xl-3">
        <div class="card-pop product-card-compact h-100 d-flex flex-column ${available ? '' : 'opacity-75'}">
          <div class="product-thumb-wrap" data-product-open="${product.id}">
            ${pricing.hasDiscount ? `<span class="badge-discount">-${pricing.discountPercent}%</span>` : ''}
            ${
              !available
                ? `<span class="badge-bestseller bg-danger text-white">Out of Stock</span>`
                : product.isBestSeller
                  ? `<span class="badge-bestseller"><i class="bi bi-star-fill me-1"></i>Best</span>`
                  : ''
            }
            <img src="${assetPath(mainImg.src)}" alt="${mainImg.alt || product.name}" loading="lazy">
            <span class="quick-pop-pill"><i class="bi bi-eye me-1"></i>Detail</span>
          </div>
          <div class="card-body-compact d-flex flex-column flex-grow-1 justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-center mb-1">
                <a href="${pagePath(product.category)}" class="prod-cat-label fw-semibold text-uppercase" style="color:var(--tiny-burgundy);">
                  ${catLabel}
                </a>
              </div>
              <h6 class="prod-title fw-bold" style="cursor:pointer;" data-product-open="${product.id}">${product.name}</h6>
              <p class="prod-desc text-muted">
                ${product.shortDesc || ''}
              </p>
            </div>
            <div>
              <div class="mb-2">
                ${pricing.hasDiscount ? `<span class="price-original">${formatRupiah(pricing.originalPrice)}</span>` : ''}
                <span class="price-discount d-inline-block">${formatRupiah(pricing.finalPrice)}</span>
              </div>
              <div class="d-grid">
                <button type="button" class="btn btn-tiny-primary btn-pop btn-add-compact" data-add-cart="${product.id}" ${available ? '' : 'disabled'}>
                  <i class="bi ${available ? 'bi-bag-plus' : 'bi-x-circle'} me-1"></i> ${available ? 'Keranjang' : 'Stok Habis'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCategoriesGrid(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const knownPages = ['keychains', 'mirror', 'bros', 'clawclip', 'hairclip', 'hairband', 'bouquet'];
    el.innerHTML = getActiveCategories()
      .map((cat) => {
        const href = knownPages.includes(cat.slug) ? pagePath(cat.slug) : pagePath('shop') + '?cat=' + encodeURIComponent(cat.slug);
        return `
      <div class="col-6 col-sm-4 col-md-3 col-lg">
        <a href="${href}" class="category-card text-decoration-none">
          <img src="${assetPath(cat.image)}" alt="${cat.name}">
          <h6 class="mb-0">${cat.name}</h6>
          <small class="text-muted" style="font-size:0.76rem;">${cat.subtitle || ''}</small>
        </a>
      </div>`;
      })
      .join('');
  }

  function renderProductsInto(containerId, products) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!products.length) {
      el.innerHTML = `
        <div class="col-12 text-center py-5">
          <p class="text-muted mb-3">Belum ada produk yang sesuai filter saat ini.</p>
          <a href="${pagePath('shop')}" class="btn btn-tiny-outline btn-pop">Lihat Semua Produk</a>
        </div>`;
      return;
    }
    el.innerHTML = products.map(createProductCardHTML).join('');
  }

  /* ========================================================================
     Criticism & Suggestions Form Handler
     ======================================================================== */
  function bindFeedbackForms() {
    document.querySelectorAll('[data-feedback-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = form.querySelector('[name="name"]').value.trim();
        const email = form.querySelector('[name="email"]').value.trim();
        const subject = form.querySelector('[name="subject"]').value.trim();
        const message = form.querySelector('[name="message"]').value.trim();

        try {
          const list = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]');
          list.push({ name, email, subject, message, date: new Date().toISOString() });
          localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list));
        } catch (err) {
          // ignore storage quota errors
        }

        const alertBox = form.querySelector('[data-feedback-status]');
        if (alertBox) {
          alertBox.classList.remove('d-none');
          alertBox.innerHTML = `
            <div class="alert alert-success rounded-4 border-0 shadow-sm mt-3 mb-0">
              <div class="fw-bold"><i class="bi bi-check-circle-fill me-1"></i> Terima kasih, ${name}!</div>
              <div class="small mt-1">Kritik &amp; saran dengan subjek "<strong>${subject}</strong>" telah kami catat.</div>
              <button type="button" class="btn btn-sm btn-success rounded-pill mt-2" id="sendFeedbackWaBtn">
                <i class="bi bi-whatsapp me-1"></i> Kirim Sekaligus ke WhatsApp Tinyco
              </button>
            </div>
          `;
          const waBtn = alertBox.querySelector('#sendFeedbackWaBtn');
          if (waBtn) {
            waBtn.addEventListener('click', () => {
              openWhatsApp(
                `Halo Tinyco, saya ingin mengirim Kritik & Saran:\n• Nama: ${name}\n• Email: ${email}\n• Subjek: ${subject}\n• Pesan: ${message}`
              );
            });
          }
        }
        form.reset();
      });
    });
  }

  /* ========================================================================
     Cart Page Logic
     ======================================================================== */
  function renderCartPage() {
    const cartListEl = document.getElementById('cartItemsContainer');
    const summaryEl = document.getElementById('cartSummaryContainer');
    if (!cartListEl || !summaryEl) return;

    const cart = getCart();

    if (cart.length === 0) {
      cartListEl.innerHTML = `
        <div class="tiny-form-card text-center py-5">
          <img src="${assetPath('assets/images/cat-bouquet.svg')}" alt="Keranjang Kosong" width="110" class="mb-3">
          <h4 class="fw-bold">Keranjang Belanjamu Masih Kosong</h4>
          <p class="text-muted small mb-4">Yuk pilih aksesori kawat bulu favoritmu di etalase Tinyco!</p>
          <div class="d-flex justify-content-center gap-2 flex-wrap">
            <a href="${pagePath('shop')}" class="btn btn-tiny-primary btn-pop">Belanja Sekarang</a>
            <a href="${pagePath('best-seller')}" class="btn btn-tiny-blush btn-pop">Lihat Best Seller</a>
          </div>
        </div>
      `;
      summaryEl.innerHTML = `
        <div class="tiny-form-card">
          <h5 class="fw-bold mb-2">Ringkasan Belanja</h5>
          <p class="small text-muted mb-0">Tambahkan minimal 1 produk untuk melakukan checkout via WhatsApp.</p>
        </div>
      `;
      return;
    }

    let totalOriginal = 0;
    let totalPay = 0;

    cartListEl.innerHTML = cart
      .map((item, idx) => {
        totalOriginal += item.originalPrice * item.qty;
        totalPay += item.price * item.qty;
        return `
        <div class="card-pop p-3 mb-3">
          <div class="row g-3 align-items-center">
            <div class="col-3 col-sm-2 text-center">
              <img src="${assetPath(item.image)}" alt="${item.name}" class="img-fluid rounded-3" style="max-height:74px;">
            </div>
            <div class="col-9 col-sm-5">
              <span class="small text-uppercase fw-semibold" style="color:var(--tiny-burgundy); font-size:0.72rem;">${item.categoryLabel}</span>
              <h6 class="fw-bold mb-1">${item.name}</h6>
              <div>
                <span class="price-original">${formatRupiah(item.originalPrice)}</span>
                <span class="price-discount">${formatRupiah(item.price)}</span>
              </div>
            </div>
            <div class="col-7 col-sm-3">
              <div class="input-group input-group-sm" style="max-width:120px;">
                <button class="btn btn-outline-secondary" type="button" data-cart-dec="${idx}">-</button>
                <input type="text" class="form-control text-center fw-bold" value="${item.qty}" readonly>
                <button class="btn btn-outline-secondary" type="button" data-cart-inc="${idx}">+</button>
              </div>
            </div>
            <div class="col-5 col-sm-2 text-end">
              <div class="fw-bold mb-1" style="color:var(--tiny-burgundy);">${formatRupiah(item.price * item.qty)}</div>
              <button type="button" class="btn btn-sm btn-link text-danger p-0 text-decoration-none" data-cart-del="${idx}">
                <i class="bi bi-trash3"></i> Hapus
              </button>
            </div>
          </div>
        </div>`;
      })
      .join('');

    const totalSaved = Math.max(0, totalOriginal - totalPay);

    summaryEl.innerHTML = `
      <div class="tiny-form-card">
        <h5 class="fw-bold mb-3">Ringkasan Pesanan</h5>
        <div class="d-flex justify-content-between small mb-2">
          <span class="text-muted">Harga Normal</span>
          <span>${formatRupiah(totalOriginal)}</span>
        </div>
        <div class="d-flex justify-content-between small mb-2 text-success fw-semibold">
          <span>Diskon Tinyco</span>
          <span>-${formatRupiah(totalSaved)}</span>
        </div>
        <hr>
        <div class="d-flex justify-content-between align-items-center mb-4">
          <span class="fw-bold">Total Bayar</span>
          <span class="fs-4 fw-bold" style="color:var(--tiny-burgundy);">${formatRupiah(totalPay)}</span>
        </div>

        <form id="tinyCheckoutForm" class="d-flex flex-column gap-3">
          <div>
            <label class="form-label small fw-semibold">Nama Penerima</label>
            <input type="text" class="form-control rounded-3" id="checkoutName" placeholder="Nama lengkap kamu" required>
          </div>
          <div>
            <label class="form-label small fw-semibold">Alamat / Area Pengiriman</label>
            <input type="text" class="form-control rounded-3" id="checkoutAddress" placeholder="Contoh: Solo / COD / Kirim Ekspedisi" required>
          </div>
          <div>
            <label class="form-label small fw-semibold">Catatan Tambahan (Opsional)</label>
            <textarea class="form-control rounded-3" id="checkoutNote" rows="2" placeholder="Request kartu ucapan, warna cadangan, dll."></textarea>
          </div>
          <button type="submit" class="btn btn-tiny-primary btn-pop py-2 fw-bold">
            <i class="bi bi-whatsapp me-2"></i> Checkout via WhatsApp
          </button>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill" id="clearCartBtn">
            Kosongkan Keranjang
          </button>
        </form>
      </div>
    `;

    cartListEl.querySelectorAll('[data-cart-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.cartInc, 10);
        const list = getCart();
        if (list[idx]) list[idx].qty += 1;
        saveCart(list);
        renderCartPage();
      });
    });

    cartListEl.querySelectorAll('[data-cart-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.cartDec, 10);
        const list = getCart();
        if (list[idx]) {
          if (list[idx].qty > 1) list[idx].qty -= 1;
          else list.splice(idx, 1);
        }
        saveCart(list);
        renderCartPage();
      });
    });

    cartListEl.querySelectorAll('[data-cart-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.cartDel, 10);
        const list = getCart();
        list.splice(idx, 1);
        saveCart(list);
        renderCartPage();
      });
    });

    document.getElementById('clearCartBtn').addEventListener('click', () => {
      saveCart([]);
      renderCartPage();
    });

    document.getElementById('tinyCheckoutForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const buyer = document.getElementById('checkoutName').value.trim();
      const addr = document.getElementById('checkoutAddress').value.trim();
      const note = document.getElementById('checkoutNote').value.trim();
      const currentCart = getCart();

      const itemLines = currentCart
        .map((it, i) => `${i + 1}. ${it.name} (${it.qty}x) — ${formatRupiah(it.price * it.qty)}`)
        .join('\n');

      const waMsg =
        `Halo Tinyco! Saya ingin *Checkout Pesanan*:\n\n` +
        `${itemLines}\n\n` +
        `• Hemat Diskon: ${formatRupiah(totalSaved)}\n` +
        `• *Total Bayar: ${formatRupiah(totalPay)}*\n\n` +
        `Data Penerima:\n` +
        `• Nama: ${buyer}\n` +
        `• Alamat/Metode: ${addr}\n` +
        `• Catatan: ${note || '-'}\n\n` +
        `Mohon konfirmasi stok & nomor rekening / QRIS-nya ya. Terima kasih!`;

      openWhatsApp(waMsg);
    });
  }

  /* ========================================================================
     Shop Filter Logic
     ======================================================================== */
  function initShopPage() {
    const grid = document.getElementById('shopProductsGrid');
    const filterWrap = document.getElementById('shopCategoryFilters');
    const searchInput = document.getElementById('shopSearchInput');
    const sortSelect = document.getElementById('shopSortSelect');
    if (!grid || !filterWrap) return;

    let activeCat = new URLSearchParams(window.location.search).get('cat') || 'all';

    function renderFilterPills() {
      const pills = [{ id: 'all', slug: 'all', name: 'Semua Produk' }, ...getActiveCategories()];
      filterWrap.innerHTML = pills
        .map((p) => {
          const slug = p.slug || p.id;
          return `<button type="button" class="filter-pill ${activeCat === slug ? 'active' : ''}" data-filter-cat="${slug}">${p.name}</button>`;
        })
        .join('');
    }

    function applyFilter() {
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const sort = sortSelect ? sortSelect.value : 'featured';

      let list = getActiveProducts().filter((p) => {
        const matchCat = activeCat === 'all' || p.category === activeCat;
        const catName = getCategoryLabel(p.category).toLowerCase();
        const matchQ =
          !query ||
          p.name.toLowerCase().includes(query) ||
          (p.shortDesc || '').toLowerCase().includes(query) ||
          catName.includes(query);
        return matchCat && matchQ;
      });

      if (sort === 'price-asc') {
        list = [...list].sort((a, b) => getProductPricing(a).finalPrice - getProductPricing(b).finalPrice);
      } else if (sort === 'price-desc') {
        list = [...list].sort((a, b) => getProductPricing(b).finalPrice - getProductPricing(a).finalPrice);
      } else if (sort === 'bestseller') {
        list = [...list].sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
      }

      renderProductsInto('shopProductsGrid', list);
    }

    if (!filterWrap.dataset.bound) {
      filterWrap.dataset.bound = '1';
      filterWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-filter-cat]');
        if (!btn) return;
        activeCat = btn.dataset.filterCat;
        filterWrap.querySelectorAll('.filter-pill').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        applyFilter();
      });

      if (searchInput) searchInput.addEventListener('input', applyFilter);
      if (sortSelect) sortSelect.addEventListener('change', applyFilter);
    }

    renderFilterPills();
    applyFilter();
  }

  /* ========================================================================
     PWA Service Worker & Install Prompt
     ======================================================================== */
  function triggerPwaInstall() {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.finally(() => {
      deferredInstallPrompt = null;
      document.querySelectorAll('#pwaInstallBtn, #pwaHomeInstallBanner').forEach((el) => el.classList.add('d-none'));
    });
  }

  function registerPWA() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      const footerBtn = document.getElementById('pwaInstallBtn');
      if (footerBtn) {
        footerBtn.classList.remove('d-none');
        footerBtn.addEventListener('click', triggerPwaInstall);
      }
      const homeBanner = document.getElementById('pwaHomeInstallBanner');
      if (homeBanner) homeBanner.classList.remove('d-none');
      const homeBtn = document.getElementById('pwaHomeInstallBtn');
      if (homeBtn) homeBtn.addEventListener('click', triggerPwaInstall);
    });

    if ('serviceWorker' in navigator && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
      navigator.serviceWorker.register(assetPath('sw.js')).catch(() => {
        // Silent fail if hosted in restricted scope
      });
    }
  }

  /* ========================================================================
     Global Event Delegation
     ======================================================================== */
  function bindGlobalClicks() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('#tinyLogoTrigger')) {
        e.preventDefault();
        openArticleModal();
        return;
      }

      const customTrigger = e.target.closest('[data-open-custom]');
      if (customTrigger) {
        e.preventDefault();
        openCustomModal();
        return;
      }

      const addCartBtn = e.target.closest('[data-add-cart]');
      if (addCartBtn) {
        e.preventDefault();
        addToCart(addCartBtn.dataset.addCart, 1);
        return;
      }

      const prodOpen = e.target.closest('[data-product-open]');
      if (prodOpen) {
        e.preventDefault();
        openProductModal(prodOpen.dataset.productOpen);
      }
    });
  }

  function renderChristmasSection() {
    const grid = document.getElementById('christmasGalleryGrid');
    if (!grid) return;

    const items = liveChristmas;
    if (!items.length) {
      grid.innerHTML = `<div class="col-12 text-center py-4 text-muted">Koleksi Christmas Editions akan segera hadir.</div>`;
      return;
    }

    const lgCols = items.length >= 5 ? 5 : items.length === 4 ? 4 : items.length === 2 ? 2 : 3;
    grid.className = `row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-${lgCols} g-3 justify-content-center position-relative`;

    grid.innerHTML = items
      .map((item) => {
        const name = item.name || item.title;
        const desc = item.description || item.desc || '';
        const priceHtml =
          Number(item.price) > 0
            ? `<div class="fw-bold mb-2" style="color:var(--tiny-burgundy);">${formatRupiah(item.price)}</div>`
            : '';
        return `
        <div class="col">
          <article class="christmas-card h-100 d-flex flex-column justify-content-between text-center">
            <div>
              <div class="christmas-img-wrap">
                <img src="${assetPath(item.image)}" alt="${item.imageAlt || name}">
              </div>
              <span class="christmas-coming-tag">${item.badge || 'Coming Soon'}</span>
              <h5 class="fw-bold mb-2">${name}</h5>
              ${priceHtml}
              <p class="small text-muted mb-3">${desc}</p>
            </div>
            <div>
              <button type="button" class="btn btn-sm btn-tiny-outline btn-pop w-100" data-open-custom>Pre-Request via Custom</button>
            </div>
          </article>
        </div>`;
      })
      .join('');
  }

  function applySiteMediaSlots() {
    const m = liveSiteMedia || {};
    const setImg = (id, slot) => {
      const el = document.getElementById(id);
      if (el && slot && slot.src) {
        el.src = assetPath(slot.src);
        if (slot.alt) el.alt = slot.alt;
      }
    };
    setImg('homeCustomOrderImg', m.customOrder);
    setImg('homeCustomOrderBadgeImg', m.customOrder);
    setImg('productDiyShowcaseImg', m.diyShowcase);
    setImg('productDiyBadgeImg', m.diyShowcase);
    setImg('productBouquetWarnaImg', m.bouquetWarna);
    setImg('productCharmInisialImg', m.charmInisial);
    setImg('modalCustomSampleImg1', m.customOrder);
    setImg('modalCustomSampleImg2', m.bouquetWarna);
    setImg('modalCustomSampleImg3', m.charmInisial);
  }

  async function syncAndRenderStoreSections() {
    if (window.TinycoDB) {
      liveCategories = await window.TinycoDB.getCategories();
      liveProducts = await window.TinycoDB.getProducts({ customerOnly: true });
      liveChristmas = await window.TinycoDB.getChristmasProducts({ activeOnly: true });
      liveSiteMedia = await window.TinycoDB.getSiteMedia();
    } else {
      liveCategories = window.TINYCO_CATEGORIES || [];
      liveProducts = window.TINYCO_PRODUCTS || [];
      liveChristmas = window.TINYCO_CHRISTMAS || [];
      liveSiteMedia = {};
    }

    renderHeader();
    renderFooter();
    applySiteMediaSlots();
    renderChristmasSection();

    // Home Page Sections
    if (document.getElementById('homeCategoriesGrid')) {
      renderCategoriesGrid('homeCategoriesGrid');
    }
    if (document.getElementById('homeBestSellerGrid')) {
      const best = getActiveProducts().filter((p) => p.isBestSeller).slice(0, 4);
      renderProductsInto('homeBestSellerGrid', best);
    }

    // Best Seller Page
    if (document.getElementById('bestSellerPageGrid')) {
      const bestAll = getActiveProducts().filter((p) => p.isBestSeller);
      renderProductsInto('bestSellerPageGrid', bestAll);
    }

    // Our Product Page
    if (document.getElementById('ourProductFeaturedGrid')) {
      renderProductsInto('ourProductFeaturedGrid', getActiveProducts().slice(0, 8));
    }

    // Shop Page
    initShopPage();

    // Category Pages
    const catGrid = document.getElementById('categoryProductsGrid');
    if (catGrid && document.body.dataset.category) {
      const catSlug = document.body.dataset.category;
      const items = getActiveProducts().filter((p) => p.category === catSlug);
      renderProductsInto('categoryProductsGrid', items);
    }

    updateCartBadges();
  }

  /* ========================================================================
     Boot Per Page
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', async () => {
    await syncAndRenderStoreSections();
    ensureGlobalModals();
    applySiteMediaSlots();
    bindGlobalClicks();
    bindFeedbackForms();
    registerPWA();

    if (window.TinycoDB) {
      window.TinycoDB.onSync(() => {
        syncAndRenderStoreSections();
      });
    }

    if (document.getElementById('diyInspirationGrid')) {
      const diyIcons = [ICON_SVG.brushSparkle, ICON_SVG.scissors, ICON_SVG.lightbulb];
      document.getElementById('diyInspirationGrid').innerHTML = window.TINYCO_DIY_TIPS.map(
        (tip, idx) => `
        <div class="col-md-4">
          <div class="card-pop p-4 h-100">
            <div class="tiny-icon-badge blush mb-3">
              ${diyIcons[idx % diyIcons.length]}
            </div>
            <h5 class="fw-bold mb-2">${tip.title}</h5>
            <p class="small text-muted mb-0">${tip.text}</p>
          </div>
        </div>`
      ).join('');
    }

    // Cart Page
    renderCartPage();
  });
})();
