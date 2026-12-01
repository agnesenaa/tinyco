/**
 * Tinyco Interactive Storefront & PWA Engine
 */
(function () {
  const CART_KEY = 'tinyco_cart_v1';
  const FEEDBACK_KEY = 'tinyco_feedback_v1';
  const root = document.body.dataset.root || './';
  const currentPage = document.body.dataset.page || 'home';
  const cfg = window.TINYCO_CONFIG;

  let deferredInstallPrompt = null;

  function assetPath(rel) {
    return root + rel;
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
    const product = window.TINYCO_PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    const cart = getCart();
    const existing = cart.find((item) => item.id === productId && (item.note || '') === (note || ''));
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        categoryLabel: product.categoryLabel,
        price: product.price,
        originalPrice: product.originalPrice,
        image: product.image,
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
                  window.TINYCO_CATEGORIES.some((c) => c.slug === currentPage) ? 'active' : ''
                }" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                  Kategori
                </a>
                <ul class="dropdown-menu border-0 shadow-lg rounded-4 p-2">
                  ${window.TINYCO_CATEGORIES.map(
                    (cat) => `
                    <li>
                      <a class="dropdown-item rounded-3 py-2 d-flex justify-content-between align-items-center ${
                        currentPage === cat.slug ? 'active bg-danger-subtle text-dark fw-semibold' : ''
                      }" href="${pagePath(cat.slug)}">
                        <span>${cat.name}</span>
                        <small class="text-muted ms-3">${cat.subtitle}</small>
                      </a>
                    </li>`
                  ).join('')}
                </ul>
              </li>
            </ul>

            <div class="d-flex align-items-center gap-2 mt-2 mt-lg-0">
              <button type="button" class="btn btn-sm btn-tiny-outline btn-pop" data-open-custom>
                <i class="bi bi-palette2 me-1"></i> Custom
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
                  <i class="bi bi-journal-richtext me-1"></i> Baca Artikel Tinyco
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
              </ul>
            </div>

            <div class="col-lg-3 col-md-6 col-6">
              <h6 class="fw-bold mb-3">Kategori</h6>
              <ul class="list-unstyled small d-flex flex-column gap-2">
                ${window.TINYCO_CATEGORIES.map(
                  (c) => `<li><a href="${pagePath(c.slug)}">${c.name} <span class="opacity-50">(${c.subtitle})</span></a></li>`
                ).join('')}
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
                <span class="tiny-pill-tag mb-2">Brand Story</span>
                <h3 class="modal-title fw-bold mb-0" id="tinyArticleModalLabel">Tentang Tinyco: Hangatnya Karya Kawat Bulu dari Solo</h3>
              </div>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
              <div class="row g-4 align-items-center mb-3">
                <div class="col-md-5 text-center">
                  <img src="${assetPath('assets/images/hero-craft.svg')}" alt="Tinyco Craft Story" class="img-fluid rounded-4 shadow-sm">
                </div>
                <div class="col-md-7">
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
                <h6 class="fw-bold mb-2"><i class="bi bi-heart-pulse me-1"></i> Kenapa Memilih Karya Tinyco?</h6>
                <div class="row g-2 small">
                  <div class="col-sm-4"><i class="bi bi-check2-circle text-success me-1"></i> 100% Handmade &amp; Rapi</div>
                  <div class="col-sm-4"><i class="bi bi-check2-circle text-success me-1"></i> Bebas Request Warna</div>
                  <div class="col-sm-4"><i class="bi bi-check2-circle text-success me-1"></i> Harga Ramah Pelajar</div>
                </div>
              </div>
            </div>
            <div class="modal-footer border-0 px-4 pb-4 pt-0 justify-content-between">
              <a href="${pagePath('product')}" class="btn btn-tiny-outline btn-pop">Eksplor Our Product</a>
              <a href="${pagePath('shop')}" class="btn btn-tiny-primary btn-pop">Belanja di Shop</a>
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
                <div class="col-md-5 d-flex align-items-center justify-content-center p-4" style="background: linear-gradient(150deg, #F2D7DB, #FFFFFF);">
                  <img id="modalProdImg" src="" alt="" class="img-fluid" style="max-height: 260px;">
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
                <span class="tiny-pill-tag mb-1">Custom Studio</span>
                <h4 class="modal-title fw-bold mb-0">Pesan Custom Aksesoris Kawat Bulu</h4>
              </div>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
              <div class="alert border-0 rounded-4 mb-4" style="background:#FDF7F8; border-left:4px solid #5A0F1A !important;">
                <h6 class="fw-bold mb-1"><i class="bi bi-sticky me-1"></i> Note &amp; Panduan Custom:</h6>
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
                    <img src="${assetPath('assets/images/custom-sample.svg')}" alt="Contoh Gift Box Custom" class="img-fluid rounded-2 mb-1" style="height:82px;object-fit:contain;">
                    <div class="small fw-semibold">Custom Gift Set</div>
                  </div>
                </div>
                <div class="col-4">
                  <div class="p-2 rounded-3 text-center bg-light border">
                    <img src="${assetPath('assets/images/cat-bouquet.svg')}" alt="Contoh Buket Custom" class="img-fluid rounded-2 mb-1" style="height:82px;object-fit:contain;">
                    <div class="small fw-semibold">Bouquet Warna Pilihan</div>
                  </div>
                </div>
                <div class="col-4">
                  <div class="p-2 rounded-3 text-center bg-light border">
                    <img src="${assetPath('assets/images/cat-keychain.svg')}" alt="Contoh Keychain Custom" class="img-fluid rounded-2 mb-1" style="height:82px;object-fit:contain;">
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
    const product = window.TINYCO_PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    ensureGlobalModals();

    document.getElementById('modalProdImg').src = assetPath(product.image);
    document.getElementById('modalProdImg').alt = product.name;
    document.getElementById('modalProdCat').textContent = product.categoryLabel;
    document.getElementById('modalProdName').textContent = product.name;
    document.getElementById('modalProdOrig').textContent = formatRupiah(product.originalPrice);
    document.getElementById('modalProdPrice').textContent = formatRupiah(product.price);
    const pct = discountPercent(product.originalPrice, product.price);
    document.getElementById('modalProdDisc').textContent = pct > 0 ? `Hemat ${pct}%` : '';
    document.getElementById('modalProdDesc').textContent = product.shortDesc;
    document.getElementById('modalProdDetails').textContent = product.details;
    document.getElementById('modalProdBadge').classList.toggle('d-none', !product.isBestSeller);

    const qtyInput = document.getElementById('modalQtyInput');
    qtyInput.value = 1;

    document.getElementById('modalQtyMinus').onclick = () => {
      const val = parseInt(qtyInput.value, 10) || 1;
      if (val > 1) qtyInput.value = val - 1;
    };
    document.getElementById('modalQtyPlus').onclick = () => {
      const val = parseInt(qtyInput.value, 10) || 1;
      qtyInput.value = val + 1;
    };

    const modalEl = document.getElementById('tinyProductModal');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

    document.getElementById('modalAddToCartBtn').onclick = () => {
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
    const pct = discountPercent(product.originalPrice, product.price);
    return `
      <div class="col-6 col-sm-4 col-md-3 col-xl-3">
        <div class="card-pop product-card-compact h-100 d-flex flex-column">
          <div class="product-thumb-wrap" data-product-open="${product.id}">
            ${pct > 0 ? `<span class="badge-discount">-${pct}%</span>` : ''}
            ${product.isBestSeller ? `<span class="badge-bestseller"><i class="bi bi-star-fill me-1"></i>Best</span>` : ''}
            <img src="${assetPath(product.image)}" alt="${product.name}" loading="lazy">
            <span class="quick-pop-pill"><i class="bi bi-eye me-1"></i>Detail</span>
          </div>
          <div class="card-body-compact d-flex flex-column flex-grow-1 justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-center mb-1">
                <a href="${pagePath(product.category)}" class="prod-cat-label fw-semibold text-uppercase" style="color:var(--tiny-burgundy);">
                  ${product.categoryLabel}
                </a>
              </div>
              <h6 class="prod-title fw-bold" style="cursor:pointer;" data-product-open="${product.id}">${product.name}</h6>
              <p class="prod-desc text-muted">
                ${product.shortDesc}
              </p>
            </div>
            <div>
              <div class="mb-2">
                <span class="price-original">${formatRupiah(product.originalPrice)}</span>
                <span class="price-discount d-inline-block">${formatRupiah(product.price)}</span>
              </div>
              <div class="d-grid">
                <button type="button" class="btn btn-tiny-primary btn-pop btn-add-compact" data-add-cart="${product.id}">
                  <i class="bi bi-bag-plus me-1"></i> Keranjang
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
    el.innerHTML = window.TINYCO_CATEGORIES.map(
      (cat) => `
      <div class="col-6 col-sm-4 col-md-3 col-lg">
        <a href="${pagePath(cat.slug)}" class="category-card text-decoration-none">
          <img src="${assetPath(cat.image)}" alt="${cat.name}">
          <h6 class="mb-0">${cat.name}</h6>
          <small class="text-muted" style="font-size:0.76rem;">${cat.subtitle}</small>
        </a>
      </div>`
    ).join('');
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

    const pills = [{ id: 'all', name: 'Semua Produk' }, ...window.TINYCO_CATEGORIES];
    filterWrap.innerHTML = pills
      .map(
        (p) =>
          `<button type="button" class="filter-pill ${activeCat === p.id ? 'active' : ''}" data-filter-cat="${p.id}">${p.name}</button>`
      )
      .join('');

    function applyFilter() {
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const sort = sortSelect ? sortSelect.value : 'featured';

      let list = window.TINYCO_PRODUCTS.filter((p) => {
        const matchCat = activeCat === 'all' || p.category === activeCat;
        const matchQ =
          !query ||
          p.name.toLowerCase().includes(query) ||
          p.shortDesc.toLowerCase().includes(query) ||
          p.categoryLabel.toLowerCase().includes(query);
        return matchCat && matchQ;
      });

      if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
      else if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
      else if (sort === 'bestseller') list = [...list].sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));

      renderProductsInto('shopProductsGrid', list);
    }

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

  /* ========================================================================
     Boot Per Page
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    renderFooter();
    ensureGlobalModals();
    updateCartBadges();
    bindGlobalClicks();
    bindFeedbackForms();
    registerPWA();

    // Home Page Sections
    if (document.getElementById('homeCategoriesGrid')) {
      renderCategoriesGrid('homeCategoriesGrid');
    }
    if (document.getElementById('homeBestSellerGrid')) {
      const best = window.TINYCO_PRODUCTS.filter((p) => p.isBestSeller).slice(0, 4);
      renderProductsInto('homeBestSellerGrid', best);
    }
    if (document.getElementById('christmasGalleryGrid')) {
      document.getElementById('christmasGalleryGrid').innerHTML = window.TINYCO_CHRISTMAS.map(
        (item) => `
        <div class="col-md-4">
          <div class="christmas-card h-100 text-center">
            <span class="badge rounded-pill mb-2" style="background:#5A0F1A;color:#F2D7DB;">${item.badge}</span>
            <img src="${assetPath(item.image)}" alt="${item.title}" class="img-fluid rounded-4 mb-3" style="max-height:170px;">
            <h5 class="fw-bold mb-2">${item.title}</h5>
            <p class="small text-muted mb-3">${item.desc}</p>
            <button type="button" class="btn btn-sm btn-tiny-outline btn-pop" data-open-custom>Pre-Request via Custom</button>
          </div>
        </div>`
      ).join('');
    }

    // Best Seller Page
    if (document.getElementById('bestSellerPageGrid')) {
      const bestAll = window.TINYCO_PRODUCTS.filter((p) => p.isBestSeller);
      renderProductsInto('bestSellerPageGrid', bestAll);
    }

    // Our Product Page
    if (document.getElementById('ourProductFeaturedGrid')) {
      renderProductsInto('ourProductFeaturedGrid', window.TINYCO_PRODUCTS.slice(0, 8));
    }
    if (document.getElementById('diyInspirationGrid')) {
      document.getElementById('diyInspirationGrid').innerHTML = window.TINYCO_DIY_TIPS.map(
        (tip) => `
        <div class="col-md-4">
          <div class="card-pop p-4 h-100">
            <div class="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style="width:52px;height:52px;background:var(--tiny-peach);color:var(--tiny-burgundy);">
              <i class="bi ${tip.icon} fs-4"></i>
            </div>
            <h5 class="fw-bold mb-2">${tip.title}</h5>
            <p class="small text-muted mb-0">${tip.text}</p>
          </div>
        </div>`
      ).join('');
    }

    // Shop Page
    initShopPage();

    // Category Pages
    const catGrid = document.getElementById('categoryProductsGrid');
    if (catGrid && document.body.dataset.category) {
      const catSlug = document.body.dataset.category;
      const items = window.TINYCO_PRODUCTS.filter((p) => p.category === catSlug);
      renderProductsInto('categoryProductsGrid', items);
    }

    // Cart Page
    renderCartPage();
  });
})();
