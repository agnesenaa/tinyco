/**
 * Tinyco / LITTLE THINGS — Admin Dashboard Logic
 * Full CRUD, Price/Discount Calculator, Multi-Image Upload/Reorder/Alt, Category CRUD, Inventory & Auth
 */
(function () {
  const DB = window.TinycoDB;

  let currentSession = null;
  let allProducts = [];
  let allCategories = [];
  let allChristmas = [];
  let allArticles = [];
  let allSiteMedia = {};
  let editingImages = [];
  let editingCatThumb = '';
  let editingXmasImg = '';
  let editingArtImg = '';
  let pendingConfirmFn = null;

  function formatIDR(n) {
    return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  }

  function resolveImageSrc(src) {
    if (!src) return '../assets/images/cat-keychain.svg';
    if (src.startsWith('data:') || src.startsWith('http') || src.startsWith('../')) return src;
    return '../' + src;
  }

  function isAdmin() {
    return currentSession && currentSession.role === 'admin';
  }

  function showAdminToast(msg, isError = false) {
    const wrap = document.getElementById('adminToastContainer');
    const el = document.createElement('div');
    el.className = `toast border-0 rounded-4 show text-white ${isError ? 'bg-danger' : ''}`;
    if (!isError) el.style.backgroundColor = '#3B2B23';
    el.innerHTML = `
      <div class="d-flex align-items-center p-2">
        <div class="toast-body small fw-semibold">${msg}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close"></button>
      </div>`;
    el.querySelector('.btn-close').onclick = () => el.remove();
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function openConfirm(title, message, proceedLabel, onProceed) {
    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalMessage').textContent = message;
    const btn = document.getElementById('confirmModalProceedBtn');
    btn.textContent = proceedLabel || 'Confirm';
    pendingConfirmFn = onProceed;
    bootstrap.Modal.getOrCreateInstance(document.getElementById('confirmActionModal')).show();
  }

  function readFileAsOptimizedDataURL(file, maxDim = 1200) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          if (scale >= 1 && file.size < 450000) {
            resolve(reader.result);
            return;
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/webp', 0.88));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ========================================================================
     Data Refresh & Render All Views
     ======================================================================== */
  async function loadAllData() {
    allCategories = await DB.getCategories();
    allProducts = await DB.getProducts();
    allChristmas = await DB.getChristmasProducts();
    allArticles = await DB.getArticles();
    allSiteMedia = await DB.getSiteMedia();
    renderAllViews();
  }

  function getCategoryName(slug) {
    const found = allCategories.find((c) => c.slug === slug || c.id === slug);
    return found ? found.name : slug;
  }

  function renderAllViews() {
    renderOverview();
    renderCategoryDropdowns();
    renderProductsTable();
    renderCategoriesGrid();
    renderInventoryTable();
    renderDiscountsTable();
    renderChristmasTable();
    renderArticlesTable();
    renderSiteMediaGrid();
    enforceRolePermissions();
  }

  function enforceRolePermissions() {
    const admin = isAdmin();
    document.getElementById('readOnlyBanner').classList.toggle('d-none', admin);
    document.getElementById('globalAddProductBtn').disabled = !admin;
    document.getElementById('tableAddProductBtn').disabled = !admin;
    document.getElementById('addCategoryBtn').disabled = !admin;
    const xmasBtn = document.getElementById('addChristmasBtn');
    if (xmasBtn) xmasBtn.disabled = !admin;
    const artBtn = document.getElementById('addArticleBtn');
    if (artBtn) artBtn.disabled = !admin;
    document.querySelectorAll('[data-admin-only]').forEach((el) => {
      if (el.tagName === 'LABEL') {
        el.classList.toggle('disabled', !admin);
        const inp = el.querySelector('input');
        if (inp) inp.disabled = !admin;
      } else {
        el.disabled = !admin;
      }
    });
  }

  function renderOverview() {
    const total = allProducts.length;
    const active = allProducts.filter((p) => p.status === 'Active' && p.published).length;
    const out = allProducts.filter((p) => p.stock === 0 || p.status === 'Out of Stock').length;
    const discounted = allProducts.filter((p) => DB.computePricing(p).hasDiscount).length;

    document.getElementById('kpiTotalProducts').textContent = total;
    document.getElementById('kpiActiveProducts').textContent = active;
    document.getElementById('kpiOutProducts').textContent = out;
    document.getElementById('kpiDiscountProducts').textContent = discounted;

    const kc = allProducts.filter((p) => p.category === 'keychains').slice(0, 10);
    document.getElementById('overviewKeychainBody').innerHTML = kc.length
      ? kc
          .map((p) => {
            const pr = DB.computePricing(p);
            const mainImg = DB.getMainImage(p);
            const pillClass =
              p.status === 'Active' ? 'status-active' : p.status === 'Draft' ? 'status-draft' : 'status-out';
            return `
            <tr>
              <td>
                <div class="d-flex align-items-center gap-2">
                  <img src="${resolveImageSrc(mainImg.src)}" alt="${mainImg.alt || p.name}" style="width:34px;height:34px;border-radius:8px;object-fit:cover;">
                  <span class="fw-semibold">${p.name}</span>
                </div>
              </td>
              <td>${formatIDR(pr.finalPrice)}</td>
              <td>${p.stock}</td>
              <td><span class="adm-status-pill ${pillClass}">${p.status}</span></td>
            </tr>`;
          })
          .join('')
      : `<tr><td colspan="4" class="text-muted text-center py-3">No keychain products yet.</td></tr>`;

    document.getElementById('overviewCategoriesList').innerHTML = allCategories
      .map((c) => {
        const count = allProducts.filter((p) => p.category === c.slug).length;
        return `
        <div class="d-flex align-items-center justify-content-between p-2 rounded-3" style="background:var(--adm-ivory);">
          <div class="d-flex align-items-center gap-2">
            <img src="${resolveImageSrc(c.image)}" alt="${c.name}" style="width:36px;height:36px;border-radius:8px;object-fit:cover;">
            <div>
              <div class="fw-semibold small">${c.name}</div>
              <div class="text-muted" style="font-size:0.72rem;">${c.subtitle || c.slug}</div>
            </div>
          </div>
          <span class="badge rounded-pill text-bg-light border">${count} items</span>
        </div>`;
      })
      .join('');
  }

  function renderCategoryDropdowns() {
    const filterSel = document.getElementById('prodCategoryFilter');
    const prevFilter = filterSel.value || 'all';
    filterSel.innerHTML =
      `<option value="all">All Categories</option>` +
      allCategories.map((c) => `<option value="${c.slug}">${c.name}</option>`).join('');
    filterSel.value = allCategories.some((c) => c.slug === prevFilter) || prevFilter === 'all' ? prevFilter : 'all';

    const editSel = document.getElementById('editProdCategory');
    const prevEdit = editSel.value;
    editSel.innerHTML = allCategories.map((c) => `<option value="${c.slug}">${c.name}</option>`).join('');
    if (prevEdit && allCategories.some((c) => c.slug === prevEdit)) editSel.value = prevEdit;
  }

  function renderProductsTable() {
    const q = document.getElementById('prodSearchInput').value.trim().toLowerCase();
    const cat = document.getElementById('prodCategoryFilter').value;
    const st = document.getElementById('prodStatusFilter').value;

    const list = allProducts.filter((p) => {
      const matchQ = !q || p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q);
      const matchCat = cat === 'all' || p.category === cat;
      let matchSt = true;
      if (st === 'discount') matchSt = DB.computePricing(p).hasDiscount;
      else if (st !== 'all') matchSt = p.status === st;
      return matchQ && matchCat && matchSt;
    });

    const tbody = document.getElementById('productsTableBody');
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">No matching products found.</td></tr>`;
      return;
    }

    const admin = isAdmin();
    tbody.innerHTML = list
      .map((p) => {
        const pr = DB.computePricing(p);
        const mainImg = DB.getMainImage(p);
        const pillClass =
          p.status === 'Active' ? 'status-active' : p.status === 'Draft' ? 'status-draft' : 'status-out';

        return `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${resolveImageSrc(mainImg.src)}" alt="${mainImg.alt || p.name}" class="adm-thumb">
              <div>
                <div class="fw-bold">${p.name}</div>
                <small class="text-muted">${p.sku} · ${(p.images || []).length} img</small>
              </div>
            </div>
          </td>
          <td><span class="badge rounded-pill text-bg-light border">${getCategoryName(p.category)}</span></td>
          <td>
            ${
              pr.hasDiscount
                ? `<div class="small text-muted text-decoration-line-through">${formatIDR(pr.originalPrice)}</div>
                   <div class="fw-bold" style="color:var(--adm-brown);">${formatIDR(pr.finalPrice)} <span class="badge rounded-pill ms-1" style="background:var(--adm-cream);color:var(--adm-brown);">-${pr.discountPercent}%</span></div>`
                : `<div class="fw-bold">${formatIDR(pr.finalPrice)}</div>`
            }
          </td>
          <td>
            <span class="fw-bold ${p.stock === 0 ? 'text-danger' : p.stock <= 3 ? 'text-warning' : ''}">${p.stock}</span>
          </td>
          <td><span class="adm-status-pill ${pillClass}">${p.status}</span></td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <div class="form-check form-switch mb-0" title="Publish / Unpublish">
                <input class="form-check-input" type="checkbox" ${p.published ? 'checked' : ''} ${admin ? '' : 'disabled'} data-toggle-publish="${p.id}">
              </div>
              <button type="button" class="btn btn-sm p-0 border-0 bg-transparent" title="Toggle Featured" ${admin ? '' : 'disabled'} data-toggle-featured="${p.id}">
                <i class="bi ${p.isFeatured ? 'bi-bookmark-star-fill text-warning' : 'bi-bookmark text-muted'}"></i>
              </button>
              <button type="button" class="btn btn-sm p-0 border-0 bg-transparent" title="Toggle Best Seller" ${admin ? '' : 'disabled'} data-toggle-bestseller="${p.id}">
                <i class="bi ${p.isBestSeller ? 'bi-star-fill text-warning' : 'bi-star text-muted'}"></i>
              </button>
            </div>
          </td>
          <td class="text-end text-nowrap">
            <button type="button" class="btn btn-sm adm-btn-outline px-2 me-1" ${admin ? '' : 'disabled'} data-edit-prod="${p.id}" title="Edit"><i class="bi bi-pencil"></i></button>
            <button type="button" class="btn btn-sm adm-btn-outline px-2 me-1" ${admin ? '' : 'disabled'} data-dup-prod="${p.id}" title="Duplicate"><i class="bi bi-copy"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-2" ${admin ? '' : 'disabled'} data-del-prod="${p.id}" title="Delete"><i class="bi bi-trash3"></i></button>
          </td>
        </tr>`;
      })
      .join('');
  }

  function renderCategoriesGrid() {
    const admin = isAdmin();
    document.getElementById('categoriesGrid').innerHTML = allCategories
      .map((c) => {
        const count = allProducts.filter((p) => p.category === c.slug).length;
        return `
        <div class="col-sm-6 col-lg-4">
          <div class="adm-card p-3 h-100 d-flex flex-column justify-content-between">
            <div class="d-flex gap-3 align-items-start mb-3">
              <img src="${resolveImageSrc(c.image)}" alt="${c.name}" class="adm-img-preview flex-shrink-0">
              <div class="min-w-0">
                <h5 class="fw-bold mb-0">${c.name}</h5>
                <div class="small text-muted mb-1">${c.subtitle || c.slug} · <strong>${count} products</strong></div>
                <p class="small text-muted mb-0">${c.description || '-'}</p>
              </div>
            </div>
            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-sm adm-btn-outline px-3" ${admin ? '' : 'disabled'} data-edit-cat="${c.id}">
                <i class="bi bi-pencil me-1"></i> Edit
              </button>
              <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3" ${admin ? '' : 'disabled'} data-del-cat="${c.id}">
                <i class="bi bi-trash3"></i>
              </button>
            </div>
          </div>
        </div>`;
      })
      .join('');
  }

  function renderInventoryTable() {
    const admin = isAdmin();
    document.getElementById('inventoryTableBody').innerHTML = allProducts
      .map((p) => {
        const pillClass =
          p.status === 'Active' ? 'status-active' : p.status === 'Draft' ? 'status-draft' : 'status-out';
        return `
        <tr>
          <td><code>${p.sku}</code></td>
          <td class="fw-semibold">${p.name}</td>
          <td>${getCategoryName(p.category)}</td>
          <td class="fw-bold ${p.stock === 0 ? 'text-danger' : ''}">${p.stock}</td>
          <td><span class="adm-status-pill ${pillClass}">${p.status}</span></td>
          <td>
            <div class="d-flex align-items-center gap-1">
              <button type="button" class="btn btn-sm adm-btn-outline px-2" ${admin ? '' : 'disabled'} data-stock-delta="-1" data-prod-id="${p.id}">-</button>
              <button type="button" class="btn btn-sm adm-btn-outline px-2" ${admin ? '' : 'disabled'} data-stock-delta="1" data-prod-id="${p.id}">+</button>
              <button type="button" class="btn btn-sm adm-btn-outline px-2 ms-1" ${admin ? '' : 'disabled'} data-stock-delta="5" data-prod-id="${p.id}">+5</button>
            </div>
          </td>
        </tr>`;
      })
      .join('');
  }

  function renderDiscountsTable() {
    const admin = isAdmin();
    document.getElementById('discountsTableBody').innerHTML = allProducts
      .map((p) => {
        const pr = DB.computePricing(p);
        const schedule =
          p.discountStart || p.discountEnd
            ? `${p.discountStart || 'Any'} → ${p.discountEnd || 'Any'}`
            : 'Always when active';
        return `
        <tr>
          <td class="fw-semibold">${p.name}</td>
          <td>${formatIDR(p.originalPrice)}</td>
          <td>${p.discountPercent || 0}%</td>
          <td class="fw-bold" style="color:var(--adm-brown);">${formatIDR(pr.finalPrice)}</td>
          <td class="small text-muted">${schedule}</td>
          <td>
            <div class="form-check form-switch mb-0">
              <input class="form-check-input" type="checkbox" ${p.discountActive ? 'checked' : ''} ${admin ? '' : 'disabled'} data-toggle-discount="${p.id}">
            </div>
          </td>
          <td class="text-end">
            <button type="button" class="btn btn-sm adm-btn-outline px-3" ${admin ? '' : 'disabled'} data-edit-prod="${p.id}">Configure</button>
          </td>
        </tr>`;
      })
      .join('');
  }

  /* ========================================================================
     Product Modal & Multi-Image Manager
     ======================================================================== */
  function updateLivePricePreview() {
    const orig = Number(document.getElementById('editProdOrigPrice').value) || 0;
    const pct = Number(document.getElementById('editProdDiscPct').value) || 0;
    const active = document.getElementById('editProdDiscActive').checked;
    const finalPrice = active && pct > 0 ? Math.round(orig * (1 - Math.min(95, pct) / 100)) : orig;
    document.getElementById('editProdFinalPriceDisplay').textContent = formatIDR(finalPrice);
  }

  function renderModalImagesList() {
    const container = document.getElementById('modalImagesList');
    if (!editingImages.length) {
      container.innerHTML = `<div class="p-3 text-center small text-muted border rounded-3">No images uploaded yet. Click Upload above to add product photos.</div>`;
      return;
    }

    container.innerHTML = editingImages
      .map(
        (img, idx) => `
      <div class="adm-img-item ${img.isMain ? 'is-main' : ''}">
        <div class="d-flex gap-2 align-items-start">
          <img src="${resolveImageSrc(img.src)}" alt="${img.alt || ''}" class="adm-img-preview flex-shrink-0">
          <div class="flex-grow-1 min-w-0">
            <div class="d-flex justify-content-between align-items-center mb-1 gap-1 flex-wrap">
              <button type="button" class="btn btn-xs btn-sm py-0 px-2 rounded-pill ${
                img.isMain ? 'adm-btn-primary' : 'adm-btn-outline'
              }" data-img-main="${idx}">
                ${img.isMain ? '<i class="bi bi-star-fill me-1"></i>Main' : 'Set Main'}
              </button>
              <div class="d-flex gap-1">
                <button type="button" class="btn btn-sm adm-btn-outline py-0 px-2" ${idx === 0 ? 'disabled' : ''} data-img-up="${idx}" title="Move Up"><i class="bi bi-arrow-up"></i></button>
                <button type="button" class="btn btn-sm adm-btn-outline py-0 px-2" ${idx === editingImages.length - 1 ? 'disabled' : ''} data-img-down="${idx}" title="Move Down"><i class="bi bi-arrow-down"></i></button>
                <label class="btn btn-sm adm-btn-outline py-0 px-2 mb-0" title="Replace Image" style="cursor:pointer;">
                  <i class="bi bi-arrow-repeat"></i>
                  <input type="file" accept="image/*" class="d-none" data-img-replace="${idx}">
                </label>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill py-0 px-2" data-img-del="${idx}" title="Delete Image"><i class="bi bi-x-lg"></i></button>
              </div>
            </div>
            <input type="text" class="form-control form-control-sm" placeholder="Image alt description..." value="${(img.alt || '').replace(/"/g, '&quot;')}" data-img-alt="${idx}">
          </div>
        </div>
      </div>`
      )
      .join('');
  }

  function openProductEditor(productId = null) {
    if (!isAdmin()) {
      showAdminToast('Read-only role cannot edit products.', true);
      return;
    }
    const prod = productId ? allProducts.find((p) => p.id === productId) : null;
    document.getElementById('productModalTitle').textContent = prod ? `Edit: ${prod.name}` : 'Add New Product';
    document.getElementById('editProdId').value = prod ? prod.id : '';
    document.getElementById('editProdName').value = prod ? prod.name : '';
    document.getElementById('editProdSku').value = prod ? prod.sku : 'KC-' + String(allProducts.length + 1).padStart(3, '0');
    document.getElementById('editProdCategory').value = prod
      ? prod.category
      : allCategories[0]?.slug || 'keychains';
    document.getElementById('editProdStock').value = prod ? prod.stock : 10;
    document.getElementById('editProdStatus').value = prod ? prod.status : 'Active';
    document.getElementById('editProdShortDesc').value = prod ? prod.shortDesc || '' : '';
    document.getElementById('editProdOrigPrice').value = prod ? prod.originalPrice : 25000;
    document.getElementById('editProdDiscPct').value = prod ? prod.discountPercent || 0 : 0;
    document.getElementById('editProdDiscActive').checked = prod ? Boolean(prod.discountActive) : false;
    document.getElementById('editProdDiscStart').value = prod ? prod.discountStart || '' : '';
    document.getElementById('editProdDiscEnd').value = prod ? prod.discountEnd || '' : '';
    document.getElementById('editProdPublished').checked = prod ? prod.published !== false : true;
    document.getElementById('editProdFeatured').checked = prod ? Boolean(prod.isFeatured) : false;
    document.getElementById('editProdBestSeller').checked = prod ? Boolean(prod.isBestSeller) : false;

    editingImages = prod && Array.isArray(prod.images) ? prod.images.map((i) => ({ ...i })) : [];
    renderModalImagesList();
    updateLivePricePreview();

    bootstrap.Modal.getOrCreateInstance(document.getElementById('productEditorModal')).show();
  }

  function openCategoryEditor(catId = null) {
    if (!isAdmin()) return;
    const cat = catId ? allCategories.find((c) => c.id === catId) : null;
    document.getElementById('categoryModalTitle').textContent = cat ? `Edit Category: ${cat.name}` : 'Add Category';
    document.getElementById('editCatId').value = cat ? cat.id : '';
    document.getElementById('editCatSlug').value = cat ? cat.slug : '';
    document.getElementById('editCatName').value = cat ? cat.name : '';
    document.getElementById('editCatSubtitle').value = cat ? cat.subtitle || '' : '';
    document.getElementById('editCatDesc').value = cat ? cat.description || '' : '';
    editingCatThumb = cat ? cat.image : 'assets/images/cat-keychain.svg';
    document.getElementById('editCatThumbPreview').src = resolveImageSrc(editingCatThumb);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('categoryEditorModal')).show();
  }

  /* ========================================================================
     Auth & Initialization
     ======================================================================== */
  async function enterDashboard(session) {
    currentSession = session;
    document.getElementById('adminLoginView').classList.add('d-none');
    document.getElementById('adminDashboardView').classList.remove('d-none');
    document.getElementById('sessionUserLabel').textContent = session.displayName || session.username;
    document.getElementById('sessionRoleBadge').textContent = session.role;
    await loadAllData();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await DB.init();

    const existingSession = DB.getSession();
    if (existingSession) {
      await enterDashboard(existingSession);
    }

    // Login submit
    document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = document.getElementById('loginUsername').value;
      const pass = document.getElementById('loginPassword').value;
      const errBox = document.getElementById('loginErrorBox');
      errBox.classList.add('d-none');

      const session = await DB.login(user, pass);
      if (!session) {
        errBox.textContent = 'Invalid username or password.';
        errBox.classList.remove('d-none');
        return;
      }
      await enterDashboard(session);
    });

    // Logout
    document.getElementById('adminLogoutBtn').addEventListener('click', () => {
      DB.logout();
      currentSession = null;
      document.getElementById('adminDashboardView').classList.add('d-none');
      document.getElementById('adminLoginView').classList.remove('d-none');
      document.getElementById('loginPassword').value = '';
    });

    // Sidebar Tabs
    const tabTitles = {
      overview: 'Dashboard Overview',
      products: 'Product Management',
      categories: 'Category Management',
      inventory: 'Inventory Management',
      discounts: 'Discount & Price Manager',
      christmas: 'Christmas Edition Management',
      articles: 'Article Management',
      media: 'Website Media Management',
      settings: 'Security & Backup'
    };

    function switchTab(tabId) {
      document.querySelectorAll('.adm-nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
      document.querySelectorAll('.adm-tab-pane').forEach((p) => p.classList.toggle('d-none', p.id !== 'tab-' + tabId));
      document.getElementById('adminPageHeading').textContent = tabTitles[tabId] || 'Dashboard';
    }

    document.querySelectorAll('.adm-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
    });

    // Filters
    document.getElementById('prodSearchInput').addEventListener('input', renderProductsTable);
    document.getElementById('prodCategoryFilter').addEventListener('change', renderProductsTable);
    document.getElementById('prodStatusFilter').addEventListener('change', renderProductsTable);

    // Add buttons
    document.getElementById('globalAddProductBtn').addEventListener('click', () => openProductEditor(null));
    document.getElementById('tableAddProductBtn').addEventListener('click', () => openProductEditor(null));
    document.getElementById('addCategoryBtn').addEventListener('click', () => openCategoryEditor(null));

    // Live Price Preview & Stock -> Auto Status
    ['editProdOrigPrice', 'editProdDiscPct', 'editProdDiscActive'].forEach((id) => {
      document.getElementById(id).addEventListener('input', updateLivePricePreview);
      document.getElementById(id).addEventListener('change', updateLivePricePreview);
    });
    document.getElementById('editProdStock').addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10) || 0;
      const st = document.getElementById('editProdStatus');
      if (val === 0 && st.value !== 'Draft') st.value = 'Out of Stock';
      else if (val > 0 && st.value === 'Out of Stock') st.value = 'Active';
    });

    // Multi-Image Upload inside Product Modal
    document.getElementById('productImageUploadInput').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      for (const file of files) {
        const dataUrl = await readFileAsOptimizedDataURL(file);
        editingImages.push({
          id: 'img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          src: dataUrl,
          alt: document.getElementById('editProdName').value.trim() || file.name.replace(/\.[^.]+$/, ''),
          isMain: editingImages.length === 0
        });
      }
      e.target.value = '';
      renderModalImagesList();
    });

    // Image List Actions (Main, Up, Down, Replace, Delete, Alt)
    document.getElementById('modalImagesList').addEventListener('click', (e) => {
      const mainBtn = e.target.closest('[data-img-main]');
      if (mainBtn) {
        const idx = Number(mainBtn.dataset.imgMain);
        editingImages.forEach((im, i) => (im.isMain = i === idx));
        renderModalImagesList();
        return;
      }
      const upBtn = e.target.closest('[data-img-up]');
      if (upBtn) {
        const idx = Number(upBtn.dataset.imgUp);
        if (idx > 0) {
          [editingImages[idx - 1], editingImages[idx]] = [editingImages[idx], editingImages[idx - 1]];
          renderModalImagesList();
        }
        return;
      }
      const downBtn = e.target.closest('[data-img-down]');
      if (downBtn) {
        const idx = Number(downBtn.dataset.imgDown);
        if (idx < editingImages.length - 1) {
          [editingImages[idx + 1], editingImages[idx]] = [editingImages[idx], editingImages[idx + 1]];
          renderModalImagesList();
        }
        return;
      }
      const delBtn = e.target.closest('[data-img-del]');
      if (delBtn) {
        const idx = Number(delBtn.dataset.imgDel);
        editingImages.splice(idx, 1);
        if (editingImages.length && !editingImages.some((i) => i.isMain)) editingImages[0].isMain = true;
        renderModalImagesList();
      }
    });

    document.getElementById('modalImagesList').addEventListener('change', async (e) => {
      const repInput = e.target.closest('[data-img-replace]');
      if (repInput && repInput.files && repInput.files[0]) {
        const idx = Number(repInput.dataset.imgReplace);
        const dataUrl = await readFileAsOptimizedDataURL(repInput.files[0]);
        editingImages[idx].src = dataUrl;
        renderModalImagesList();
      }
    });

    document.getElementById('modalImagesList').addEventListener('input', (e) => {
      const altInp = e.target.closest('[data-img-alt]');
      if (altInp) {
        const idx = Number(altInp.dataset.imgAlt);
        if (editingImages[idx]) editingImages[idx].alt = altInp.value;
      }
    });

    // Save Product Submit
    document.getElementById('productEditorForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isAdmin()) return;

      const stockVal = Math.max(0, parseInt(document.getElementById('editProdStock').value, 10) || 0);
      let statusVal = document.getElementById('editProdStatus').value;
      const publishedVal = document.getElementById('editProdPublished').checked;
      if (!publishedVal) statusVal = 'Draft';
      else if (stockVal === 0) statusVal = 'Out of Stock';

      const payload = {
        id: document.getElementById('editProdId').value || undefined,
        name: document.getElementById('editProdName').value,
        sku: document.getElementById('editProdSku').value,
        category: document.getElementById('editProdCategory').value,
        stock: stockVal,
        status: statusVal,
        published: publishedVal,
        shortDesc: document.getElementById('editProdShortDesc').value,
        originalPrice: document.getElementById('editProdOrigPrice').value,
        discountPercent: document.getElementById('editProdDiscPct').value,
        discountActive: document.getElementById('editProdDiscActive').checked,
        discountStart: document.getElementById('editProdDiscStart').value,
        discountEnd: document.getElementById('editProdDiscEnd').value,
        isFeatured: document.getElementById('editProdFeatured').checked,
        isBestSeller: document.getElementById('editProdBestSeller').checked,
        images: editingImages
      };

      await DB.saveProduct(payload);
      bootstrap.Modal.getOrCreateInstance(document.getElementById('productEditorModal')).hide();
      await loadAllData();
      showAdminToast(`Saved "${payload.name}" and synced to storefront.`);
    });

    // Category Thumbnail Upload & Save
    document.getElementById('catThumbUploadInput').addEventListener('change', async (e) => {
      if (e.target.files && e.target.files[0]) {
        editingCatThumb = await readFileAsOptimizedDataURL(e.target.files[0], 700);
        document.getElementById('editCatThumbPreview').src = resolveImageSrc(editingCatThumb);
      }
    });

    document.getElementById('categoryEditorForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isAdmin()) return;
      const saved = await DB.saveCategory({
        id: document.getElementById('editCatId').value || undefined,
        slug: document.getElementById('editCatSlug').value || undefined,
        name: document.getElementById('editCatName').value,
        subtitle: document.getElementById('editCatSubtitle').value,
        description: document.getElementById('editCatDesc').value,
        image: editingCatThumb
      });
      bootstrap.Modal.getOrCreateInstance(document.getElementById('categoryEditorModal')).hide();
      await loadAllData();
      showAdminToast(`Saved category "${saved.name}".`);
    });

    // Global Delegated Actions on Tables/Grids
    document.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('[data-edit-prod]');
      if (editBtn) {
        openProductEditor(editBtn.dataset.editProd);
        return;
      }

      const dupBtn = e.target.closest('[data-dup-prod]');
      if (dupBtn) {
        if (!isAdmin()) return;
        const copy = await DB.duplicateProduct(dupBtn.dataset.dupProd);
        await loadAllData();
        if (copy) showAdminToast(`Duplicated as "${copy.name}" (Draft).`);
        return;
      }

      const delBtn = e.target.closest('[data-del-prod]');
      if (delBtn) {
        if (!isAdmin()) return;
        const target = allProducts.find((p) => p.id === delBtn.dataset.delProd);
        if (!target) return;
        openConfirm('Delete Product', `Remove "${target.name}" permanently from catalog?`, 'Delete', async () => {
          await DB.deleteProduct(target.id);
          await loadAllData();
          showAdminToast(`Deleted "${target.name}".`);
        });
        return;
      }

      const featBtn = e.target.closest('[data-toggle-featured]');
      if (featBtn) {
        if (!isAdmin()) return;
        const prod = allProducts.find((p) => p.id === featBtn.dataset.toggleFeatured);
        if (prod) {
          prod.isFeatured = !prod.isFeatured;
          await DB.saveProduct(prod);
          await loadAllData();
        }
        return;
      }

      const bestBtn = e.target.closest('[data-toggle-bestseller]');
      if (bestBtn) {
        if (!isAdmin()) return;
        const prod = allProducts.find((p) => p.id === bestBtn.dataset.toggleBestseller);
        if (prod) {
          prod.isBestSeller = !prod.isBestSeller;
          await DB.saveProduct(prod);
          await loadAllData();
        }
        return;
      }

      const stockBtn = e.target.closest('[data-stock-delta]');
      if (stockBtn) {
        if (!isAdmin()) return;
        const prod = allProducts.find((p) => p.id === stockBtn.dataset.prodId);
        if (prod) {
          const delta = Number(stockBtn.dataset.stockDelta);
          prod.stock = Math.max(0, (Number(prod.stock) || 0) + delta);
          await DB.saveProduct(prod);
          await loadAllData();
          showAdminToast(`Updated "${prod.name}" stock to ${prod.stock}.`);
        }
        return;
      }

      const editCatBtn = e.target.closest('[data-edit-cat]');
      if (editCatBtn) {
        openCategoryEditor(editCatBtn.dataset.editCat);
        return;
      }

      const delCatBtn = e.target.closest('[data-del-cat]');
      if (delCatBtn) {
        if (!isAdmin()) return;
        const cat = allCategories.find((c) => c.id === delCatBtn.dataset.delCat);
        if (!cat) return;
        openConfirm('Delete Category', `Delete category "${cat.name}"?`, 'Delete', async () => {
          await DB.deleteCategory(cat.id);
          await loadAllData();
          showAdminToast(`Deleted category "${cat.name}".`);
        });
        return;
      }

      // Christmas Edition actions
      const editXmasBtn = e.target.closest('[data-edit-xmas]');
      if (editXmasBtn) {
        openChristmasEditor(editXmasBtn.dataset.editXmas);
        return;
      }

      const delXmasBtn = e.target.closest('[data-del-xmas]');
      if (delXmasBtn) {
        if (!isAdmin()) return;
        const item = allChristmas.find((x) => x.id === delXmasBtn.dataset.delXmas);
        if (!item) return;
        openConfirm('Delete Christmas Product', `Delete "${item.name}" from Christmas Editions?`, 'Delete', async () => {
          await DB.deleteChristmasProduct(item.id);
          await loadAllData();
          showAdminToast(`Deleted "${item.name}".`);
        });
        return;
      }

      const moveXmasBtn = e.target.closest('[data-move-xmas]');
      if (moveXmasBtn) {
        if (!isAdmin()) return;
        const idx = Number(moveXmasBtn.dataset.moveXmas);
        const dir = Number(moveXmasBtn.dataset.dir);
        const targetIdx = idx + dir;
        if (targetIdx >= 0 && targetIdx < allChristmas.length) {
          const a = { ...allChristmas[idx], order: targetIdx + 1 };
          const b = { ...allChristmas[targetIdx], order: idx + 1 };
          await DB.saveChristmasProduct(a);
          await DB.saveChristmasProduct(b);
          await loadAllData();
        }
        return;
      }

      // Article actions
      const editArtBtn = e.target.closest('[data-edit-art]');
      if (editArtBtn) {
        openArticleEditor(editArtBtn.dataset.editArt);
        return;
      }

      const delArtBtn = e.target.closest('[data-del-art]');
      if (delArtBtn) {
        if (!isAdmin()) return;
        const art = allArticles.find((a) => a.id === delArtBtn.dataset.delArt);
        if (!art) return;
        openConfirm('Delete Article', `Delete article "${art.title}" permanently?`, 'Delete', async () => {
          await DB.deleteArticle(art.id);
          await loadAllData();
          showAdminToast(`Deleted "${art.title}".`);
        });
        return;
      }

      const moveArtBtn = e.target.closest('[data-move-art]');
      if (moveArtBtn) {
        if (!isAdmin()) return;
        const idx = Number(moveArtBtn.dataset.moveArt);
        const dir = Number(moveArtBtn.dataset.dir);
        const targetIdx = idx + dir;
        if (targetIdx >= 0 && targetIdx < allArticles.length) {
          const a = { ...allArticles[idx], order: targetIdx + 1 };
          const b = { ...allArticles[targetIdx], order: idx + 1 };
          await DB.saveArticle(a);
          await DB.saveArticle(b);
          await loadAllData();
        }
        return;
      }

      // Site Media reset
      const resetMediaBtn = e.target.closest('[data-reset-media]');
      if (resetMediaBtn) {
        if (!isAdmin()) return;
        const slot = resetMediaBtn.dataset.resetMedia;
        await DB.resetSiteMediaSlot(slot);
        await loadAllData();
        showAdminToast('Restored default section image.');
      }
    });

    // Switch inputs (Publish, Discount Active, Christmas Visible, Article Status, Site Media Upload)
    document.addEventListener('change', async (e) => {
      const pubSwitch = e.target.closest('[data-toggle-publish]');
      if (pubSwitch) {
        if (!isAdmin()) return;
        const prod = allProducts.find((p) => p.id === pubSwitch.dataset.togglePublish);
        if (prod) {
          prod.published = pubSwitch.checked;
          prod.status = prod.published ? (prod.stock === 0 ? 'Out of Stock' : 'Active') : 'Draft';
          await DB.saveProduct(prod);
          await loadAllData();
          showAdminToast(prod.published ? `"${prod.name}" is now live.` : `"${prod.name}" unpublished (Draft).`);
        }
        return;
      }

      const discSwitch = e.target.closest('[data-toggle-discount]');
      if (discSwitch) {
        if (!isAdmin()) return;
        const prod = allProducts.find((p) => p.id === discSwitch.dataset.toggleDiscount);
        if (prod) {
          prod.discountActive = discSwitch.checked;
          if (prod.discountActive && (!prod.discountPercent || prod.discountPercent === 0)) {
            prod.discountPercent = 10;
          }
          await DB.saveProduct(prod);
          await loadAllData();
          showAdminToast(`Discount for "${prod.name}" ${prod.discountActive ? 'activated' : 'deactivated'}.`);
        }
        return;
      }

      const xmasSwitch = e.target.closest('[data-toggle-xmas]');
      if (xmasSwitch) {
        if (!isAdmin()) return;
        const item = allChristmas.find((x) => x.id === xmasSwitch.dataset.toggleXmas);
        if (item) {
          item.active = xmasSwitch.checked;
          await DB.saveChristmasProduct(item);
          await loadAllData();
          showAdminToast(`"${item.name}" is now ${item.active ? 'visible' : 'hidden'} on website.`);
        }
        return;
      }

      const artSwitch = e.target.closest('[data-toggle-art]');
      if (artSwitch) {
        if (!isAdmin()) return;
        const art = allArticles.find((a) => a.id === artSwitch.dataset.toggleArt);
        if (art) {
          art.status = artSwitch.checked ? 'Published' : 'Draft';
          await DB.saveArticle(art);
          await loadAllData();
          showAdminToast(`"${art.title}" marked as ${art.status}.`);
        }
        return;
      }

      const mediaUpload = e.target.closest('[data-upload-media]');
      if (mediaUpload && mediaUpload.files && mediaUpload.files[0]) {
        if (!isAdmin()) return;
        const slot = mediaUpload.dataset.uploadMedia;
        try {
          const dataUrl = await readFileAsOptimizedDataURL(mediaUpload.files[0], 1400);
          await DB.saveSiteMediaSlot(slot, { src: dataUrl });
          await loadAllData();
          showAdminToast('Section image updated and saved permanently.');
        } catch (err) {
          showAdminToast('Failed to read replacement image. Existing image preserved.', true);
        }
        mediaUpload.value = '';
      }
    });

    // Confirm Modal Proceed
    document.getElementById('confirmModalProceedBtn').addEventListener('click', async () => {
      bootstrap.Modal.getOrCreateInstance(document.getElementById('confirmActionModal')).hide();
      if (typeof pendingConfirmFn === 'function') {
        const fn = pendingConfirmFn;
        pendingConfirmFn = null;
        await fn();
      }
    });

    // Change Password
    document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isAdmin()) return;
      const np = document.getElementById('newAdminPassword').value;
      await DB.changePassword('admin', np);
      document.getElementById('newAdminPassword').value = '';
      showAdminToast('Admin password updated successfully.');
    });

    // Export / Import / Reset
    document.getElementById('exportBackupBtn').addEventListener('click', async () => {
      const data = await DB.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `littlethings-backup-${DB.todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('importBackupInput').addEventListener('change', async (e) => {
      if (!isAdmin() || !e.target.files?.[0]) return;
      try {
        const text = await e.target.files[0].text();
        await DB.importAll(JSON.parse(text));
        await loadAllData();
        showAdminToast('Backup imported and synced to storefront.');
      } catch (err) {
        showAdminToast('Invalid backup JSON file.', true);
      }
      e.target.value = '';
    });

    document.getElementById('resetDefaultBtn').addEventListener('click', () => {
      if (!isAdmin()) return;
      openConfirm(
        'Reset Catalog',
        'Restore default categories and the 10 initial Keychain products?',
        'Yes, Reset',
        async () => {
          await DB.resetToDefault();
          await loadAllData();
          showAdminToast('Catalog reset to defaults.');
        }
      );
    });

    // Christmas & Article Add Buttons + Modal Forms
    document.getElementById('addChristmasBtn').addEventListener('click', () => openChristmasEditor(null));
    document.getElementById('addArticleBtn').addEventListener('click', () => openArticleEditor(null));

    document.getElementById('xmasImgUploadInput').addEventListener('change', async (e) => {
      if (e.target.files?.[0]) {
        try {
          editingXmasImg = await readFileAsOptimizedDataURL(e.target.files[0]);
          document.getElementById('editXmasImgPreview').src = resolveImageSrc(editingXmasImg);
        } catch (err) {
          showAdminToast('Failed to read image. Previous photo kept.', true);
        }
      }
      e.target.value = '';
    });

    document.getElementById('xmasImgRemoveBtn').addEventListener('click', () => {
      editingXmasImg = 'assets/images/xmas-tree.svg';
      document.getElementById('editXmasImgPreview').src = resolveImageSrc(editingXmasImg);
    });

    document.getElementById('christmasEditorForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isAdmin()) return;
      const saved = await DB.saveChristmasProduct({
        id: document.getElementById('editXmasId').value || undefined,
        name: document.getElementById('editXmasName').value,
        order: document.getElementById('editXmasOrder').value,
        price: document.getElementById('editXmasPrice').value,
        badge: document.getElementById('editXmasBadge').value,
        description: document.getElementById('editXmasDesc').value,
        image: editingXmasImg,
        imageAlt: document.getElementById('editXmasImgAlt').value,
        active: document.getElementById('editXmasActive').checked
      });
      bootstrap.Modal.getOrCreateInstance(document.getElementById('christmasEditorModal')).hide();
      await loadAllData();
      showAdminToast(`Saved Christmas product "${saved.name}".`);
    });

    document.getElementById('artImgUploadInput').addEventListener('change', async (e) => {
      if (e.target.files?.[0]) {
        try {
          editingArtImg = await readFileAsOptimizedDataURL(e.target.files[0]);
          document.getElementById('editArtImgPreview').src = resolveImageSrc(editingArtImg);
        } catch (err) {
          showAdminToast('Failed to read image. Previous cover kept.', true);
        }
      }
      e.target.value = '';
    });

    document.getElementById('artImgRemoveBtn').addEventListener('click', () => {
      editingArtImg = 'assets/images/tinyco-logo.png';
      document.getElementById('editArtImgPreview').src = resolveImageSrc(editingArtImg);
    });

    document.getElementById('articleEditorForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isAdmin()) return;
      const saved = await DB.saveArticle({
        id: document.getElementById('editArtId').value || undefined,
        title: document.getElementById('editArtTitle').value,
        categoryLabel: document.getElementById('editArtCategory').value,
        status: document.getElementById('editArtStatus').value,
        publishedDate: document.getElementById('editArtDate').value,
        order: document.getElementById('editArtOrder').value,
        summary: document.getElementById('editArtSummary').value,
        content: document.getElementById('editArtContent').value,
        ctaLabel: document.getElementById('editArtCtaLabel').value,
        ctaUrl: document.getElementById('editArtCtaUrl').value,
        image: editingArtImg,
        imageAlt: document.getElementById('editArtImgAlt').value
      });
      bootstrap.Modal.getOrCreateInstance(document.getElementById('articleEditorModal')).hide();
      await loadAllData();
      showAdminToast(`Saved article "${saved.title}".`);
    });
  });

  /* ========================================================================
     Christmas, Article & Site Media Render + Modal Helpers
     ======================================================================== */
  function renderChristmasTable() {
    const tbody = document.getElementById('christmasTableBody');
    if (!tbody) return;
    if (!allChristmas.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No Christmas products yet. Click Add Christmas Product.</td></tr>`;
      return;
    }
    const admin = isAdmin();
    tbody.innerHTML = allChristmas
      .map(
        (x, idx) => `
      <tr>
        <td class="text-nowrap">
          <span class="fw-bold me-1">${x.order || idx + 1}</span>
          <button type="button" class="btn btn-sm adm-btn-outline py-0 px-1" ${!admin || idx === 0 ? 'disabled' : ''} data-move-xmas="${idx}" data-dir="-1"><i class="bi bi-arrow-up"></i></button>
          <button type="button" class="btn btn-sm adm-btn-outline py-0 px-1" ${!admin || idx === allChristmas.length - 1 ? 'disabled' : ''} data-move-xmas="${idx}" data-dir="1"><i class="bi bi-arrow-down"></i></button>
        </td>
        <td>
          <div class="d-flex align-items-center gap-2">
            <img src="${resolveImageSrc(x.image)}" alt="${x.imageAlt || x.name}" class="adm-thumb" style="object-fit:contain;padding:2px;">
            <div>
              <div class="fw-bold">${x.name}</div>
              <small class="text-muted">${(x.description || '').slice(0, 60)}${(x.description || '').length > 60 ? '...' : ''}</small>
            </div>
          </div>
        </td>
        <td>${Number(x.price) > 0 ? formatIDR(x.price) : '<span class="text-muted small">Coming Soon</span>'}</td>
        <td><span class="badge rounded-pill text-bg-light border">${x.badge || 'Coming Soon'}</span></td>
        <td>
          <div class="form-check form-switch mb-0">
            <input class="form-check-input" type="checkbox" ${x.active !== false ? 'checked' : ''} ${admin ? '' : 'disabled'} data-toggle-xmas="${x.id}">
          </div>
        </td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-sm adm-btn-outline px-2 me-1" ${admin ? '' : 'disabled'} data-edit-xmas="${x.id}" title="Edit"><i class="bi bi-pencil"></i></button>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-2" ${admin ? '' : 'disabled'} data-del-xmas="${x.id}" title="Delete"><i class="bi bi-trash3"></i></button>
        </td>
      </tr>`
      )
      .join('');
  }

  function renderArticlesTable() {
    const tbody = document.getElementById('articlesTableBody');
    if (!tbody) return;
    if (!allArticles.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No articles yet. Click Add Article.</td></tr>`;
      return;
    }
    const admin = isAdmin();
    tbody.innerHTML = allArticles
      .map(
        (a, idx) => `
      <tr>
        <td class="text-nowrap">
          <span class="fw-bold me-1">${a.order || idx + 1}</span>
          <button type="button" class="btn btn-sm adm-btn-outline py-0 px-1" ${!admin || idx === 0 ? 'disabled' : ''} data-move-art="${idx}" data-dir="-1"><i class="bi bi-arrow-up"></i></button>
          <button type="button" class="btn btn-sm adm-btn-outline py-0 px-1" ${!admin || idx === allArticles.length - 1 ? 'disabled' : ''} data-move-art="${idx}" data-dir="1"><i class="bi bi-arrow-down"></i></button>
        </td>
        <td>
          <div class="d-flex align-items-center gap-2">
            <img src="${resolveImageSrc(a.image)}" alt="${a.imageAlt || a.title}" class="adm-thumb" style="object-fit:contain;padding:2px;">
            <div>
              <div class="fw-bold">${a.title}</div>
              <small class="text-muted">${(a.summary || '').slice(0, 62)}${(a.summary || '').length > 62 ? '...' : ''}</small>
            </div>
          </div>
        </td>
        <td><span class="badge rounded-pill text-bg-light border">${a.categoryLabel || 'Article'}</span></td>
        <td class="small text-muted">${a.publishedDate || '-'}</td>
        <td>
          <div class="d-flex align-items-center gap-2">
            <div class="form-check form-switch mb-0">
              <input class="form-check-input" type="checkbox" ${a.status === 'Published' ? 'checked' : ''} ${admin ? '' : 'disabled'} data-toggle-art="${a.id}">
            </div>
            <span class="adm-status-pill ${a.status === 'Published' ? 'status-active' : 'status-draft'}">${a.status}</span>
          </div>
        </td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-sm adm-btn-outline px-2 me-1" ${admin ? '' : 'disabled'} data-edit-art="${a.id}" title="Edit"><i class="bi bi-pencil"></i></button>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-2" ${admin ? '' : 'disabled'} data-del-art="${a.id}" title="Delete"><i class="bi bi-trash3"></i></button>
        </td>
      </tr>`
      )
      .join('');
  }

  function renderSiteMediaGrid() {
    const grid = document.getElementById('siteMediaGrid');
    if (!grid) return;
    const admin = isAdmin();
    const keys = ['customOrder', 'diyShowcase', 'bouquetWarna', 'charmInisial'];
    grid.innerHTML = keys
      .map((k) => {
        const slot = allSiteMedia[k];
        if (!slot) return '';
        return `
        <div class="col-md-6">
          <div class="adm-card p-3 h-100 d-flex flex-column justify-content-between">
            <div>
              <h6 class="fw-bold mb-2">${slot.label}</h6>
              <div class="p-2 rounded-3 mb-3 text-center" style="background:var(--adm-ivory);border:1px solid var(--adm-border);height:190px;display:flex;align-items:center;justify-content:center;">
                <img src="${resolveImageSrc(slot.src)}" alt="${slot.alt}" style="max-width:100%;max-height:100%;object-fit:contain;">
              </div>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <label class="btn btn-sm adm-btn-primary px-3 mb-0 ${admin ? '' : 'disabled'}" style="cursor:pointer;">
                <i class="bi bi-cloud-upload me-1"></i> Upload / Replace Image
                <input type="file" accept="image/*" class="d-none" ${admin ? '' : 'disabled'} data-upload-media="${k}">
              </label>
              <button type="button" class="btn btn-sm adm-btn-outline px-3" ${admin ? '' : 'disabled'} data-reset-media="${k}">
                Restore Default
              </button>
            </div>
          </div>
        </div>`;
      })
      .join('');
  }

  function openChristmasEditor(id = null) {
    if (!isAdmin()) return;
    const item = id ? allChristmas.find((x) => x.id === id) : null;
    document.getElementById('christmasModalTitle').textContent = item ? `Edit: ${item.name}` : 'Add Christmas Product';
    document.getElementById('editXmasId').value = item ? item.id : '';
    document.getElementById('editXmasName').value = item ? item.name : '';
    document.getElementById('editXmasOrder').value = item ? item.order : allChristmas.length + 1;
    document.getElementById('editXmasPrice').value = item ? item.price || 0 : 0;
    document.getElementById('editXmasBadge').value = item ? item.badge || 'Coming Soon' : 'Coming Soon';
    document.getElementById('editXmasDesc').value = item ? item.description || '' : '';
    document.getElementById('editXmasImgAlt').value = item ? item.imageAlt || '' : '';
    document.getElementById('editXmasActive').checked = item ? item.active !== false : true;
    editingXmasImg = item ? item.image : 'assets/images/xmas-tree.svg';
    document.getElementById('editXmasImgPreview').src = resolveImageSrc(editingXmasImg);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('christmasEditorModal')).show();
  }

  function openArticleEditor(id = null) {
    if (!isAdmin()) return;
    const art = id ? allArticles.find((a) => a.id === id) : null;
    document.getElementById('articleModalTitle').textContent = art ? `Edit Article: ${art.title}` : 'Add New Article';
    document.getElementById('editArtId').value = art ? art.id : '';
    document.getElementById('editArtTitle').value = art ? art.title : '';
    document.getElementById('editArtCategory').value = art ? art.categoryLabel || 'Article' : 'Article';
    document.getElementById('editArtStatus').value = art ? art.status || 'Published' : 'Published';
    document.getElementById('editArtDate').value = art ? art.publishedDate || DB.todayISO() : DB.todayISO();
    document.getElementById('editArtOrder').value = art ? art.order || 1 : allArticles.length + 1;
    document.getElementById('editArtSummary').value = art ? art.summary || '' : '';
    document.getElementById('editArtContent').value = art ? art.content || '' : '';
    document.getElementById('editArtCtaLabel').value = art ? art.ctaLabel || 'Lihat Koleksi' : 'Lihat Koleksi';
    document.getElementById('editArtCtaUrl').value = art ? art.ctaUrl || '../shop/index.html' : '../shop/index.html';
    document.getElementById('editArtImgAlt').value = art ? art.imageAlt || '' : '';
    editingArtImg = art ? art.image : 'assets/images/diy-showcase.jpg';
    document.getElementById('editArtImgPreview').src = resolveImageSrc(editingArtImg);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('articleEditorModal')).show();
  }
})();
