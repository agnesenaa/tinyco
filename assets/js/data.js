/**
 * Tinyco E-Commerce & PWA Data Store
 * Semua harga dalam Rupiah (IDR) dengan fitur harga coret / diskon.
 */

window.TINYCO_CONFIG = {
  brandName: 'Tinyco',
  tagline: 'Handmade Kawat Bulu Accessories',
  // Nomor WhatsApp resmi Tinyco (format 628xxx tanpa + atau spasi)
  whatsappNumber: '6285877851090',
  instagramHandle: '@agnesenaa_',
  instagramUrl: 'https://www.instagram.com/agnesenaa_/',
  address: 'Jl. Sidomukti Utara 2, Solo, Jawa Tengah',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Jl.+Sidomukti+Utara+2,+Solo'
};

window.TINYCO_CATEGORIES = [
  {
    id: 'keychains',
    name: 'Keychain',
    subtitle: 'Gantungan Kunci',
    slug: 'keychains',
    image: 'assets/images/cat-keychain.svg',
    description: 'Gantungan kunci kawat bulu mungil bertema bunga, pita, dan karakter lucu untuk tas & kunci.'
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

window.TINYCO_PRODUCTS = [
  // KEYCHAINS
  {
    id: 'kc-tulip-blush',
    name: 'Blush Tulip Keychain',
    category: 'keychains',
    categoryLabel: 'Keychain',
    originalPrice: 28000,
    price: 19000,
    isBestSeller: true,
    image: 'assets/images/cat-keychain.svg',
    shortDesc: 'Gantungan kunci tulip kawat bulu warna blush & burgundy dengan pengait silver.',
    details: 'Dibuat dengan tangan menggunakan kawat bulu premium yang lembut dan padat. Cocok untuk gantungan tas sekolah, pouch, atau kunci motor.'
  },
  {
    id: 'kc-bear-berry',
    name: 'Berry Teddy Keychain',
    category: 'keychains',
    categoryLabel: 'Keychain',
    originalPrice: 35000,
    price: 25000,
    isBestSeller: false,
    image: 'assets/images/cat-keychain.svg',
    shortDesc: 'Gantungan kunci beruang mini berpadu pita pink dan mutiara sintetis.',
    details: 'Karakter teddy bear mungil hasil lilitan kawat bulu halus, lengkap dengan lonceng mini dan ring gantungan anti karat.'
  },
  {
    id: 'kc-daisy-sky',
    name: 'Sky Daisy Bag Charm',
    category: 'keychains',
    categoryLabel: 'Keychain',
    originalPrice: 25000,
    price: 17500,
    isBestSeller: false,
    image: 'assets/images/cat-keychain.svg',
    shortDesc: 'Bag charm bunga aster biru denim & cream yang ringan dan menggemaskan.',
    details: 'Paduan warna dusty rose #D88C9A dan blush #F2D7DB yang manis untuk melengkapi tampilan totebag harianmu.'
  },

  // MIRROR
  {
    id: 'mr-daisy-frame',
    name: 'Pastel Daisy Pocket Mirror',
    category: 'mirror',
    categoryLabel: 'Mirror',
    originalPrice: 55000,
    price: 39000,
    isBestSeller: true,
    image: 'assets/images/cat-mirror.svg',
    shortDesc: 'Cermin saku bulat berbingkai bunga aster kawat bulu pastel & mutiara.',
    details: 'Diameter 7.5 cm, praktis masuk pouch makeup. Bingkai dirangkai rapi dengan kawat bulu sehingga terasa empuk di tangan.'
  },
  {
    id: 'mr-tulip-oval',
    name: 'Burgundy Tulip Desk Mirror',
    category: 'mirror',
    categoryLabel: 'Mirror',
    originalPrice: 85000,
    price: 65000,
    isBestSeller: false,
    image: 'assets/images/cat-mirror.svg',
    shortDesc: 'Cermin meja estetik dengan dekorasi tulip burgundy dan pita blush.',
    details: 'Cocok sebagai cermin rias meja belajar atau kamar bergaya minimalis pastel. Bisa request kombinasi warna.'
  },

  // BROS
  {
    id: 'br-ribbon-maroon',
    name: 'Maroon Bow Hijab Bros',
    category: 'bros',
    categoryLabel: 'Bros',
    originalPrice: 24000,
    price: 16000,
    isBestSeller: true,
    image: 'assets/images/cat-bros.svg',
    shortDesc: 'Bros pita burgundy kawat bulu beraksen mutiara di bagian tengah.',
    details: 'Ringan sehingga tidak menarik kain hijab, dilengkapi peniti pengaman tajam yang aman untuk bahan voal maupun satin.'
  },
  {
    id: 'br-blossom-pin',
    name: 'Blossom Petal Brooch',
    category: 'bros',
    categoryLabel: 'Bros',
    originalPrice: 26000,
    price: 18500,
    isBestSeller: false,
    image: 'assets/images/cat-bros.svg',
    shortDesc: 'Bros bunga 5 kelopak warna peach & pink lembut untuk outer atau blazer.',
    details: 'Memberikan aksen handmade hangat pada pakaian polos maupun tas kanvas.'
  },

  // CLAWCLIP
  {
    id: 'cc-daisy-jumbo',
    name: 'Fluffy Daisy Clawclip',
    category: 'clawclip',
    categoryLabel: 'Clawclip',
    originalPrice: 48000,
    price: 34000,
    isBestSeller: true,
    image: 'assets/images/cat-clawclip.svg',
    shortDesc: 'Jedai rambut besar 11 cm dengan dua bunga daisy kawat bulu pastel.',
    details: 'Cengkeraman jedai kuat untuk rambut tebal maupun tipis, berpadu ornamen bunga handmade yang eye-catching.'
  },
  {
    id: 'cc-tulip-navy',
    name: 'Denim Tulip Hair Claw',
    category: 'clawclip',
    categoryLabel: 'Clawclip',
    originalPrice: 45000,
    price: 32000,
    isBestSeller: false,
    image: 'assets/images/cat-clawclip.svg',
    shortDesc: 'Jepit rambut jedai nuansa rich burgundy #5A0F1A dan blush lembut.',
    details: 'Nyaman dipakai seharian, tidak mudah patah, dan memberikan kesan playful-minimalis.'
  },

  // HAIRCLIP
  {
    id: 'hc-twin-tulip',
    name: 'Twin Tulip Snap Hairclip',
    category: 'hairclip',
    categoryLabel: 'Hairclip',
    originalPrice: 22000,
    price: 15000,
    isBestSeller: true,
    image: 'assets/images/cat-hairclip.svg',
    shortDesc: 'Sepasang jepitan rambut mini motif tulip blush & burgundy.',
    details: 'Isi 2 pcs jepitan anti-slip yang lembut di rambut anak-anak maupun dewasa.'
  },
  {
    id: 'hc-coquette-bow',
    name: 'Coquette Ribbon Hairclip',
    category: 'hairclip',
    categoryLabel: 'Hairclip',
    originalPrice: 25000,
    price: 18000,
    isBestSeller: false,
    image: 'assets/images/cat-hairclip.svg',
    shortDesc: 'Jepitan pita mungil dari kawat bulu pastel dengan warna manis.',
    details: 'Cocok untuk gaya rambut half-up atau poni samping agar terlihat rapi dan manis.'
  },

  // HAIRBAND
  {
    id: 'hb-garden-pastel',
    name: 'Pastel Garden Hairband',
    category: 'hairband',
    categoryLabel: 'Hairband',
    originalPrice: 52000,
    price: 38000,
    isBestSeller: true,
    image: 'assets/images/cat-hairband.svg',
    shortDesc: 'Bando empuk berlapis kawat bulu dengan rangkaian bunga kecil warna-warni.',
    details: 'Rangka bando lentur tidak menekan belakang telinga, nyaman dipakai untuk skincare routine maupun hangout.'
  },
  {
    id: 'hb-berry-bloom',
    name: 'Berry Bloom Bando',
    category: 'hairband',
    categoryLabel: 'Hairband',
    originalPrice: 49000,
    price: 35000,
    isBestSeller: false,
    image: 'assets/images/cat-hairband.svg',
    shortDesc: 'Bando bunga burgundy & cream yang elegan untuk foto atau pesta kecil.',
    details: 'Handcrafted dengan detail daun mini dan bunga mekar yang rapi.'
  },

  // BOUQUET
  {
    id: 'bq-mini-tulip',
    name: 'Everlasting Mini Tulip Bouquet',
    category: 'bouquet',
    categoryLabel: 'Bouquet',
    originalPrice: 95000,
    price: 72000,
    isBestSeller: true,
    image: 'assets/images/cat-bouquet.svg',
    shortDesc: 'Buket 5 tangkai tulip kawat bulu plus baby’s breath dengan wrapping minimalis.',
    details: 'Tahan selamanya tanpa layu! Sudah termasuk kartu ucapan gratis (bisa tulis pesan saat checkout atau custom).'
  },
  {
    id: 'bq-pastel-dream',
    name: 'Pastel Dream Mixed Bouquet',
    category: 'bouquet',
    categoryLabel: 'Bouquet',
    originalPrice: 135000,
    price: 99000,
    isBestSeller: false,
    image: 'assets/images/cat-bouquet.svg',
    shortDesc: 'Buket kombinasi tulip, daisy, dan pita satin bernuansa pink, cream & biru.',
    details: 'Hadiah istimewa untuk wisuda, ulang tahun, anniversary, atau hiasan meja kerja.'
  }
];

window.TINYCO_CHRISTMAS = [
  {
    title: 'Mini Fuzzy Christmas Tree',
    badge: 'Coming Soon',
    image: 'assets/images/xmas-tree.svg',
    desc: 'Pohon Natal meja mungil dari lilitan kawat bulu sage green, mutiara mini, dan bintang di puncak.'
  },
  {
    title: 'Festive Reindeer & Holly Hairband',
    badge: 'Coming Soon',
    image: 'assets/images/xmas-hairband.svg',
    desc: 'Bando bertema Natal dengan tanduk rusa mungil, daun holly sage, dan pita blush yang empuk.'
  },
  {
    title: 'Candy Cane & Pine Hairclips',
    badge: 'Coming Soon',
    image: 'assets/images/xmas-hairclip.svg',
    desc: 'Set jepitan rambut kawat bulu edisi Natal berbentuk permen tongkat dan pohon pinus mini.'
  },
  {
    title: 'Holly Wreath Pearl Bros',
    badge: 'Coming Soon',
    image: 'assets/images/xmas-wreath-bros.svg',
    desc: 'Bros karangan bunga Natal kawat bulu sage green berhias mutiara dan pita blush lembut.'
  },
  {
    title: 'Snowflake & Berry Keychain',
    badge: 'Coming Soon',
    image: 'assets/images/xmas-snowflake-keychain.svg',
    desc: 'Gantungan kunci kepingan salju blush pink dengan aksen mutiara dan daun Natal.'
  }
];

window.TINYCO_DIY_TIPS = [
  {
    title: 'Material Kawat Bulu Grade A',
    icon: 'bi-stars',
    text: 'Kami memilih chenille stem berbulu rapat dan kawat inti lentur agar bentuk kelopak kokoh, lembut disentuh, dan tidak mudah rontok.'
  },
  {
    title: '100% Handmade dari Solo',
    icon: 'bi-heart',
    text: 'Setiap kelopak bunga, lilitan tangkai, dan pemasangan mutiara dikerjakan manual penuh ketelitian sehingga setiap karya terasa personal.'
  },
  {
    title: 'Inspirasi Mix & Match DIY',
    icon: 'bi-palette',
    text: 'Padukan Hairclip tulip dengan Pastel Daisy Mirror atau hadiahkan Mini Bouquet bersama Keychain warna senada untuk gift box DIY.'
  }
];
