/**
 * Tinyco / LITTLE THINGS — Persistent Storefront & Admin Database (IndexedDB)
 * Menyimpan produk, multi-gambar, kategori, inventori, diskon terjadwal, dan akun admin
 * secara persisten di browser serta menyinkronkan perubahan ke seluruh halaman customer.
 */
(function (global) {
  const DB_NAME = 'tinyco_store_db_v1';
  const DB_VERSION = 2;
  const SYNC_KEY = 'tinyco_store_sync_ping';
  const SESSION_KEY = 'tinyco_admin_session_v1';

  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('tinyco_store_sync') : null;

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function makeImg(src, alt, isMain) {
    return {
      id: 'img-' + Math.random().toString(36).slice(2, 9),
      src,
      alt: alt || '',
      isMain: Boolean(isMain)
    };
  }

  const DEFAULT_CATEGORIES = [
    {
      id: 'keychains',
      name: 'Keychain',
      subtitle: 'Gantungan Kunci',
      slug: 'keychains',
      image: 'assets/images/cat-keychain.jpg',
      description: 'Little handmade charms to brighten your everyday.'
    },
    {
      id: 'mirror',
      name: 'Mirror',
      subtitle: 'Cermin Hias',
      slug: 'mirror',
      image: 'assets/images/cat-mirror.svg',
      description: 'Cermin saku & meja berbingkai kawat bulu bunga pastel dengan sentuhan mutiara.'
    },
    {
      id: 'bros',
      name: 'Bros',
      subtitle: 'Bros Hijab & Pakaian',
      slug: 'bros',
      image: 'assets/images/cat-bros.svg',
      description: 'Bros handmade ringan berbentuk bunga dan pita manis untuk hijab, blazer, maupun totebag.'
    },
    {
      id: 'clawclip',
      name: 'Clawclip',
      subtitle: 'Jedai / Jepit Rambut Besar',
      slug: 'clawclip',
      image: 'assets/images/cat-clawclip.svg',
      description: 'Jedai besar kekinian berhiaskan bunga daisy & tulip kawat bulu yang kokoh namun lembut.'
    },
    {
      id: 'hairclip',
      name: 'Hairclip',
      subtitle: 'Jepitan Rambut',
      slug: 'hairclip',
      image: 'assets/images/cat-hairclip.svg',
      description: 'Jepitan rambut mini yang manis untuk pemakaian sehari-hari maupun acara spesial.'
    },
    {
      id: 'hairband',
      name: 'Hairband',
      subtitle: 'Bando',
      slug: 'hairband',
      image: 'assets/images/cat-hairband.svg',
      description: 'Bando berlapis kawat bulu empuk dengan ornamen kelopak bunga pastel yang nyaman dipakai.'
    },
    {
      id: 'bouquet',
      name: 'Bouquet',
      subtitle: 'Buket Bunga',
      slug: 'bouquet',
      image: 'assets/images/cat-bouquet.svg',
      description: 'Buket bunga abadi dari kawat bulu untuk hadiah wisuda, ulang tahun, atau dekorasi kamar.'
    }
  ];

  const DEFAULT_PRODUCTS = [
    // Exact 10 Initial Keychain Products with the 10 uploaded .webp photographs
    {
      id: 'kc-teddy-bear',
      sku: 'KC-001',
      name: 'Teddy Bear Keychain',
      category: 'keychains',
      originalPrice: 28000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 15,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: true,
      shortDesc: 'Handmade brown fuzzy pipe-cleaner teddy bear keychain with silver keyring.',
      details: 'Handcrafted fuzzy chenille teddy bear charm in warm cocoa brown, complete with glossy eyes and durable silver keyring.',
      images: [makeImg('assets/images/keychains/01-teddy-bear.webp', 'Handmade brown fuzzy Teddy Bear Keychain with silver keyring', true)]
    },
    {
      id: 'kc-bunny',
      sku: 'KC-002',
      name: 'Bunny Keychain',
      category: 'keychains',
      originalPrice: 30000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 12,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: true,
      shortDesc: 'Soft cream floppy-eared bunny keychain with pastel pink inner ears.',
      details: 'Adorable handmade cream bunny charm featuring soft blush pink ears, tiny nose detail, and silver clasp.',
      images: [makeImg('assets/images/keychains/02-bunny.webp', 'Handmade cream Bunny Keychain with pink inner ears', true)]
    },
    {
      id: 'kc-cat',
      sku: 'KC-003',
      name: 'Cat Keychain',
      category: 'keychains',
      originalPrice: 28000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 14,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: false,
      shortDesc: 'Cute grey and white tabby kitty keychain with tiny whiskers.',
      details: 'Handmade striped kitty charm crafted from soft white and grey chenille stems with dainty whiskers.',
      images: [makeImg('assets/images/keychains/03-cat.webp', 'Handmade white and grey tabby Cat Keychain', true)]
    },
    {
      id: 'kc-butterfly',
      sku: 'KC-004',
      name: 'Butterfly Keychain',
      category: 'keychains',
      originalPrice: 25000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 18,
      status: 'Active',
      published: true,
      isBestSeller: false,
      isFeatured: true,
      shortDesc: 'Pastel pink and lavender butterfly keychain made from fuzzy wire.',
      details: 'Lightweight handmade butterfly charm combining soft blush pink upper wings and pastel lilac lower wings.',
      images: [makeImg('assets/images/keychains/04-butterfly.webp', 'Pastel pink and lavender Butterfly Keychain', true)]
    },
    {
      id: 'kc-octopus',
      sku: 'KC-005',
      name: 'Octopus Keychain',
      category: 'keychains',
      originalPrice: 26000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 10,
      status: 'Active',
      published: true,
      isBestSeller: false,
      isFeatured: false,
      shortDesc: 'Playful deep burgundy octopus keychain with curly tentacles.',
      details: 'Hand-twisted rich burgundy octopus charm with spiraled fuzzy tentacles and silver keyring.',
      images: [makeImg('assets/images/keychains/05-octopus.webp', 'Deep burgundy curly Octopus Keychain', true)]
    },
    {
      id: 'kc-burgundy-daisy',
      sku: 'KC-006',
      name: 'Burgundy Daisy Keychain',
      category: 'keychains',
      originalPrice: 24000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 16,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: true,
      shortDesc: 'Deep burgundy daisy flower keychain with faux pearl center.',
      details: 'Elegant handmade burgundy daisy blossom accented with a luminous pearl center and dangling mini pearls.',
      images: [makeImg('assets/images/keychains/06-burgundy-daisy.webp', 'Burgundy Daisy Keychain with pearl center', true)]
    },
    {
      id: 'kc-pink-tulip',
      sku: 'KC-007',
      name: 'Pink Tulip Keychain',
      category: 'keychains',
      originalPrice: 22000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 20,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: false,
      shortDesc: 'Blush pink hanging tulip keychain with fresh sage green leaves.',
      details: 'Delicate pastel pink tulip charm paired with two soft green leaves and sturdy metal keyring.',
      images: [makeImg('assets/images/keychains/07-pink-tulip.webp', 'Blush Pink Tulip Keychain with green leaves', true)]
    },
    {
      id: 'kc-lavender',
      sku: 'KC-008',
      name: 'Lavender Keychain',
      category: 'keychains',
      originalPrice: 20000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 22,
      status: 'Active',
      published: true,
      isBestSeller: false,
      isFeatured: false,
      shortDesc: 'Dainty purple lavender sprig keychain on a green fuzzy stem.',
      details: 'Minimalist botanical lavender charm handcrafted with soft lilac buds and leaf-green stem.',
      images: [makeImg('assets/images/keychains/08-lavender.webp', 'Purple Lavender Keychain on green stem', true)]
    },
    {
      id: 'kc-sunflower',
      sku: 'KC-009',
      name: 'Sunflower Keychain',
      category: 'keychains',
      originalPrice: 25000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 15,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: true,
      shortDesc: 'Bright golden yellow sunflower keychain with cocoa brown spiral center.',
      details: 'Cheerful sunny yellow petal keychain with textured brown center to brighten bags or keys.',
      images: [makeImg('assets/images/keychains/09-sunflower.webp', 'Yellow Sunflower Keychain with brown spiral center', true)]
    },
    {
      id: 'kc-cherry-blossom',
      sku: 'KC-010',
      name: 'Cherry Blossom Keychain',
      category: 'keychains',
      originalPrice: 24000,
      discountPercent: 0,
      discountActive: false,
      discountStart: '',
      discountEnd: '',
      stock: 14,
      status: 'Active',
      published: true,
      isBestSeller: false,
      isFeatured: true,
      shortDesc: 'Soft white five-petal cherry blossom keychain with pearl center.',
      details: 'Clean snowy-white sakura flower charm finished with a glowing pearl center and silver chain.',
      images: [makeImg('assets/images/keychains/10-cherry-blossom.webp', 'White Cherry Blossom Keychain with pearl center', true)]
    },

    // Other Tinyco Categories
    {
      id: 'mr-daisy-frame',
      sku: 'MR-001',
      name: 'Pastel Daisy Pocket Mirror',
      category: 'mirror',
      originalPrice: 55000,
      discountPercent: 29,
      discountActive: true,
      discountStart: '',
      discountEnd: '',
      stock: 9,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: true,
      shortDesc: 'Cermin saku bulat berbingkai bunga aster kawat bulu pastel & mutiara.',
      details: 'Diameter 7.5 cm, praktis masuk pouch makeup. Bingkai dirangkai rapi dengan kawat bulu sehingga terasa empuk di tangan.',
      images: [makeImg('assets/images/cat-mirror.svg', 'Pastel Daisy Pocket Mirror', true)]
    },
    {
      id: 'mr-tulip-oval',
      sku: 'MR-002',
      name: 'Burgundy Tulip Desk Mirror',
      category: 'mirror',
      originalPrice: 85000,
      discountPercent: 24,
      discountActive: true,
      discountStart: '',
      discountEnd: '',
      stock: 6,
      status: 'Active',
      published: true,
      isBestSeller: false,
      isFeatured: false,
      shortDesc: 'Cermin meja estetik dengan dekorasi tulip burgundy dan pita blush.',
      details: 'Cocok sebagai cermin rias meja belajar atau kamar bergaya minimalis pastel.',
      images: [makeImg('assets/images/cat-mirror.svg', 'Burgundy Tulip Desk Mirror', true)]
    },
    {
      id: 'br-ribbon-maroon',
      sku: 'BR-001',
      name: 'Maroon Bow Hijab Bros',
      category: 'bros',
      originalPrice: 24000,
      discountPercent: 33,
      discountActive: true,
      discountStart: '',
      discountEnd: '',
      stock: 18,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: false,
      shortDesc: 'Bros pita burgundy kawat bulu beraksen mutiara di bagian tengah.',
      details: 'Ringan sehingga tidak menarik kain hijab, dilengkapi peniti pengaman tajam.',
      images: [makeImg('assets/images/cat-bros.svg', 'Maroon Bow Hijab Bros', true)]
    },
    {
      id: 'cc-daisy-jumbo',
      sku: 'CC-001',
      name: 'Fluffy Daisy Clawclip',
      category: 'clawclip',
      originalPrice: 48000,
      discountPercent: 29,
      discountActive: true,
      discountStart: '',
      discountEnd: '',
      stock: 11,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: false,
      shortDesc: 'Jedai rambut besar 11 cm dengan dua bunga daisy kawat bulu pastel.',
      details: 'Cengkeraman jedai kuat untuk rambut tebal maupun tipis, berpadu ornamen bunga handmade.',
      images: [makeImg('assets/images/cat-clawclip.svg', 'Fluffy Daisy Clawclip', true)]
    },
    {
      id: 'hc-twin-tulip',
      sku: 'HC-001',
      name: 'Twin Tulip Snap Hairclip',
      category: 'hairclip',
      originalPrice: 22000,
      discountPercent: 32,
      discountActive: true,
      discountStart: '',
      discountEnd: '',
      stock: 16,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: false,
      shortDesc: 'Sepasang jepitan rambut mini motif tulip blush & burgundy.',
      details: 'Isi 2 pcs jepitan anti-slip yang lembut di rambut anak-anak maupun dewasa.',
      images: [makeImg('assets/images/cat-hairclip.svg', 'Twin Tulip Snap Hairclip', true)]
    },
    {
      id: 'hb-garden-pastel',
      sku: 'HB-001',
      name: 'Pastel Garden Hairband',
      category: 'hairband',
      originalPrice: 52000,
      discountPercent: 27,
      discountActive: true,
      discountStart: '',
      discountEnd: '',
      stock: 8,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: false,
      shortDesc: 'Bando empuk berlapis kawat bulu dengan rangkaian bunga kecil warna-warni.',
      details: 'Rangka bando lentur tidak menekan belakang telinga, nyaman dipakai seharian.',
      images: [makeImg('assets/images/cat-hairband.svg', 'Pastel Garden Hairband', true)]
    },
    {
      id: 'bq-mini-tulip',
      sku: 'BQ-001',
      name: 'Everlasting Mini Tulip Bouquet',
      category: 'bouquet',
      originalPrice: 95000,
      discountPercent: 24,
      discountActive: true,
      discountStart: '',
      discountEnd: '',
      stock: 5,
      status: 'Active',
      published: true,
      isBestSeller: true,
      isFeatured: true,
      shortDesc: 'Buket 5 tangkai tulip kawat bulu plus baby’s breath dengan wrapping minimalis.',
      details: 'Tahan selamanya tanpa layu! Sudah termasuk kartu ucapan gratis.',
      images: [makeImg('assets/images/cat-bouquet.svg', 'Everlasting Mini Tulip Bouquet', true)]
    }
  ];

  const DEFAULT_CHRISTMAS = [
    {
      id: 'xmas-tree',
      name: 'Mini Fuzzy Christmas Tree',
      description: 'Pohon Natal meja mungil dari lilitan kawat bulu sage green, mutiara mini, dan bintang di puncak.',
      price: 0,
      badge: 'Coming Soon',
      image: 'assets/images/xmas-tree.svg',
      imageAlt: 'Mini Fuzzy Christmas Tree',
      order: 1,
      active: true
    },
    {
      id: 'xmas-hairband',
      name: 'Festive Reindeer & Holly Hairband',
      description: 'Bando bertema Natal dengan tanduk rusa mungil, daun holly sage, dan pita blush yang empuk.',
      price: 0,
      badge: 'Coming Soon',
      image: 'assets/images/xmas-hairband.svg',
      imageAlt: 'Festive Reindeer & Holly Hairband',
      order: 2,
      active: true
    },
    {
      id: 'xmas-hairclip',
      name: 'Candy Cane & Pine Hairclips',
      description: 'Set jepitan rambut kawat bulu edisi Natal berbentuk permen tongkat dan pohon pinus mini.',
      price: 0,
      badge: 'Coming Soon',
      image: 'assets/images/xmas-hairclip.svg',
      imageAlt: 'Candy Cane & Pine Hairclips',
      order: 3,
      active: true
    },
    {
      id: 'xmas-wreath-bros',
      name: 'Holly Wreath Pearl Bros',
      description: 'Bros karangan bunga Natal kawat bulu sage green berhias mutiara dan pita blush lembut.',
      price: 0,
      badge: 'Coming Soon',
      image: 'assets/images/xmas-wreath-bros.svg',
      imageAlt: 'Holly Wreath Pearl Bros',
      order: 4,
      active: true
    },
    {
      id: 'xmas-snowflake-keychain',
      name: 'Snowflake & Berry Keychain',
      description: 'Gantungan kunci kepingan salju blush pink dengan aksen mutiara dan daun Natal.',
      price: 0,
      badge: 'Coming Soon',
      image: 'assets/images/xmas-snowflake-keychain.svg',
      imageAlt: 'Snowflake & Berry Keychain',
      order: 5,
      active: true
    }
  ];

  const DEFAULT_ARTICLES = [
    {
      id: 'art-story-solo',
      title: 'Awal Mula Studio Tinyco di Solo',
      categoryLabel: 'Brand Story',
      summary: 'Tinyco lahir dari kecintaan terhadap kerajinan tangan kawat bulu yang lembut, lentur, dan dirangkai manual penuh ketelitian di Jl. Sidomukti Utara 2, Solo.',
      content: 'Setiap helai kawat bulu (chenille stem) kami rangkai secara manual di studio kecil kami di Jl. Sidomukti Utara 2, Solo. Kami percaya benda kecil buatan tangan mampu membawa senyum hangat—baik untuk dipakai sehari-hari maupun diberikan sebagai hadiah personal bagi orang tersayang.',
      image: 'assets/images/tinyco-logo.png',
      imageAlt: 'Logo Resmi Tinyco',
      order: 1,
      status: 'Published',
      publishedDate: '2026-12-01',
      ctaLabel: 'Lihat Koleksi Shop',
      ctaUrl: '../shop/index.html'
    },
    {
      id: 'art-grade-a',
      title: 'Kualitas Kawat Bulu Grade A',
      categoryLabel: 'Updates',
      summary: 'Setiap helai chenille stem dipilih agar kelopak bunga, gantungan kunci, hingga jedai terasa empuk, padat, dan tidak mudah rontok saat dipakai sehari-hari.',
      content: 'Kami memilih kawat bulu berkerapatan serat tinggi dengan kawat inti lentur yang aman untuk rambut, hijab, maupun gantungan tas. Setiap produk juga melewati pengecekan kerapian lilitan dan kekuatan lem/pengait sebelum dikirim ke pelanggan.',
      image: 'assets/images/diy-showcase.jpg',
      imageAlt: 'Kualitas Kawat Bulu Grade A',
      order: 2,
      status: 'Published',
      publishedDate: '2026-12-03',
      ctaLabel: 'Eksplor Our Product',
      ctaUrl: '../product/index.html'
    },
    {
      id: 'art-mix-match',
      title: 'Ide Mix & Match Aksesori DIY',
      categoryLabel: 'Inspiration',
      summary: 'Padukan keychain bunga pastel dengan cermin hias, bros pita, atau buket bunga abadi untuk tampilan manis maupun hampers wisuda spesial.',
      content: 'Untuk gaya harian yang manis dan effortless, padukan Keychain bunga favoritmu di totebag kanvas dengan Hairclip atau Clawclip senada. Untuk kado wisuda atau ulang tahun, kamu bisa menggabungkan Bouquet warna pilihan dengan Charm Inisial nama penerima.',
      image: 'assets/images/bouquet-warna.jpg',
      imageAlt: 'Ide Mix & Match Aksesori DIY',
      order: 3,
      status: 'Published',
      publishedDate: '2026-12-05',
      ctaLabel: 'Cek Keychain Collection',
      ctaUrl: '../keychains/index.html'
    },
    {
      id: 'art-custom-service',
      title: 'Layanan Custom Warna Personal',
      categoryLabel: 'Featured',
      summary: 'Ingin kombinasi warna tertentu untuk hadiah atau seragam acara? Pesan custom langsung via WhatsApp dengan kartu ucapan gratis.',
      content: 'Melalui layanan Custom Order, kamu bebas menentukan palet warna kawat bulu, pilihan huruf Charm & Inisial, hingga ukuran buket bunga. Tim kami akan mendiskusikan detail desain via WhatsApp sebelum proses pengerjaan dimulai.',
      image: 'assets/images/custom-order.jpg',
      imageAlt: 'Layanan Custom Warna Personal',
      order: 4,
      status: 'Published',
      publishedDate: '2026-12-06',
      ctaLabel: 'Pesan Custom',
      ctaUrl: '#custom'
    }
  ];

  const DEFAULT_SITE_MEDIA = {
    customOrder: {
      key: 'customOrder',
      label: 'Home Page — Custom Order',
      src: 'assets/images/custom-order.jpg',
      alt: 'Custom Order Fluff & Tiny Co.'
    },
    diyShowcase: {
      key: 'diyShowcase',
      label: 'Our Product — DIY Showcase',
      src: 'assets/images/diy-showcase.jpg',
      alt: 'DIY Showcase Fluff & Tiny Co.'
    },
    bouquetWarna: {
      key: 'bouquetWarna',
      label: 'Our Product — Bouquet Warna Pilihan',
      src: 'assets/images/bouquet-warna.jpg',
      alt: 'Bouquet Warna Pilihan'
    },
    charmInisial: {
      key: 'charmInisial',
      label: 'Our Product — Charm & Inisial',
      src: 'assets/images/charm-inisial.jpg',
      alt: 'Charm & Inisial'
    }
  };

  // Default admin credentials (SHA-256 hashed):
  // admin / tinyco2026 (role: admin - full access)
  // viewer / viewer2026 (role: viewer - read-only)
  async function sha256(text) {
    if (global.crypto && global.crypto.subtle) {
      const buf = new TextEncoder().encode(text);
      const hash = await global.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hash))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    // Simple deterministic fallback if subtle unavailable on insecure origin
    let h = 0;
    for (let i = 0; i < text.length; i++) {
      h = (h << 5) - h + text.charCodeAt(i);
      h |= 0;
    }
    return 'fallback_' + Math.abs(h).toString(16);
  }

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('products')) {
          db.createObjectStore('products', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('categories')) {
          db.createObjectStore('categories', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('christmas')) {
          db.createObjectStore('christmas', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('articles')) {
          db.createObjectStore('articles', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function txGetAll(db, storeName) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  function txGet(db, storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  function txPut(db, storeName, value) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function txDelete(db, storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function txClearAndSeed(db, storeName, items) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      items.forEach((item) => store.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function notifySync(reason) {
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify({ reason, ts: Date.now() }));
    } catch (e) {
      // ignore storage restrictions
    }
    if (channel) {
      channel.postMessage({ type: 'DB_UPDATED', reason, ts: Date.now() });
    }
  }

  async function ensureSeeded() {
    const db = await openDB();
    const seededMeta = await txGet(db, 'meta', 'seeded_v1');
    if (!seededMeta) {
      await txClearAndSeed(db, 'categories', DEFAULT_CATEGORIES);
      await txClearAndSeed(db, 'products', DEFAULT_PRODUCTS);
      const adminHash = await sha256('tinyco2026');
      const viewerHash = await sha256('viewer2026');
      await txPut(db, 'meta', {
        key: 'users',
        value: [
          { username: 'admin', passwordHash: adminHash, role: 'admin', displayName: 'Store Administrator' },
          { username: 'viewer', passwordHash: viewerHash, role: 'viewer', displayName: 'Catalog Viewer (Read-Only)' }
        ]
      });
      await txPut(db, 'meta', { key: 'seeded_v1', value: true });
    }
    const seededV2 = await txGet(db, 'meta', 'seeded_v2');
    if (!seededV2) {
      const existingXmas = await txGetAll(db, 'christmas');
      if (!existingXmas.length) {
        await txClearAndSeed(db, 'christmas', DEFAULT_CHRISTMAS);
      }
      const existingArticles = await txGetAll(db, 'articles');
      if (!existingArticles.length) {
        await txClearAndSeed(db, 'articles', DEFAULT_ARTICLES);
      }
      const existingMedia = await txGet(db, 'meta', 'site_media');
      if (!existingMedia) {
        await txPut(db, 'meta', { key: 'site_media', value: DEFAULT_SITE_MEDIA });
      }
      await txPut(db, 'meta', { key: 'seeded_v2', value: true });
    }
    return db;
  }

  function computePricing(product) {
    const orig = Math.max(0, Number(product.originalPrice) || 0);
    const pct = Math.min(95, Math.max(0, Number(product.discountPercent) || 0));
    let active = Boolean(product.discountActive) && pct > 0;

    if (active) {
      const today = todayISO();
      if (product.discountStart && today < product.discountStart) active = false;
      if (product.discountEnd && today > product.discountEnd) active = false;
    }

    const finalPrice = active ? Math.round(orig * (1 - pct / 100)) : orig;
    return {
      originalPrice: orig,
      finalPrice,
      discountPercent: active ? pct : 0,
      hasDiscount: active && finalPrice < orig
    };
  }

  function getMainImage(product) {
    if (Array.isArray(product.images) && product.images.length) {
      const main = product.images.find((i) => i.isMain) || product.images[0];
      return main;
    }
    return { src: product.image || 'assets/images/cat-keychain.svg', alt: product.name, isMain: true };
  }

  function isCustomerVisible(product) {
    return product.published !== false && product.status !== 'Draft';
  }

  function isAvailableForPurchase(product) {
    return isCustomerVisible(product) && Number(product.stock) > 0 && product.status !== 'Out of Stock';
  }

  function normalizeProduct(raw) {
    const stock = Math.max(0, parseInt(raw.stock, 10) || 0);
    let status = raw.status || 'Active';
    if (stock === 0 && status !== 'Draft') {
      status = 'Out of Stock';
    } else if (stock > 0 && status === 'Out of Stock') {
      status = 'Active';
    }
    const published = status === 'Draft' ? false : raw.published !== false;
    let images = Array.isArray(raw.images) ? raw.images.filter((i) => i && i.src) : [];
    if (images.length && !images.some((i) => i.isMain)) {
      images[0].isMain = true;
    }
    return {
      id: raw.id || 'prod-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      sku: (raw.sku || 'PRD-' + Math.floor(100 + Math.random() * 900)).trim(),
      name: (raw.name || 'Untitled Product').trim(),
      category: raw.category || 'keychains',
      originalPrice: Math.max(0, Number(raw.originalPrice) || 0),
      discountPercent: Math.min(95, Math.max(0, Number(raw.discountPercent) || 0)),
      discountActive: Boolean(raw.discountActive),
      discountStart: raw.discountStart || '',
      discountEnd: raw.discountEnd || '',
      stock,
      status,
      published,
      isBestSeller: Boolean(raw.isBestSeller),
      isFeatured: Boolean(raw.isFeatured),
      shortDesc: (raw.shortDesc || '').trim(),
      details: (raw.details || '').trim(),
      images,
      updatedAt: new Date().toISOString()
    };
  }

  global.TinycoDB = {
    async init() {
      return ensureSeeded();
    },

    async getCategories() {
      const db = await ensureSeeded();
      return txGetAll(db, 'categories');
    },

    async saveCategory(cat) {
      const db = await ensureSeeded();
      const slug = (cat.slug || cat.name || 'category')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const clean = {
        id: cat.id || slug || 'cat-' + Date.now(),
        slug: cat.slug || slug,
        name: (cat.name || 'New Category').trim(),
        subtitle: (cat.subtitle || '').trim(),
        description: (cat.description || '').trim(),
        image: cat.image || 'assets/images/cat-keychain.svg'
      };
      await txPut(db, 'categories', clean);
      notifySync('category_saved');
      return clean;
    },

    async deleteCategory(id) {
      const db = await ensureSeeded();
      await txDelete(db, 'categories', id);
      notifySync('category_deleted');
    },

    async getProducts(options = {}) {
      const db = await ensureSeeded();
      let list = await txGetAll(db, 'products');
      if (options.customerOnly) {
        list = list.filter(isCustomerVisible);
      }
      if (options.category && options.category !== 'all') {
        list = list.filter((p) => p.category === options.category);
      }
      return list;
    },

    async getProductById(id) {
      const db = await ensureSeeded();
      return txGet(db, 'products', id);
    },

    async saveProduct(raw) {
      const db = await ensureSeeded();
      const clean = normalizeProduct(raw);
      await txPut(db, 'products', clean);
      notifySync('product_saved');
      return clean;
    },

    async deleteProduct(id) {
      const db = await ensureSeeded();
      await txDelete(db, 'products', id);
      notifySync('product_deleted');
    },

    async duplicateProduct(id) {
      const db = await ensureSeeded();
      const existing = await txGet(db, 'products', id);
      if (!existing) return null;
      const copy = normalizeProduct({
        ...existing,
        id: 'prod-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        sku: existing.sku + '-COPY',
        name: existing.name + ' (Copy)',
        status: 'Draft',
        published: false,
        images: (existing.images || []).map((img) => ({ ...img, id: 'img-' + Math.random().toString(36).slice(2, 9) }))
      });
      await txPut(db, 'products', copy);
      notifySync('product_duplicated');
      return copy;
    },

    async exportAll() {
      const db = await ensureSeeded();
      const categories = await txGetAll(db, 'categories');
      const products = await txGetAll(db, 'products');
      const christmas = await txGetAll(db, 'christmas');
      const articles = await txGetAll(db, 'articles');
      const mediaRec = await txGet(db, 'meta', 'site_media');
      return {
        exportedAt: new Date().toISOString(),
        categories,
        products,
        christmas,
        articles,
        siteMedia: mediaRec ? mediaRec.value : DEFAULT_SITE_MEDIA
      };
    },

    async importAll(payload) {
      if (!payload || !Array.isArray(payload.products) || !Array.isArray(payload.categories)) {
        throw new Error('Invalid backup JSON format');
      }
      const db = await ensureSeeded();
      await txClearAndSeed(db, 'categories', payload.categories);
      await txClearAndSeed(db, 'products', payload.products.map(normalizeProduct));
      if (Array.isArray(payload.christmas)) {
        await txClearAndSeed(db, 'christmas', payload.christmas);
      }
      if (Array.isArray(payload.articles)) {
        await txClearAndSeed(db, 'articles', payload.articles);
      }
      if (payload.siteMedia) {
        await txPut(db, 'meta', { key: 'site_media', value: payload.siteMedia });
      }
      notifySync('imported');
    },

    async resetToDefault() {
      const db = await ensureSeeded();
      await txClearAndSeed(db, 'categories', DEFAULT_CATEGORIES);
      await txClearAndSeed(db, 'products', DEFAULT_PRODUCTS);
      await txClearAndSeed(db, 'christmas', DEFAULT_CHRISTMAS);
      await txClearAndSeed(db, 'articles', DEFAULT_ARTICLES);
      await txPut(db, 'meta', { key: 'site_media', value: DEFAULT_SITE_MEDIA });
      notifySync('reset');
    },

    // Christmas Edition CRUD
    async getChristmasProducts(options = {}) {
      const db = await ensureSeeded();
      let list = await txGetAll(db, 'christmas');
      list.sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));
      if (options.activeOnly) {
        list = list.filter((item) => item.active !== false);
      }
      return list;
    },

    async saveChristmasProduct(raw) {
      const db = await ensureSeeded();
      const all = await txGetAll(db, 'christmas');
      const clean = {
        id: raw.id || 'xmas-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        name: (raw.name || 'Christmas Item').trim(),
        description: (raw.description || '').trim(),
        price: Math.max(0, Number(raw.price) || 0),
        badge: (raw.badge || 'Coming Soon').trim(),
        image: raw.image || 'assets/images/xmas-tree.svg',
        imageAlt: (raw.imageAlt || raw.name || 'Christmas Edition').trim(),
        order: Math.max(1, parseInt(raw.order, 10) || all.length + 1),
        active: raw.active !== false
      };
      await txPut(db, 'christmas', clean);
      notifySync('christmas_saved');
      return clean;
    },

    async deleteChristmasProduct(id) {
      const db = await ensureSeeded();
      await txDelete(db, 'christmas', id);
      notifySync('christmas_deleted');
    },

    // Article Management CRUD
    async getArticles(options = {}) {
      const db = await ensureSeeded();
      let list = await txGetAll(db, 'articles');
      list.sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));
      if (options.publishedOnly) {
        list = list.filter((a) => a.status === 'Published');
      }
      return list;
    },

    async saveArticle(raw) {
      const db = await ensureSeeded();
      const all = await txGetAll(db, 'articles');
      const clean = {
        id: raw.id || 'art-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        title: (raw.title || 'Untitled Article').trim(),
        categoryLabel: (raw.categoryLabel || 'Article').trim(),
        summary: (raw.summary || '').trim(),
        content: (raw.content || raw.summary || '').trim(),
        image: raw.image || 'assets/images/tinyco-logo.png',
        imageAlt: (raw.imageAlt || raw.title || 'Article Image').trim(),
        order: Math.max(1, parseInt(raw.order, 10) || all.length + 1),
        status: raw.status === 'Draft' ? 'Draft' : 'Published',
        publishedDate: raw.publishedDate || todayISO(),
        ctaLabel: (raw.ctaLabel || 'Lihat Koleksi').trim(),
        ctaUrl: (raw.ctaUrl || '../shop/index.html').trim()
      };
      await txPut(db, 'articles', clean);
      notifySync('article_saved');
      return clean;
    },

    async deleteArticle(id) {
      const db = await ensureSeeded();
      await txDelete(db, 'articles', id);
      notifySync('article_deleted');
    },

    // Website Section Media Management
    async getSiteMedia() {
      const db = await ensureSeeded();
      const rec = await txGet(db, 'meta', 'site_media');
      return { ...DEFAULT_SITE_MEDIA, ...(rec ? rec.value : {}) };
    },

    async saveSiteMediaSlot(slotKey, updates) {
      const db = await ensureSeeded();
      const current = await this.getSiteMedia();
      if (!current[slotKey]) return current;
      current[slotKey] = {
        ...current[slotKey],
        ...updates
      };
      await txPut(db, 'meta', { key: 'site_media', value: current });
      notifySync('site_media_saved');
      return current;
    },

    async resetSiteMediaSlot(slotKey) {
      const db = await ensureSeeded();
      const current = await this.getSiteMedia();
      if (DEFAULT_SITE_MEDIA[slotKey]) {
        current[slotKey] = { ...DEFAULT_SITE_MEDIA[slotKey] };
        await txPut(db, 'meta', { key: 'site_media', value: current });
        notifySync('site_media_reset');
      }
      return current;
    },

    // Authentication & Role-Based Session
    async login(username, password) {
      const db = await ensureSeeded();
      const rec = await txGet(db, 'meta', 'users');
      const users = rec ? rec.value : [];
      const hash = await sha256(password);
      const found = users.find((u) => u.username === username.trim() && u.passwordHash === hash);
      if (!found) return null;
      const session = {
        username: found.username,
        role: found.role,
        displayName: found.displayName,
        loggedInAt: Date.now()
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return session;
    },

    async changePassword(username, newPassword) {
      const db = await ensureSeeded();
      const rec = await txGet(db, 'meta', 'users');
      const users = rec ? rec.value : [];
      const target = users.find((u) => u.username === username);
      if (!target) throw new Error('User not found');
      target.passwordHash = await sha256(newPassword);
      await txPut(db, 'meta', { key: 'users', value: users });
    },

    getSession() {
      try {
        const raw = sessionStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    logout() {
      sessionStorage.removeItem(SESSION_KEY);
    },

    onSync(callback) {
      if (channel) {
        channel.addEventListener('message', (e) => {
          if (e.data && e.data.type === 'DB_UPDATED') callback(e.data);
        });
      }
      window.addEventListener('storage', (e) => {
        if (e.key === SYNC_KEY) callback({ type: 'DB_UPDATED' });
      });
    },

    // Utilities
    computePricing,
    getMainImage,
    isCustomerVisible,
    isAvailableForPurchase,
    todayISO
  };
})(window);
