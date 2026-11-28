const CART_STORAGE_KEY = "catalogue_2027_user_cart_v3";
const SECTION_STORAGE_KEY = "catalogue_2027_active_section_v3";
const FAVICON_SVG_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231d4ed8'/%3E%3Crect x='12' y='16' width='40' height='36' rx='6' fill='%23f8f9fb'/%3E%3Crect x='12' y='16' width='40' height='11' rx='6' fill='%231e293b'/%3E%3Ccircle cx='22' cy='14' r='3.5' fill='%23e2e7f0'/%3E%3Ccircle cx='42' cy='14' r='3.5' fill='%23e2e7f0'/%3E%3Crect x='19' y='33' width='8' height='7' rx='1.5' fill='%231d4ed8'/%3E%3Crect x='30' y='33' width='8' height='7' rx='1.5' fill='%2364748b'/%3E%3Crect x='19' y='43' width='8' height='5' rx='1.5' fill='%2364748b'/%3E%3C/svg%3E";

function ensureConsistentFavicon() {
  let iconLink = document.getElementById("site-favicon");
  if (!iconLink) {
    iconLink = document.createElement("link");
    iconLink.id = "site-favicon";
    iconLink.rel = "icon";
    document.head.appendChild(iconLink);
  }
  iconLink.type = "image/svg+xml";
  iconLink.href = FAVICON_SVG_URI;
}

function setMetaContent(attrName, attrValue, content) {
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function getSectionById(id) {
  return CATALOGUE_SECTIONS.find((s) => s.id === id) || CATALOGUE_SECTIONS[0];
}

function loadInitialSectionId() {
  try {
    const hashSection = window.location.hash.replace(/^#/, "").trim();
    if (hashSection && CATALOGUE_SECTIONS.some((s) => s.id === hashSection)) {
      return hashSection;
    }
    const saved = localStorage.getItem(SECTION_STORAGE_KEY);
    if (saved && CATALOGUE_SECTIONS.some((s) => s.id === saved)) {
      return saved;
    }
  } catch {
    // Fallback to first section
  }
  return CATALOGUE_SECTIONS[0].id;
}

function saveActiveSectionId(sectionId) {
  try {
    localStorage.setItem(SECTION_STORAGE_KEY, sectionId);
    if (window.location.hash !== `#${sectionId}`) {
      history.replaceState(null, "", `#${sectionId}`);
    }
  } catch {
    // Ignore storage error
  }
}

function loadUserCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveUserCart(cartObj) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartObj));
  } catch {
    // Ignore storage error
  }
}

const state = {
  activeSectionId: loadInitialSectionId(),
  searchQuery: "",
  cart: loadUserCart()
};

const els = {
  shopName: document.getElementById("shop-name"),
  shopTagline: document.getElementById("shop-tagline"),
  brandHomeLink: document.getElementById("brand-home-link"),
  desktopNav: document.getElementById("desktop-category-nav"),
  mobileSectionsList: document.getElementById("mobile-sections-list"),
  openSectionsBtn: document.getElementById("open-sections-btn"),
  closeSectionsBtn: document.getElementById("close-sections-btn"),
  sectionsDrawer: document.getElementById("sections-drawer"),
  activeSectionTitle: document.getElementById("active-section-title"),
  activeSectionMeta: document.getElementById("active-section-meta"),
  searchInput: document.getElementById("search-input"),
  clearSearchBtn: document.getElementById("clear-search-btn"),
  grid: document.getElementById("catalogue-grid"),
  cartCount: document.getElementById("cart-count"),
  openCartBtn: document.getElementById("open-cart-btn"),
  closeCartBtn: document.getElementById("close-cart-btn"),
  uiBackdrop: document.getElementById("ui-backdrop"),
  cartPanel: document.getElementById("cart-panel"),
  cartItemsList: document.getElementById("cart-items-list"),
  waOrderForm: document.getElementById("whatsapp-order-form"),
  custName: document.getElementById("cust-name"),
  custPhone: document.getElementById("cust-phone"),
  custAddress: document.getElementById("cust-address"),
  calendarEnquiryBtn: document.getElementById("calendar-enquiry-btn")
};

function syncShareMetadata(section) {
  const baseTitle = SHOP_CONFIG.shareTitle || SHOP_CONFIG.shopName;
  const baseDesc =
    SHOP_CONFIG.shareDescription ||
    "Browse the 2027 Calendar Catalogue by section, search design codes, and order on WhatsApp.";
  const pageTitle = section ? `${section.title} • ${baseTitle}` : baseTitle;
  const descText = section
    ? `${section.title} (${section.size}, Pages ${section.pages}) — ${baseDesc}`
    : baseDesc;

  document.title = pageTitle;
  setMetaContent("name", "description", descText);
  setMetaContent("property", "og:title", pageTitle);
  setMetaContent("property", "og:description", descText);
  setMetaContent("name", "twitter:title", pageTitle);
  setMetaContent("name", "twitter:description", descText);
  ensureConsistentFavicon();
}

function initHeader() {
  els.shopName.textContent = SHOP_CONFIG.shopName;
  els.shopTagline.textContent = SHOP_CONFIG.tagline;
  syncShareMetadata(getSectionById(state.activeSectionId));
}

function selectSection(sectionId, closeDrawer = false) {
  state.activeSectionId = sectionId;
  saveActiveSectionId(sectionId);
  syncShareMetadata(getSectionById(sectionId));
  renderNavigation();
  renderSectionView();
  if (closeDrawer) {
    closeAllDrawers();
  }
}

function renderNavigation() {
  els.desktopNav.innerHTML = "";
  els.mobileSectionsList.innerHTML = "";

  CATALOGUE_SECTIONS.forEach((sec) => {
    const isActive = state.activeSectionId === sec.id;

    const deskBtn = document.createElement("button");
    deskBtn.type = "button";
    deskBtn.className = `nav-tab ${isActive ? "active" : ""}`;
    deskBtn.textContent = sec.title;
    deskBtn.addEventListener("click", () => selectSection(sec.id, false));
    els.desktopNav.appendChild(deskBtn);

    const mobBtn = document.createElement("button");
    mobBtn.type = "button";
    mobBtn.className = `mobile-section-item ${isActive ? "active" : ""}`;
    mobBtn.innerHTML = `
      <span>${sec.title}</span>
      <span class="mobile-section-meta">${sec.size}</span>
    `;
    mobBtn.addEventListener("click", () => selectSection(sec.id, true));
    els.mobileSectionsList.appendChild(mobBtn);
  });
}

function getVisibleItems() {
  const q = state.searchQuery.trim().toLowerCase();
  return CATALOGUE_ITEMS.filter((item) => {
    const matchesSection = q ? true : item.sectionId === state.activeSectionId;
    const sec = getSectionById(item.sectionId);
    const matchesSearch =
      !q ||
      item.code.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      sec.title.toLowerCase().includes(q);
    return matchesSection && matchesSearch;
  });
}

function changeItemQty(code, delta) {
  const item = CATALOGUE_ITEMS.find((x) => x.code === code);
  if (!item) return;

  const sec = getSectionById(item.sectionId);
  const currentQty = state.cart[code]?.qty || 0;
  const nextQty = currentQty + delta;

  if (nextQty <= 0) {
    delete state.cart[code];
  } else {
    state.cart[code] = {
      code: item.code,
      name: item.name,
      sectionTitle: sec.title,
      image: item.image || "",
      qty: nextQty
    };
  }

  saveUserCart(state.cart);
  updateCartCounter();
  renderSectionView();
  renderCartItems();
}

function updateCartCounter() {
  const total = Object.values(state.cart).reduce((sum, entry) => sum + entry.qty, 0);
  els.cartCount.textContent = total;
}

function buildStepper(code, qty) {
  const box = document.createElement("div");
  box.className = "stepper-control";
  box.innerHTML = `
    <button type="button" class="minus-btn" aria-label="Decrease quantity">−</button>
    <span>${qty} in Cart</span>
    <button type="button" class="plus-btn" aria-label="Increase quantity">+</button>
  `;
  box.querySelector(".minus-btn").addEventListener("click", () => changeItemQty(code, -1));
  box.querySelector(".plus-btn").addEventListener("click", () => changeItemQty(code, 1));
  return box;
}

function renderSectionView() {
  const currentSec = getSectionById(state.activeSectionId);
  const q = state.searchQuery.trim();
  const items = getVisibleItems();

  els.activeSectionTitle.textContent = q ? `Search Results for "${q}"` : currentSec.title;
  els.activeSectionMeta.textContent = q
    ? `${items.length} design(s) found`
    : `Size: ${currentSec.size} • Pages: ${currentSec.pages} • ${items.length} design(s)`;

  els.grid.innerHTML = "";

  if (items.length === 0) {
    els.grid.innerHTML = `<div class="empty-msg">Designs added soon.</div>`;
    return;
  }

  items.forEach((item) => {
    const sec = getSectionById(item.sectionId);
    const qty = state.cart[item.code]?.qty || 0;
    const hasImage = Boolean(item.image && item.image.trim());
    const imgSrc = hasImage ? item.image.trim() : "";

    const card = document.createElement("article");
    card.className = "design-card";
    card.innerHTML = `
      <div>
        <div class="photo-box ${hasImage ? "has-image" : ""}">
          ${hasImage ? `<img src="${imgSrc}" alt="${item.name}" loading="lazy" />` : ""}
          <div class="img-placeholder-label">
            <span>images</span>
            <small>${item.code}</small>
          </div>
        </div>
        <div class="card-info">
          <div class="card-code-title">#${item.code} — ${item.name}</div>
          <div class="card-sub">${sec.title} • ${sec.size}</div>
        </div>
      </div>
      <div class="card-footer"></div>
    `;

    const footer = card.querySelector(".card-footer");
    if (qty === 0) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "add-to-cart-btn";
      btn.textContent = "Add to Cart";
      btn.addEventListener("click", () => changeItemQty(item.code, 1));
      footer.appendChild(btn);
    } else {
      footer.appendChild(buildStepper(item.code, qty));
    }

    els.grid.appendChild(card);
  });
}

function renderCartItems() {
  const entries = Object.values(state.cart);
  els.cartItemsList.innerHTML = "";

  if (entries.length === 0) {
    els.cartItemsList.innerHTML = `<div class="empty-msg">Your cart is empty. Click "Add to Cart" on any design.</div>`;
    return;
  }

  entries.forEach((entry) => {
    const hasImage = Boolean(entry.image && entry.image.trim());
    const row = document.createElement("div");
    row.className = "cart-row";
    row.innerHTML = `
      <div class="cart-row-left">
        <div class="cart-thumb-box ${hasImage ? "has-image" : ""}">
          ${hasImage ? `<img src="${entry.image.trim()}" alt="${entry.name}" />` : ""}
          <span class="cart-thumb-label">images<br/>${entry.code}</span>
        </div>
        <div class="cart-row-info">
          <div class="cart-row-title">#${entry.code} — ${entry.name}</div>
          <div class="cart-row-sub">${entry.sectionTitle}</div>
        </div>
      </div>
    `;
    row.appendChild(buildStepper(entry.code, entry.qty));
    els.cartItemsList.appendChild(row);
  });
}

function closeAllDrawers() {
  els.uiBackdrop.hidden = true;
  els.cartPanel.hidden = true;
  els.sectionsDrawer.hidden = true;
}

function openCartPanel() {
  els.sectionsDrawer.hidden = true;
  renderCartItems();
  els.uiBackdrop.hidden = false;
  els.cartPanel.hidden = false;
}

function openSectionsDrawer() {
  els.cartPanel.hidden = true;
  renderNavigation();
  els.uiBackdrop.hidden = false;
  els.sectionsDrawer.hidden = false;
}

function openWhatsApp(text) {
  const phone = SHOP_CONFIG.whatsappNumber.replace(/\D/g, "");
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

els.brandHomeLink.addEventListener("click", (e) => {
  e.preventDefault();
  state.searchQuery = "";
  els.searchInput.value = "";
  selectSection(CATALOGUE_SECTIONS[0].id, true);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

els.waOrderForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const entries = Object.values(state.cart);
  if (entries.length === 0) {
    alert("Please add at least one design to the cart first.");
    return;
  }

  const name = els.custName.value.trim();
  const mobile = els.custPhone.value.trim();
  const address = els.custAddress.value.trim();

  if (!name || !mobile || !address) {
    alert("Please enter Name, Mobile Number, and Address.");
    return;
  }

  const itemLines = entries.map(
    (entry, i) => `${i + 1}. Code ${entry.code} (${entry.name}) | ${entry.sectionTitle} | Qty: ${entry.qty}`
  );

  const msg = [
    `Hello ${SHOP_CONFIG.shopName}, Catalogue Order / Enquiry:`,
    "",
    `Name: ${name}`,
    `Mobile: ${mobile}`,
    `Address: ${address}`,
    "",
    "Selected Designs:",
    ...itemLines
  ].join("\n");

  openWhatsApp(msg);
});

els.calendarEnquiryBtn.addEventListener("click", () => {
  const msg = `Hello ${SHOP_CONFIG.shopName}, I would like to enquire about Calendars, Wedding Cards, Digital Invites, or Bulk Orders.`;
  openWhatsApp(msg);
});

els.searchInput.addEventListener("input", (e) => {
  state.searchQuery = e.target.value;
  renderSectionView();
});

els.clearSearchBtn.addEventListener("click", () => {
  state.searchQuery = "";
  els.searchInput.value = "";
  renderSectionView();
});

els.openCartBtn.addEventListener("click", openCartPanel);
els.closeCartBtn.addEventListener("click", closeAllDrawers);
els.openSectionsBtn.addEventListener("click", openSectionsDrawer);
els.closeSectionsBtn.addEventListener("click", closeAllDrawers);
els.uiBackdrop.addEventListener("click", closeAllDrawers);

initHeader();
renderNavigation();
renderSectionView();
updateCartCounter();