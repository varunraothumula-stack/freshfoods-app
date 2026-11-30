/**
 * FRESHFOOD - Indian Farm-to-Customer AgriTech Marketplace
 * Pure Vanilla JavaScript Client Application
 */

(function () {
  'use strict';

  // Application State
  const state = {
    products: [],
    farmerProducts: [],
    featuredProducts: [],
    cart: JSON.parse(localStorage.getItem('naturefoods_cart') || '[]'),
    activeCategory: 'All', // 'All', 'Fruits', 'Vegetables'
    searchQuery: '',
    sortOption: 'default',
    currentUser: null,
    currentRole: null, // Verified from server /api/auth/me ONLY
    adminEnabled: false,
    selectedAuthRole: null,
    authMode: 'login',
    currentLang: localStorage.getItem('naturefoods_lang') || 'en', // 'en', 'hi', 'pa', 'mr'
    editingProductId: null,
    stats: null,
    farmerProfile: null,
    orders: [],
    mandiData: null,
    weatherData: null,
    activeFarmerTab: 'tab-inventory'
  };

  // DOM Elements Cache
  const DOM = {
    // Auth Landing & Shell
    authLandingView: document.getElementById('authLandingView'),
    appMainShell: document.getElementById('appMainShell'),
    authRoleChooserHeader: document.getElementById('authRoleChooserHeader'),
    authRoleGrid: document.getElementById('authRoleGrid'),
    authFormPanel: document.getElementById('authFormPanel'),
    chooseRoleFarmerBtn: document.getElementById('chooseRoleFarmerBtn'),
    chooseRoleBuyerBtn: document.getElementById('chooseRoleBuyerBtn'),
    backToRolesBtn: document.getElementById('backToRolesBtn'),
    authSelectedRoleBadge: document.getElementById('authSelectedRoleBadge'),
    authPanelHeading: document.getElementById('authPanelHeading'),
    authModeTabs: document.getElementById('authModeTabs'),
    authTabLogin: document.getElementById('authTabLogin'),
    authTabRegister: document.getElementById('authTabRegister'),
    authAlertBox: document.getElementById('authAlertBox'),
    authLoginForm: document.getElementById('authLoginForm'),
    loginIdentifierLabel: document.getElementById('loginIdentifierLabel'),
    loginIdentifier: document.getElementById('loginIdentifier'),
    loginPassword: document.getElementById('loginPassword'),
    forgotPasswordBtn: document.getElementById('forgotPasswordBtn'),
    buyerRegisterForm: document.getElementById('buyerRegisterForm'),
    farmerRegisterForm: document.getElementById('farmerRegisterForm'),

    // Navigation & Announcements
    navbar: document.getElementById('navbar'),
    navMenu: document.getElementById('navMenu'),
    hamburgerBtn: document.getElementById('hamburgerBtn'),
    globalSearchInput: document.getElementById('globalSearchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    langSelector: document.getElementById('langSelector'),
    welcomeLangSelector: document.getElementById('welcomeLangSelector'),
    currentRoleBadge: document.getElementById('currentRoleBadge'),
    switchRoleHeaderBtn: document.getElementById('switchRoleHeaderBtn'),
    roleButtonLabel: document.getElementById('roleButtonLabel'),
    marketplaceNav: document.getElementById('marketplaceNav'),
    farmerPortalNav: document.getElementById('farmerPortalNav'),
    buyerOrdersNav: document.getElementById('buyerOrdersNav'),
    adminPortalNav: document.getElementById('adminPortalNav'),
    navSearchBox: document.querySelector('.nav-search-box'),
    marketplaceSection: document.getElementById('products'),

    // Hero & Marketplace
    exploreProductsBtn: document.getElementById('exploreProductsBtn'),
    heroFarmerActionBtn: document.getElementById('heroFarmerActionBtn'),
    statProductsCount: document.getElementById('statProductsCount'),
    statFarmersCount: document.getElementById('statFarmersCount'),
    categoryTabs: document.getElementById('categoryTabs'),
    sortSelector: document.getElementById('sortSelector'),
    visibleCount: document.getElementById('visibleCount'),
    allProductsGrid: document.getElementById('allProductsGrid'),

    // Sections
    farmerSection: document.getElementById('farmer-section'),
    farmerPendingBanner: document.getElementById('farmerPendingBanner'),
    adminSection: document.getElementById('admin-section'),
    adminStatProducts: document.getElementById('adminStatProducts'),
    adminStatFarmers: document.getElementById('adminStatFarmers'),
    adminStatOrders: document.getElementById('adminStatOrders'),
    adminStatRevenue: document.getElementById('adminStatRevenue'),
    buyerOrdersSection: document.getElementById('my-orders'),
    buyerOrdersList: document.getElementById('buyerOrdersList'),
    refreshBuyerOrdersBtn: document.getElementById('refreshBuyerOrdersBtn'),

    // Farmer Dashboard Tabs
    farmerStatTotalProducts: document.getElementById('farmerStatTotalProducts'),
    farmerStatTotalInventory: document.getElementById('farmerStatTotalInventory'),
    farmerStatOrdersCount: document.getElementById('farmerStatOrdersCount'),
    farmerStatSalesRevenue: document.getElementById('farmerStatSalesRevenue'),
    farmerInventoryTable: document.getElementById('farmerInventoryTable'),
    farmerTableBody: document.getElementById('farmerTableBody'),
    refreshFarmerProductsBtn: document.getElementById('refreshFarmerProductsBtn'),
    openAddProductModalBtn: document.getElementById('openAddProductModalBtn'),
    farmerOrdersTableContainer: document.getElementById('farmerOrdersTableContainer'),
    refreshFarmerOrdersBtn: document.getElementById('refreshFarmerOrdersBtn'),

    // Weather Module
    weatherLocationInput: document.getElementById('weatherLocationInput'),
    getWeatherBtn: document.getElementById('getWeatherBtn'),
    detectLocationBtn: document.getElementById('detectLocationBtn'),
    weatherContentArea: document.getElementById('weatherContentArea'),

    // Mandi Module
    mandiPriceTableBody: document.getElementById('mandiPriceTableBody'),
    mandiNoticeText: document.getElementById('mandiNoticeText'),

    // Farmer Profile Form
    farmerProfileForm: document.getElementById('farmerProfileForm'),
    profFarmerName: document.getElementById('profFarmerName'),
    profFarmName: document.getElementById('profFarmName'),
    profVillage: document.getElementById('profVillage'),
    profCity: document.getElementById('profCity'),
    profState: document.getElementById('profState'),
    profPin: document.getElementById('profPin'),
    profContact: document.getElementById('profContact'),
    profEmail: document.getElementById('profEmail'),
    profLocation: document.getElementById('profLocation'),

    // Add / Edit Product Modal
    farmerProductModal: document.getElementById('farmerProductModal'),
    farmerProductForm: document.getElementById('farmerProductForm'),
    farmerModalTitle: document.getElementById('farmerModalTitle'),
    saveBtnText: document.getElementById('saveBtnText'),
    editProductId: document.getElementById('editProductId'),
    closeFarmerModalBtn: document.getElementById('closeFarmerModalBtn'),
    cancelFarmerModalBtn: document.getElementById('cancelFarmerModalBtn'),
    imagePresets: document.getElementById('imagePresets'),
    prodName: document.getElementById('prodName'),
    prodCategory: document.getElementById('prodCategory'),
    prodPrice: document.getElementById('prodPrice'),
    prodUnit: document.getElementById('prodUnit'),
    prodQuantity: document.getElementById('prodQuantity'),
    prodHarvestDate: document.getElementById('prodHarvestDate'),
    prodLocation: document.getElementById('prodLocation'),
    prodImage: document.getElementById('prodImage'),
    prodDescription: document.getElementById('prodDescription'),
    prodFeatured: document.getElementById('prodFeatured'),

    // Cart Elements
    openCartBtn: document.getElementById('openCartBtn'),
    closeCartBtn: document.getElementById('closeCartBtn'),
    cartDrawer: document.getElementById('cartDrawer'),
    cartBackdrop: document.getElementById('cartBackdrop'),
    cartCountBadge: document.getElementById('cartCountBadge'),
    cartDrawerBadge: document.getElementById('cartDrawerBadge'),
    cartItemsContainer: document.getElementById('cartItemsContainer'),
    cartSubtotal: document.getElementById('cartSubtotal'),
    cartDeliveryFee: document.getElementById('cartDeliveryFee'),
    cartTotal: document.getElementById('cartTotal'),
    deliveryBarFill: document.getElementById('deliveryBarFill'),
    deliveryText: document.getElementById('deliveryText'),
    proceedCheckoutBtn: document.getElementById('proceedCheckoutBtn'),
    clearCartBtn: document.getElementById('clearCartBtn'),

    // Checkout Modal
    checkoutModal: document.getElementById('checkoutModal'),
    closeCheckoutModalBtn: document.getElementById('closeCheckoutModalBtn'),
    cancelCheckoutBtn: document.getElementById('cancelCheckoutBtn'),
    checkoutForm: document.getElementById('checkoutForm'),
    checkoutSummaryTotal: document.getElementById('checkoutSummaryTotal'),
    checkoutItemsPreview: document.getElementById('checkoutItemsPreview'),

    // Product Detail & Success Modals
    productDetailModal: document.getElementById('productDetailModal'),
    closeDetailModalBtn: document.getElementById('closeDetailModalBtn'),
    productDetailContent: document.getElementById('productDetailContent'),
    orderSuccessModal: document.getElementById('orderSuccessModal'),
    closeSuccessModalBtn: document.getElementById('closeSuccessModalBtn'),
    confirmedOrderId: document.getElementById('confirmedOrderId'),

    toastContainer: document.getElementById('toastContainer')
  };

  // ==========================================================================
  // INITIALIZATION (SERVER SESSION FIRST)
  // ==========================================================================
  let deferredInstallPrompt = null;

  function setupPWA() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service Worker registration skipped:', err);
      });
    }

    const installBtn = document.getElementById('installAppBtn');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.style.display = 'inline-flex';
    });

    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        installBtn.style.display = 'none';
      });
    }

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (installBtn) installBtn.style.display = 'none';
      showToast('FRESHFOOD App installed!', 'success');
    });
  }

  async function init() {
    setupPWA();
    setupEventListeners();
    setLanguage(state.currentLang, false);

    // Never trust localStorage for authentication; always verify session with backend
    localStorage.removeItem('naturefoods_role');

    try {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      const json = await res.json();
      state.adminEnabled = Boolean(json.adminEnabled);

      if (res.ok && json.authenticated && json.user) {
        await onAuthenticated(json.user, false);
      } else {
        showAuthLanding();
      }
    } catch (err) {
      console.error('Auth session check failed:', err);
      showAuthLanding();
    }
  }

  function showAuthLanding() {
    state.currentUser = null;
    state.currentRole = null;
    state.products = [];
    state.farmerProducts = [];
    state.orders = [];
    state.farmerProfile = null;
    document.body.classList.remove('role-farmer', 'role-buyer', 'role-admin');
    if (DOM.farmerTableBody) DOM.farmerTableBody.innerHTML = '';
    if (DOM.farmerOrdersTableContainer) DOM.farmerOrdersTableContainer.innerHTML = '';
    if (DOM.buyerOrdersList) DOM.buyerOrdersList.innerHTML = '';
    if (DOM.authLandingView) DOM.authLandingView.style.display = 'flex';
    if (DOM.appMainShell) DOM.appMainShell.style.display = 'none';
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    backToRoleChooser();
  }

  async function onAuthenticated(user, notify = true) {
    state.currentUser = user;
    state.currentRole = user.role;

    if (DOM.authLandingView) DOM.authLandingView.style.display = 'none';
    if (DOM.appMainShell) DOM.appMainShell.style.display = 'block';

    applyRole(user.role, notify);

    if (user.role === 'Buyer') {
      renderCart();
      await loadProducts();
    } else if (user.role === 'Farmer') {
      await loadFarmerProducts();
      await loadFarmerProfile();
      const defaultCity = (state.farmerProfile && state.farmerProfile.city) ? state.farmerProfile.city : (user.city || 'Pune');
      fetchWeather(defaultCity);
    } else if (user.role === 'Admin') {
      await loadProducts();
    }

    await loadStats();
    await loadMarketPrices();
    await loadOrders();
  }

  // ==========================================================================
  // LOGIN-FIRST AUTHENTICATION UI LOGIC
  // ==========================================================================
  function showAuthAlert(message, type = 'error') {
    if (!DOM.authAlertBox) return;
    DOM.authAlertBox.textContent = message;
    DOM.authAlertBox.className = `auth-alert-box ${type}`;
    DOM.authAlertBox.style.display = 'block';
  }

  function clearAuthAlert() {
    if (!DOM.authAlertBox) return;
    DOM.authAlertBox.style.display = 'none';
    DOM.authAlertBox.textContent = '';
  }

  function selectAuthRole(role) {
    if (role !== 'Farmer' && role !== 'Buyer') return;
    state.selectedAuthRole = role;
    clearAuthAlert();

    if (DOM.authRoleChooserHeader) DOM.authRoleChooserHeader.style.display = 'none';
    if (DOM.authRoleGrid) DOM.authRoleGrid.style.display = 'none';
    if (DOM.authFormPanel) DOM.authFormPanel.style.display = 'block';

    if (DOM.authSelectedRoleBadge) {
      DOM.authSelectedRoleBadge.textContent = role === 'Farmer' ? '👨‍🌾 Farmer' : '🛒 Buyer';
    }
    if (DOM.authModeTabs) DOM.authModeTabs.style.display = 'grid';
    if (DOM.authTabLogin) {
      DOM.authTabLogin.textContent = role === 'Farmer' ? 'Farmer Login' : 'Buyer Login';
    }
    if (DOM.authTabRegister) {
      DOM.authTabRegister.textContent = role === 'Farmer' ? 'Create Farmer Account' : 'Create Buyer Account';
    }
    if (DOM.loginIdentifierLabel) DOM.loginIdentifierLabel.textContent = t('authEmailOrMobile', 'Email or Mobile Number *');
    if (DOM.loginIdentifier) DOM.loginIdentifier.placeholder = 'e.g., ananya@example.com or 9823012345';
    switchAuthTab('login');
  }

  function backToRoleChooser() {
    state.selectedAuthRole = null;
    clearAuthAlert();
    if (DOM.authRoleChooserHeader) DOM.authRoleChooserHeader.style.display = 'block';
    if (DOM.authRoleGrid) DOM.authRoleGrid.style.display = 'grid';
    if (DOM.authFormPanel) DOM.authFormPanel.style.display = 'none';
  }

  function switchAuthTab(mode) {
    state.authMode = mode;
    clearAuthAlert();

    if (DOM.authPanelHeading) {
      const roleName = state.selectedAuthRole === 'Farmer' ? 'Farmer' : 'Buyer';
      DOM.authPanelHeading.textContent = mode === 'login' ? `${roleName} Login` : `Create ${roleName} Account`;
    }

    if (DOM.authTabLogin) DOM.authTabLogin.classList.toggle('active', mode === 'login');
    if (DOM.authTabRegister) DOM.authTabRegister.classList.toggle('active', mode === 'register');

    if (DOM.authLoginForm) DOM.authLoginForm.style.display = mode === 'login' ? 'block' : 'none';
    if (DOM.buyerRegisterForm) DOM.buyerRegisterForm.style.display = (mode === 'register' && state.selectedAuthRole === 'Buyer') ? 'block' : 'none';
    if (DOM.farmerRegisterForm) DOM.farmerRegisterForm.style.display = (mode === 'register' && state.selectedAuthRole === 'Farmer') ? 'block' : 'none';
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    clearAuthAlert();

    const identifier = DOM.loginIdentifier ? DOM.loginIdentifier.value.trim() : '';
    const password = DOM.loginPassword ? DOM.loginPassword.value : '';
    if (!identifier || !password) {
      showAuthAlert('Please enter your username/email and password.', 'error');
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          role: state.selectedAuthRole,
          identifier,
          password
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showAuthAlert(json.error || 'Login failed. Please check your credentials.', 'error');
        return;
      }

      if (DOM.authLoginForm) DOM.authLoginForm.reset();
      showToast(json.message || 'Logged in successfully!', 'success');
      await onAuthenticated(json.user, false);
    } catch (err) {
      showAuthAlert('Network error while connecting to server.', 'error');
    }
  }

  async function handleBuyerRegisterSubmit(e) {
    e.preventDefault();
    clearAuthAlert();

    const payload = {
      role: 'Buyer',
      fullName: document.getElementById('buyerRegName').value.trim(),
      email: document.getElementById('buyerRegEmail').value.trim(),
      mobile: document.getElementById('buyerRegMobile').value.trim(),
      password: document.getElementById('buyerRegPassword').value
    };

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showAuthAlert(json.error || 'Registration failed.', 'error');
        return;
      }

      if (DOM.buyerRegisterForm) DOM.buyerRegisterForm.reset();
      showToast(json.message || 'Buyer account created!', 'success');
      await onAuthenticated(json.user, false);
    } catch (err) {
      showAuthAlert('Network error during registration.', 'error');
    }
  }

  async function handleFarmerRegisterSubmit(e) {
    e.preventDefault();
    clearAuthAlert();

    const payload = {
      role: 'Farmer',
      fullName: document.getElementById('farmerRegName').value.trim(),
      farmName: document.getElementById('farmerRegFarmName').value.trim(),
      email: document.getElementById('farmerRegEmail').value.trim(),
      mobile: document.getElementById('farmerRegMobile').value.trim(),
      village: document.getElementById('farmerRegVillage').value.trim(),
      city: document.getElementById('farmerRegCity').value.trim(),
      district: document.getElementById('farmerRegDistrict').value.trim(),
      state: document.getElementById('farmerRegState').value.trim(),
      pincode: document.getElementById('farmerRegPin').value.trim(),
      password: document.getElementById('farmerRegPassword').value,
      farmDescription: document.getElementById('farmerRegDesc').value.trim()
    };

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showAuthAlert(json.error || 'Farmer registration failed.', 'error');
        return;
      }

      if (DOM.farmerRegisterForm) DOM.farmerRegisterForm.reset();
      showToast(json.message || 'Farmer registered! Pending Admin verification.', 'info');
      await onAuthenticated(json.user, false);
    } catch (err) {
      showAuthAlert('Network error during farmer registration.', 'error');
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch (_) {}
    closeCart();
    closeAllModals();
    showAuthLanding();
    showToast('You have been logged out securely.', 'info');
  }

  // ==========================================================================
  // MULTI-LANGUAGE TRANSLATION (i18n)
  // ==========================================================================
  function setLanguage(lang, notify = true) {
    if (!window.NATUREFOODS_I18N || !window.NATUREFOODS_I18N[lang]) {
      lang = 'en';
    }
    state.currentLang = lang;
    localStorage.setItem('naturefoods_lang', lang);
    document.documentElement.lang = lang;

    // Sync dropdowns
    if (DOM.langSelector) DOM.langSelector.value = lang;
    if (DOM.welcomeLangSelector) DOM.welcomeLangSelector.value = lang;

    const dict = window.NATUREFOODS_I18N[lang];

    // Update all elements with data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.placeholder = dict[key];
        } else {
          el.textContent = dict[key];
        }
      }
    });

    // Update placeholders
    if (DOM.globalSearchInput) {
      DOM.globalSearchInput.placeholder = dict.searchPlaceholder || 'Search fresh fruits, vegetables...';
    }

    // Re-render components with translated terms
    renderAllProducts();
    renderCart();
    renderFarmerTable();
    renderFarmerOrders();
    renderBuyerOrders();
    updateRoleBadge();

    if (notify) {
      const langNames = { en: 'English', hi: 'हिंदी', pa: 'ਪੰਜਾਬੀ', mr: 'मराठी' };
      showToast(`Language set to ${langNames[lang] || lang}`, 'info');
    }
  }

  function t(key, fallback = '') {
    const dict = window.NATUREFOODS_I18N[state.currentLang] || window.NATUREFOODS_I18N.en;
    return dict[key] || fallback || key;
  }

  // ==========================================================================
  // ROLE-BASED EXPERIENCE
  // ==========================================================================
  function applyRole(role, notify = true) {
    state.currentRole = role;

    document.body.classList.remove('role-farmer', 'role-buyer', 'role-admin');
    closeCart();
    closeAllModals();

    if (DOM.adminSection) DOM.adminSection.style.display = 'none';
    if (DOM.adminPortalNav) DOM.adminPortalNav.style.display = 'none';
    if (DOM.farmerSection) DOM.farmerSection.style.display = 'none';
    if (DOM.farmerPortalNav) DOM.farmerPortalNav.style.display = 'none';
    if (DOM.buyerOrdersSection) DOM.buyerOrdersSection.style.display = 'none';
    if (DOM.buyerOrdersNav) DOM.buyerOrdersNav.style.display = 'none';
    if (DOM.marketplaceNav) DOM.marketplaceNav.style.display = 'none';
    if (DOM.marketplaceSection) DOM.marketplaceSection.style.display = 'none';
    if (DOM.openCartBtn) DOM.openCartBtn.style.display = 'none';
    if (DOM.farmerPendingBanner) DOM.farmerPendingBanner.style.display = 'none';
    if (DOM.heroFarmerActionBtn) DOM.heroFarmerActionBtn.style.display = 'none';

    if (role === 'Farmer') {
      document.body.classList.add('role-farmer');
      if (DOM.farmerSection) DOM.farmerSection.style.display = 'block';
      if (DOM.farmerPortalNav) DOM.farmerPortalNav.style.display = 'inline-flex';
      if (DOM.exploreProductsBtn) DOM.exploreProductsBtn.style.display = 'none';
      if (DOM.navSearchBox) DOM.navSearchBox.style.display = 'none';

      const isApproved = state.currentUser && state.currentUser.verificationStatus === 'Approved';
      if (!isApproved) {
        if (DOM.farmerPendingBanner) DOM.farmerPendingBanner.style.display = 'flex';
        if (DOM.openAddProductModalBtn) {
          DOM.openAddProductModalBtn.disabled = true;
          DOM.openAddProductModalBtn.title = 'Pending Admin Verification';
          DOM.openAddProductModalBtn.style.opacity = '0.6';
          DOM.openAddProductModalBtn.style.cursor = 'not-allowed';
        }
      } else if (DOM.openAddProductModalBtn) {
        DOM.openAddProductModalBtn.disabled = false;
        DOM.openAddProductModalBtn.title = '';
        DOM.openAddProductModalBtn.style.opacity = '1';
        DOM.openAddProductModalBtn.style.cursor = 'pointer';
      }

      if (window.location.hash === '#my-orders' || window.location.hash === '#products' || window.location.hash === '#admin-section') {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      scrollToSection('farmer-section');
    } else if (role === 'Admin') {
      document.body.classList.add('role-admin');
      if (DOM.adminSection) DOM.adminSection.style.display = 'block';
      if (DOM.adminPortalNav) DOM.adminPortalNav.style.display = 'inline-flex';
      if (DOM.marketplaceNav) DOM.marketplaceNav.style.display = 'inline-flex';
      if (DOM.marketplaceSection) DOM.marketplaceSection.style.display = 'block';
      if (DOM.exploreProductsBtn) DOM.exploreProductsBtn.style.display = 'inline-flex';
      if (DOM.navSearchBox) DOM.navSearchBox.style.display = 'flex';
      scrollToSection('admin-section');
    } else {
      // Buyer
      document.body.classList.add('role-buyer');
      if (DOM.marketplaceNav) DOM.marketplaceNav.style.display = 'inline-flex';
      if (DOM.buyerOrdersNav) DOM.buyerOrdersNav.style.display = 'inline-flex';
      if (DOM.marketplaceSection) DOM.marketplaceSection.style.display = 'block';
      if (DOM.buyerOrdersSection) DOM.buyerOrdersSection.style.display = 'block';
      if (DOM.openCartBtn) DOM.openCartBtn.style.display = 'flex';
      if (DOM.exploreProductsBtn) DOM.exploreProductsBtn.style.display = 'inline-flex';
      if (DOM.navSearchBox) DOM.navSearchBox.style.display = 'flex';

      if (window.location.hash === '#farmer-section' || window.location.hash === '#admin-section') {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      scrollToSection('products');
    }

    updateRoleBadge();

    if (notify) {
      showToast(`Welcome, ${state.currentUser ? state.currentUser.fullName : role}!`, 'success');
    }
  }

  function updateRoleBadge() {
    const userName = state.currentUser ? state.currentUser.fullName : '';
    const role = state.currentRole;
    if (DOM.currentRoleBadge) {
      if (role === 'Farmer') {
        const status = state.currentUser?.verificationStatus === 'Approved' ? '✅' : '⏳';
        DOM.currentRoleBadge.textContent = `👨‍🌾 ${userName || 'Farmer'} (${status})`;
      } else if (role === 'Admin') {
        DOM.currentRoleBadge.textContent = `🛡️ ${userName || 'Admin'}`;
      } else {
        DOM.currentRoleBadge.textContent = `🛒 ${userName || 'Buyer'}`;
      }
    }
    if (DOM.roleButtonLabel) {
      DOM.roleButtonLabel.textContent = t('navLogout', 'Logout');
    }
  }

  // ==========================================================================
  // API CALLS (PRODUCTS, STATS, ORDERS, PROFILE, MANDI, WEATHER)
  // ==========================================================================
  async function loadProducts() {
    try {
      const response = await fetch('/api/products', { credentials: 'same-origin' });
      if (!response.ok) throw new Error('Failed to load products');
      const result = await response.json();
      state.products = result.data || [];
      state.featuredProducts = state.products.filter(p => p.isFeatured);

      renderAllProducts();
    } catch (err) {
      console.error(err);
      showToast('Error loading produce from server. Make sure server is running on port 3001.', 'error');
    }
  }

  async function loadFarmerProducts() {
    try {
      const response = await fetch('/api/products?scope=mine', { credentials: 'same-origin' });
      if (!response.ok) throw new Error('Failed to load your farm products');
      const result = await response.json();
      state.farmerProducts = result.data || [];

      renderFarmerTable();
      updateFarmerStats();
      renderMandiPrices();
    } catch (err) {
      console.error(err);
      showToast(`Error loading your farm inventory: ${err.message}`, 'error');
    }
  }

  async function loadStats() {
    try {
      const res = await fetch('/api/stats');
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        state.stats = json.data;
        if (DOM.statProductsCount) DOM.statProductsCount.textContent = `${json.data.totalProducts}`;
        if (DOM.statFarmersCount) DOM.statFarmersCount.textContent = `${json.data.totalFarmers}`;
        if (DOM.adminStatProducts) DOM.adminStatProducts.textContent = json.data.totalProducts;
        if (DOM.adminStatFarmers) DOM.adminStatFarmers.textContent = json.data.totalFarmers;
        if (DOM.adminStatOrders) DOM.adminStatOrders.textContent = json.data.totalOrders;
        if (DOM.adminStatRevenue) DOM.adminStatRevenue.textContent = `₹${Number(json.data.totalSalesRevenue || 0).toFixed(2)}`;
        updateFarmerStats();
      }
    } catch (e) {
      console.warn('Could not fetch stats', e);
    }
  }

  async function loadFarmerProfile() {
    try {
      const res = await fetch('/api/farmer/profile');
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        state.farmerProfile = json.data;
        populateFarmerProfileForm(json.data);
      }
    } catch (e) {
      console.warn('Profile load error', e);
    }
  }

  function populateFarmerProfileForm(prof) {
    if (!DOM.farmerProfileForm) return;
    if (DOM.profFarmerName) DOM.profFarmerName.value = prof.name || '';
    if (DOM.profFarmName) DOM.profFarmName.value = prof.farmName || '';
    if (DOM.profVillage) DOM.profVillage.value = prof.village || '';
    if (DOM.profCity) DOM.profCity.value = prof.city || '';
    if (DOM.profState) DOM.profState.value = prof.state || '';
    if (DOM.profPin) DOM.profPin.value = prof.pincode || '';
    if (DOM.profContact) DOM.profContact.value = prof.contact || '';
    if (DOM.profEmail) DOM.profEmail.value = prof.email || '';
    if (DOM.profLocation) DOM.profLocation.value = prof.farmLocation || '';
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    const payload = {
      name: DOM.profFarmerName.value.trim(),
      farmName: DOM.profFarmName.value.trim(),
      village: DOM.profVillage.value.trim(),
      city: DOM.profCity.value.trim(),
      state: DOM.profState.value.trim(),
      pincode: DOM.profPin.value.trim(),
      contact: DOM.profContact.value.trim(),
      email: DOM.profEmail.value.trim(),
      farmLocation: DOM.profLocation.value.trim()
    };

    try {
      const res = await fetch('/api/farmer/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Update failed');
      state.farmerProfile = result.data;
      showToast('Farmer profile updated successfully in persistent storage!', 'success');
      // Update weather city if changed
      if (payload.city) fetchWeather(payload.city);
    } catch (err) {
      showToast(`Profile update failed: ${err.message}`, 'error');
    }
  }

  async function loadOrders() {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        state.orders = json.data;
        renderFarmerOrders();
        renderBuyerOrders();
        updateFarmerStats();
      }
    } catch (e) {
      console.warn('Could not load orders', e);
    }
  }

  async function loadMarketPrices() {
    try {
      const res = await fetch('/api/market-prices');
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        state.mandiData = json.data;
        renderMandiPrices();
      }
    } catch (e) {
      console.warn('Mandi price load error', e);
    }
  }

  // ==========================================================================
  // WEATHER MODULE (OPEN-METEO)
  // ==========================================================================
  async function fetchWeather(city = 'Pune', coords = null) {
    if (!DOM.weatherContentArea) return;

    DOM.weatherContentArea.innerHTML = `
      <div class="weather-loading text-center py-4">
        <div class="spinner"></div>
        <p>Fetching real meteorological data from Open-Meteo for <strong>${escapeHTML(city)}</strong>...</p>
      </div>
    `;

    let url = `/api/weather?city=${encodeURIComponent(city)}`;
    if (coords && coords.lat && coords.lon) {
      url = `/api/weather?lat=${coords.lat}&lon=${coords.lon}&city=${encodeURIComponent(city)}`;
    }

    try {
      const res = await fetch(url);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Weather could not be retrieved.');
      }

      state.weatherData = json.data;
      renderWeather(json.data);
    } catch (err) {
      console.error(err);
      DOM.weatherContentArea.innerHTML = `
        <div class="weather-error-box">
          <span style="font-size: 2rem;">⚠️</span>
          <div>
            <strong>Unable to retrieve live weather</strong>
            <p>${escapeHTML(err.message)}</p>
            <small style="color: var(--text-muted);">Please check the spelling of your village/district or verify internet connectivity.</small>
          </div>
        </div>
      `;
    }
  }

  function renderWeather(w) {
    const cur = w.current;
    DOM.weatherContentArea.innerHTML = `
      <div class="weather-current-grid">
        <div class="weather-main-tile">
          <div class="weather-big-icon">${cur.icon || '☀️'}</div>
          <div>
            <div class="weather-temp-num">${Math.round(cur.temperature)}°C</div>
            <div class="weather-cond-badge">${escapeHTML(cur.condition)}</div>
            <div class="weather-loc-label">📍 ${escapeHTML(w.location)}</div>
          </div>
        </div>

        <div class="weather-metric-tile">
          <div class="metric-tile-icon">💧</div>
          <div class="metric-tile-val">${cur.humidity}%</div>
          <div class="metric-tile-lbl">${t('humidityLabel', 'Humidity')}</div>
        </div>

        <div class="weather-metric-tile">
          <div class="metric-tile-icon">💨</div>
          <div class="metric-tile-val">${cur.windSpeed} km/h</div>
          <div class="metric-tile-lbl">${t('windLabel', 'Wind Speed')}</div>
        </div>

        <div class="weather-metric-tile">
          <div class="metric-tile-icon">🌧️</div>
          <div class="metric-tile-val">${cur.precipitation} mm</div>
          <div class="metric-tile-lbl">${t('rainLabel', 'Rainfall')}</div>
        </div>
      </div>

      <h4 class="forecast-section-title">${t('forecastLabel', '5-Day Agricultural Forecast')}</h4>
      <div class="weather-forecast-grid">
        ${(w.forecast || []).map(day => `
          <div class="forecast-day-card">
            <div class="forecast-date">${formatForecastDate(day.date)}</div>
            <div class="forecast-icon">${day.icon || '🌤️'}</div>
            <div class="forecast-temps">
              <span class="forecast-max">${Math.round(day.maxTemp)}°</span> / 
              <span class="forecast-min">${Math.round(day.minTemp)}°C</span>
            </div>
            <div class="forecast-rain">${day.rainfall > 0 ? `🌧️ ${day.rainfall} mm` : 'Dry day'}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function formatForecastDate(dateStr) {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(state.currentLang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  }

  // ==========================================================================
  // MANDI MARKET RATES MODULE
  // ==========================================================================
  function renderMandiPrices() {
    if (!DOM.mandiPriceTableBody || !state.mandiData) return;

    const sourceProducts = state.currentRole === 'Farmer' ? state.farmerProducts : state.products;
    const items = state.mandiData.items || [];
    DOM.mandiPriceTableBody.innerHTML = items.map(m => {
      const mUnit = (m.unit || 'kg').toLowerCase();
      // Find matching product in farmer's own inventory to compare
      const matchingProd = sourceProducts.find(p => p.name.toLowerCase().includes(m.name.split(' ')[0].toLowerCase()));
      let comparisonHTML = `<span style="color: var(--text-muted); font-size: 0.8rem;">Not listed by you</span>`;

      if (matchingProd) {
        const pUnit = (matchingProd.unit || 'kg').toLowerCase();
        if (pUnit === mUnit && m.modalPrice > 0) {
          const diff = matchingProd.price - m.modalPrice;
          const pct = Math.round((diff / m.modalPrice) * 100);
          if (pct >= 0) {
            comparisonHTML = `
              <div>
                <strong>₹${Number(matchingProd.price).toFixed(2)}</strong> / ${escapeHTML(matchingProd.unit || 'kg')}
                <div class="better-badge">+${pct}% vs Mandi</div>
              </div>
            `;
          } else {
            comparisonHTML = `
              <div>
                <strong>₹${Number(matchingProd.price).toFixed(2)}</strong> / ${escapeHTML(matchingProd.unit || 'kg')}
                <div class="better-badge" style="background:#fee2e2; color:#991b1b;">${pct}% vs Mandi</div>
              </div>
            `;
          }
        } else {
          comparisonHTML = `
            <div>
              <strong>₹${Number(matchingProd.price).toFixed(2)}</strong> / ${escapeHTML(matchingProd.unit || 'kg')}
              <div style="font-size:0.75rem; color: var(--text-muted);">Unit differs (Mandi: ${escapeHTML(m.unit || 'kg')})</div>
            </div>
          `;
        }
      }

      return `
        <tr>
          <td>
            <strong>${escapeHTML(m.name)}</strong>
            <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHTML(m.variety || '')}</div>
          </td>
          <td>
            <div>${escapeHTML(m.market)}</div>
            <small style="color: var(--text-muted); font-size: 0.74rem;">${escapeHTML(m.source || '')}</small>
          </td>
          <td><strong style="color: var(--deep-green); font-size: 1.05rem;">₹${Number(m.modalPrice).toFixed(2)}</strong> <small style="color:var(--text-muted);">/ ${escapeHTML(m.unit || 'kg')}</small></td>
          <td>₹${Number(m.minPrice).toFixed(2)} - ₹${Number(m.maxPrice).toFixed(2)} <small style="color:var(--text-muted);">/ ${escapeHTML(m.unit || 'kg')}</small></td>
          <td>${comparisonHTML}</td>
          <td><small style="color: var(--text-muted);">${escapeHTML(m.updated || 'Sample Benchmark')}</small></td>
        </tr>
      `;
    }).join('');
  }

  // ==========================================================================
  // RENDER PRODUCTS (FRUITS & VEGETABLES ONLY)
  // ==========================================================================
  function renderAllProducts() {
    if (!DOM.allProductsGrid) return;

    let filtered = [...state.products];

    // Filter: Fruits or Vegetables
    if (state.activeCategory && state.activeCategory !== 'All') {
      filtered = filtered.filter(p => p.category && p.category.toLowerCase() === state.activeCategory.toLowerCase());
    }

    // Search query
    if (state.searchQuery.trim() !== '') {
      const q = state.searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.farmer && p.farmer.toLowerCase().includes(q)) ||
        (p.farmLocation && p.farmLocation.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
      );
    }

    // Sort by INR price
    if (state.sortOption === 'price-low') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (state.sortOption === 'price-high') {
      filtered.sort((a, b) => b.price - a.price);
    } else if (state.sortOption === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (DOM.visibleCount) {
      DOM.visibleCount.textContent = filtered.length;
    }

    if (filtered.length === 0) {
      DOM.allProductsGrid.innerHTML = `
        <div class="no-products-found">
          <div class="no-products-icon">🔍</div>
          <h4>No produce found</h4>
          <p>No fruits or vegetables match "${escapeHTML(state.searchQuery || state.activeCategory)}".</p>
          <button class="btn btn-outline-sm mt-3" id="resetFiltersBtn">Show All Fruits & Vegetables</button>
        </div>
      `;
      const resetBtn = document.getElementById('resetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.activeCategory = 'All';
          state.searchQuery = '';
          if (DOM.globalSearchInput) DOM.globalSearchInput.value = '';
          if (DOM.clearSearchBtn) DOM.clearSearchBtn.style.display = 'none';
          updateCategoryTabs();
          renderAllProducts();
        });
      }
      return;
    }

    DOM.allProductsGrid.innerHTML = filtered.map(prod => createProductCardHTML(prod)).join('');
  }

  function createProductCardHTML(prod) {
    const isOutOfStock = (prod.quantity <= 0);
    const cartItem = state.cart.find(item => item.id === prod.id);
    const inCartQty = cartItem ? cartItem.qty : 0;
    const isAtLimit = inCartQty >= 5;

    return `
      <article class="product-card" data-id="${prod.id}">
        <div class="product-card-thumb-wrap">
          <img src="${escapeHTML(prod.image)}" alt="${escapeHTML(prod.name)}" class="product-card-img" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80'">
          <div class="product-badge-group">
            ${prod.isDemoSample
              ? '<span class="sample-demo-badge">🧪 Sample Demo Listing</span>'
              : '<span class="badge-organic">🌿 Direct Farm Fresh</span>'
            }
            <span class="badge-limit" style="background: rgba(245, 158, 11, 0.9); color: #fff; font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 999px;">Max 5</span>
          </div>
          <button class="product-quick-view-btn" onclick="window.naturefoods.openProductDetail('${prod.id}')">
            ${t('quickView', 'Quick View')}
          </button>
        </div>

        <div class="product-card-body">
          <div class="product-category-row">
            <span class="product-category-text">${prod.category === 'Fruits' ? '🍎 Fruits' : '🥬 Vegetables'}</span>
            <span class="product-rating">★ ${prod.rating || '4.9'}</span>
          </div>

          <h3 class="product-title">${escapeHTML(prod.name)}</h3>

          <div class="product-farmer-info" title="Farmer & Location">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 21c-4.97 0-9-4.03-9-9 0-4.97 4.03-9 9-9s9 4.03 9 9c0 4.97-4.03 9-9 9z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${escapeHTML(prod.farmer || 'Indian Farmer')} • ${escapeHTML(prod.farmLocation || 'Organic Farm')}</span>
          </div>

          <p class="product-desc-snippet">${escapeHTML(prod.description)}</p>

          <div class="product-card-footer">
            <div class="product-pricing">
              <span class="product-price-amount">₹${Number(prod.price).toFixed(2)}</span>
              <span class="product-unit-text">${t('perKgOrUnit', 'per')} ${escapeHTML(prod.unit || 'kg')}</span>
            </div>

            ${isOutOfStock ? `
              <span class="stock-tag-out">${t('soldOut', 'Sold Out')}</span>
            ` : `
              <button class="add-to-cart-btn ${inCartQty > 0 ? 'added' : ''}" onclick="window.naturefoods.addToCart('${prod.id}')" ${isAtLimit ? 'title="Maximum 5 units reached"' : ''}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
                ${inCartQty > 0 ? `${t('inBasket', 'In Basket')} (${inCartQty}/5)` : t('addToBasket', '+ Add')}
              </button>
            `}
          </div>
        </div>
      </article>
    `;
  }

  // ==========================================================================
  // SHOPPING BASKET (STRICT 5-UNIT LIMIT & STOCK CHECK)
  // ==========================================================================
  function addToCart(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    if (product.quantity <= 0) {
      showToast('This produce is currently out of stock with our farmer.', 'error');
      return;
    }

    const existingIndex = state.cart.findIndex(item => item.id === productId);

    if (existingIndex > -1) {
      const currentQty = state.cart[existingIndex].qty;

      // STRICT 5-UNIT LIMIT ENFORCEMENT
      if (currentQty >= 5) {
        showToast(t('maxUnitsReached', 'Maximum 5 units allowed per product.'), 'error');
        return;
      }

      // Stock Limit Check
      if (currentQty >= product.quantity) {
        showToast(`Only ${product.quantity} units available from the farm.`, 'error');
        return;
      }

      state.cart[existingIndex].qty += 1;
    } else {
      state.cart.push({
        id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        unit: product.unit || 'kg',
        image: product.image,
        farmer: product.farmer,
        farmLocation: product.farmLocation,
        qty: 1
      });
    }

    saveCart();
    renderCart();
    renderAllProducts();
    showToast(`Added ${product.name} to farm basket! (Max 5)`, 'success');
  }

  function updateCartQty(productId, delta) {
    const itemIndex = state.cart.findIndex(i => i.id === productId);
    if (itemIndex === -1) return;

    const prod = state.products.find(p => p.id === productId);
    const maxStock = prod ? prod.quantity : 999;
    const currentQty = state.cart[itemIndex].qty;
    const newQty = currentQty + delta;

    if (newQty <= 0) {
      state.cart.splice(itemIndex, 1);
    } else if (newQty > 5) {
      // STRICT 5-UNIT ENFORCEMENT
      showToast(t('maxUnitsReached', 'Maximum 5 units allowed per product.'), 'error');
      return;
    } else if (newQty > maxStock) {
      showToast(`Only ${maxStock} units currently available from the farm.`, 'error');
      return;
    } else {
      state.cart[itemIndex].qty = newQty;
    }

    saveCart();
    renderCart();
    renderAllProducts();
  }

  function removeFromCart(productId) {
    state.cart = state.cart.filter(i => i.id !== productId);
    saveCart();
    renderCart();
    renderAllProducts();
    showToast('Item removed from basket.', 'info');
  }

  function clearCart() {
    if (state.cart.length === 0) return;
    state.cart = [];
    saveCart();
    renderCart();
    renderAllProducts();
    showToast('Basket cleared.', 'info');
  }

  function saveCart() {
    localStorage.setItem('naturefoods_cart', JSON.stringify(state.cart));
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    if (DOM.cartCountBadge) DOM.cartCountBadge.textContent = totalCount;
    if (DOM.cartDrawerBadge) DOM.cartDrawerBadge.textContent = `${totalCount} item${totalCount === 1 ? '' : 's'}`;

    // Delivery progress bar (Free shipping at ₹499)
    const freeThreshold = 499.0;
    const progressPercent = Math.min(100, (subtotal / freeThreshold) * 100);
    if (DOM.deliveryBarFill) DOM.deliveryBarFill.style.width = `${progressPercent}%`;

    if (DOM.deliveryText) {
      if (subtotal >= freeThreshold) {
        DOM.deliveryText.innerHTML = t('freeDeliveryUnlocked', '🎉 Congratulations! You unlocked FREE Direct Farm Delivery!');
        if (DOM.cartDeliveryFee) DOM.cartDeliveryFee.textContent = t('freeDelivery', 'FREE');
      } else {
        const remaining = (freeThreshold - subtotal).toFixed(2);
        DOM.deliveryText.textContent = t('freeDeliveryTip', `Add ₹{remaining} more for Free Delivery!`).replace('{remaining}', remaining);
        if (DOM.cartDeliveryFee) DOM.cartDeliveryFee.textContent = subtotal > 0 ? '₹40.00' : '₹0.00';
      }
    }

    const deliveryCost = (subtotal >= freeThreshold || subtotal === 0) ? 0 : 40;
    const finalTotal = subtotal + deliveryCost;

    if (DOM.cartSubtotal) DOM.cartSubtotal.textContent = `₹${subtotal.toFixed(2)}`;
    if (DOM.cartTotal) DOM.cartTotal.textContent = `₹${finalTotal.toFixed(2)}`;

    if (!DOM.cartItemsContainer) return;

    if (state.cart.length === 0) {
      DOM.cartItemsContainer.innerHTML = `
        <div class="empty-cart-state">
          <div class="empty-cart-icon">🧺</div>
          <h4>${t('basketEmptyTitle', 'Your basket is empty')}</h4>
          <p>${t('basketEmptyDesc', 'Browse our fresh fruits and vegetables to add items.')}</p>
          <button class="btn btn-primary btn-sm" id="cartStartShoppingBtn">${t('startShopping', 'Start Shopping')}</button>
        </div>
      `;
      const startBtn = document.getElementById('cartStartShoppingBtn');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          closeCart();
          scrollToSection('products');
        });
      }
      if (DOM.proceedCheckoutBtn) DOM.proceedCheckoutBtn.disabled = true;
      return;
    }

    if (DOM.proceedCheckoutBtn) DOM.proceedCheckoutBtn.disabled = false;

    DOM.cartItemsContainer.innerHTML = state.cart.map(item => `
      <div class="cart-item-row" data-id="${item.id}">
        <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" class="cart-item-thumb" onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=100&q=80'">
        <div class="cart-item-info">
          <div class="cart-item-title">${escapeHTML(item.name)}</div>
          <div class="cart-item-unit-price">₹${Number(item.price).toFixed(2)} / ${escapeHTML(item.unit)}</div>
          <div class="cart-qty-control">
            <button class="qty-btn" onclick="window.naturefoods.updateCartQty('${item.id}', -1)" title="Decrease">&minus;</button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" onclick="window.naturefoods.updateCartQty('${item.id}', 1)" title="Increase (Max 5)" ${item.qty >= 5 ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''}>&plus;</button>
          </div>
          <span style="font-size:0.72rem; color: #b45309; display:block; margin-top:2px;">Limit: 5 units</span>
        </div>
        <div class="cart-item-total">
          <div class="cart-item-subtotal">₹${(item.price * item.qty).toFixed(2)}</div>
          <button class="cart-remove-item" onclick="window.naturefoods.removeFromCart('${item.id}')">Remove</button>
        </div>
      </div>
    `).join('');
  }

  function openCart() {
    DOM.cartDrawer.classList.add('open');
    DOM.cartBackdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    DOM.cartDrawer.classList.remove('open');
    DOM.cartBackdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  // ==========================================================================
  // CHECKOUT & BUYER ORDER SUBMISSION
  // ==========================================================================
  function openCheckout() {
    if (state.cart.length === 0) {
      showToast('Your basket is empty!', 'error');
      return;
    }

    closeCart();

    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const delivery = subtotal >= 499 ? 0 : 40;
    const total = subtotal + delivery;

    if (DOM.checkoutSummaryTotal) {
      DOM.checkoutSummaryTotal.textContent = `₹${total.toFixed(2)}`;
    }

    if (DOM.checkoutItemsPreview) {
      DOM.checkoutItemsPreview.innerHTML = state.cart.map(item => `
        <div class="checkout-item-line">
          <span><strong>${escapeHTML(item.name)}</strong> (${item.qty} ${escapeHTML(item.unit)})</span>
          <span>₹${(item.price * item.qty).toFixed(2)}</span>
        </div>
      `).join('');
    }

    openModal(DOM.checkoutModal);
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();

    const custName = document.getElementById('custName').value.trim();
    const custPhone = document.getElementById('custPhone').value.trim();
    const custSlot = document.getElementById('custSlot').value;
    const custAddress = document.getElementById('custAddress').value.trim();
    const custVillageCity = document.getElementById('custVillageCity').value.trim();
    const custState = document.getElementById('custState').value.trim();
    const custPin = document.getElementById('custPin').value.trim();

    if (!custName || !custPhone || !custAddress || !custVillageCity || !custState || !custPin) {
      showToast('Please fill all required delivery details.', 'error');
      return;
    }

    // Verify 5-unit limit on all items
    for (const item of state.cart) {
      if (item.qty > 5) {
        showToast(t('maxUnitsReached', 'Maximum 5 units allowed per product.'), 'error');
        return;
      }
    }

    const orderPayload = {
      customerName: custName,
      customerPhone: custPhone,
      deliverySlot: custSlot,
      deliveryAddress: custAddress,
      villageCity: custVillageCity,
      state: custState,
      pincode: custPin,
      paymentMethod: 'Cash on Delivery',
      items: state.cart.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        unit: item.unit,
        qty: item.qty
      }))
    };

    try {
      const confirmBtn = document.getElementById('confirmOrderBtn');
      if (confirmBtn) confirmBtn.disabled = true;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Failed to place order');
      }

      closeModal(DOM.checkoutModal);

      if (DOM.confirmedOrderId) {
        DOM.confirmedOrderId.textContent = result.data.id;
      }
      openModal(DOM.orderSuccessModal);

      // Reset cart
      state.cart = [];
      saveCart();
      renderCart();

      // Refresh product stock and orders
      await loadProducts();
      await loadOrders();
      await loadStats();

      // Show buyer orders view
      if (DOM.buyerOrdersSection) {
        DOM.buyerOrdersSection.style.display = 'block';
      }
    } catch (err) {
      console.error(err);
      showToast(`Order submission failed: ${err.message}`, 'error');
    } finally {
      const confirmBtn = document.getElementById('confirmOrderBtn');
      if (confirmBtn) confirmBtn.disabled = false;
    }
  }

  // ==========================================================================
  // BUYER PREVIOUS ORDERS DISPLAY
  // ==========================================================================
  function renderBuyerOrders() {
    if (!DOM.buyerOrdersList) return;

    if (state.orders.length === 0) {
      DOM.buyerOrdersList.innerHTML = `
        <div class="empty-cart-state">
          <div class="empty-cart-icon">📦</div>
          <h4>${t('noOrdersYet', 'No orders placed yet')}</h4>
          <p>Order fresh fruits and vegetables to see your order history here.</p>
        </div>
      `;
      return;
    }

    DOM.buyerOrdersList.innerHTML = state.orders.map(order => `
      <div class="order-card-buyer">
        <div class="buyer-order-header">
          <div>
            <span class="order-id-badge">${escapeHTML(order.id)}</span>
            <div class="order-date-text">Placed on ${formatOrderDate(order.createdAt)}</div>
          </div>
          <div>
            <span class="status-badge status-${(order.status || 'order placed').toLowerCase().replace(/\s+/g, '-')}">
              ● ${escapeHTML(order.status || 'Order Placed')}
            </span>
          </div>
        </div>

        <div class="buyer-order-details">
          <div>
            <strong>Ordered Produce:</strong>
            <div class="order-items-chips">
              ${(order.items || []).map(i => `
                <span class="order-item-chip">
                  ${escapeHTML(i.name)} × ${i.qty} ${escapeHTML(i.unit || 'kg')} (₹${(i.price * i.qty).toFixed(2)})
                </span>
              `).join('')}
            </div>
            ${Array.isArray(order.shipments) && order.shipments.length > 0 ? `
              <div style="margin-top: 0.65rem;">
                <strong style="font-size:0.85rem;">Shipments (${order.shipments.length}):</strong>
                <div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-top:0.3rem;">
                  ${order.shipments.map(s => `
                    <span class="pill-tag" style="font-size:0.78rem;">
                      🚚 ${escapeHTML(s.farmerName || 'Farmer')}: <strong>${escapeHTML(s.status)}</strong> (₹${Number(s.subtotal || 0).toFixed(2)})
                    </span>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.5rem;">
              <strong>Delivery to:</strong> ${escapeHTML(order.customerName)}, ${escapeHTML(order.deliveryAddress)}, ${escapeHTML(order.villageCity)}, ${escapeHTML(order.state)} - ${escapeHTML(order.pincode)}
            </div>
          </div>

          <div style="text-align: right;">
            <div style="font-size: 0.85rem; color: var(--text-muted);">Total Amount (COD)</div>
            <div class="buyer-order-total">₹${Number(order.totalAmount).toFixed(2)}</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">Delivery: ${Number(order.deliveryCharge || 0) === 0 ? 'FREE' : '₹' + Number(order.deliveryCharge).toFixed(2)}</div>
          </div>
        </div>
      </div>
    `).join('');
  }

  // ==========================================================================
  // FARMER MANAGEMENT (CRUD, STATS, ORDERS & STATUS UPDATES)
  // ==========================================================================
  function renderFarmerTable() {
    if (!DOM.farmerTableBody) return;

    const isApproved = state.currentUser && state.currentUser.verificationStatus === 'Approved';

    if (state.farmerProducts.length === 0) {
      DOM.farmerTableBody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center py-4" style="color: var(--text-muted);">
            ${isApproved
              ? 'No crops listed yet. Click <strong>+ List New Farm Produce</strong> to add your first fruits or vegetables!'
              : 'No crops listed yet. Once your farmer account is approved by an Admin, you can list your fruits and vegetables here.'}
          </td>
        </tr>
      `;
      return;
    }

    DOM.farmerTableBody.innerHTML = state.farmerProducts.map(prod => `
      <tr data-id="${prod.id}">
        <td>
          <div class="table-product-cell">
            <img src="${escapeHTML(prod.image)}" alt="${escapeHTML(prod.name)}" class="table-thumb" onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=100&q=80'">
            <div>
              <div class="table-product-name">${escapeHTML(prod.name)}</div>
              <small style="color: var(--text-muted);">${prod.isFeatured ? '⭐ Best Choice' : 'Seasonal'}</small>
            </div>
          </div>
        </td>
        <td>
          <span class="pill-tag">${prod.category === 'Fruits' ? '🍎 Fruits' : '🥬 Vegetables'}</span>
        </td>
        <td><strong>₹${Number(prod.price).toFixed(2)}</strong> / ${escapeHTML(prod.unit || 'kg')}</td>
        <td>
          ${prod.quantity > 10
            ? `<span style="color: var(--primary-green); font-weight:700;">${prod.quantity} ${escapeHTML(prod.unit || 'units')}</span>`
            : prod.quantity > 0
              ? `<span style="color: var(--warning-amber); font-weight:700;">Low: ${prod.quantity}</span>`
              : `<span style="color: var(--danger-red); font-weight:700;">Out of Stock</span>`
          }
        </td>
        <td>
          <div>${escapeHTML(prod.farmer || 'Farmer')}</div>
          <small style="color: var(--text-muted);">${escapeHTML(prod.farmLocation || 'Farm')}</small>
        </td>
        <td>
          ${prod.quantity > 0
            ? `<span class="pill-tag" style="background: var(--mint-light); color: var(--deep-green);">Live in Market</span>`
            : `<span class="pill-tag" style="background: #fee2e2; color: #991b1b;">Out of Stock</span>`
          }
        </td>
        <td>
          <div class="table-actions">
            <button class="action-btn btn-edit" ${isApproved ? '' : 'disabled title="Admin approval required"'} onclick="window.naturefoods.openEditProductModal('${prod.id}')">
              ✏️ Edit
            </button>
            <button class="action-btn btn-delete" ${isApproved ? '' : 'disabled title="Admin approval required"'} onclick="window.naturefoods.deleteProduct('${prod.id}', '${escapeQuotes(prod.name)}')">
              🗑️ Delete
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function renderFarmerOrders() {
    if (!DOM.farmerOrdersTableContainer) return;

    const isApproved = state.currentUser && state.currentUser.verificationStatus === 'Approved';
    const statusMap = { Pending: 'Order Placed', Accepted: 'Accepted by Farmer' };
    const statusOptions = [
      'Order Placed',
      'Accepted by Farmer',
      'Preparing Your Order',
      'Packed',
      'Shipped',
      'Out for Delivery',
      'Delivered'
    ];

    if (state.orders.length === 0) {
      DOM.farmerOrdersTableContainer.innerHTML = `
        <div class="empty-cart-state">
          <div class="empty-cart-icon">📬</div>
          <h4>No orders received yet</h4>
          <p>Orders from customers for your listed fruits and vegetables will appear here.</p>
        </div>
      `;
      return;
    }

    DOM.farmerOrdersTableContainer.innerHTML = state.orders.map(order => {
      const normalizedStatus = statusMap[order.status] || order.status || 'Order Placed';
      return `
      <div class="order-row-card">
        <div class="order-row-header">
          <div>
            <span class="order-id-badge">${escapeHTML(order.id)}</span>
            <span class="order-date-text">• Placed ${formatOrderDate(order.createdAt)}</span>
          </div>
          <div class="status-select-wrap">
            <label style="font-size:0.8rem; font-weight:700;">Status:</label>
            <select class="status-dropdown" ${isApproved ? '' : 'disabled title="Pending Admin Verification"'} onchange="window.naturefoods.updateOrderStatus('${order.id}', this.value)">
              ${statusOptions.map(st => `<option value="${st}" ${normalizedStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
        </div>

        <div style="margin-bottom: 0.6rem;">
          <strong>${t('deliveryTo', 'Deliver To:')}</strong> ${escapeHTML(order.customerName)} | 📞 ${escapeHTML(order.customerPhone)}<br>
          <span style="color: var(--text-body); font-size: 0.88rem;">📍 ${escapeHTML(order.deliveryAddress)}, ${escapeHTML(order.villageCity)}, ${escapeHTML(order.state)} - PIN: ${escapeHTML(order.pincode)} (${escapeHTML(order.deliverySlot || '')})</span>
        </div>

        <div class="order-items-chips">
          ${(order.items || []).map(item => `
            <span class="order-item-chip">
              ${escapeHTML(item.name)}: ${item.qty} ${escapeHTML(item.unit || 'kg')} @ ₹${item.price} = ₹${(item.price * item.qty).toFixed(2)}
            </span>
          `).join('')}
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.6rem; border-top:1px dashed var(--cream-border); padding-top:0.5rem;">
          <span style="font-size:0.85rem; color:var(--text-muted);">Payment: ${escapeHTML(order.paymentMethod || 'Cash on Delivery')}</span>
          <span style="font-size:1.1rem; font-weight:800; color:var(--deep-green);">Your Order Total: ₹${Number(order.totalAmount).toFixed(2)}</span>
        </div>
      </div>
    `;
    }).join('');
  }

  async function updateOrderStatus(orderId, newStatus) {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Status update failed');
      showToast(`Order ${orderId} marked as '${newStatus}'!`, 'success');
      await loadOrders();
    } catch (err) {
      showToast(`Could not update order status: ${err.message}`, 'error');
    }
  }

  function updateFarmerStats() {
    if (!DOM.farmerStatTotalProducts) return;
    const total = state.farmerProducts.length;
    const totalInventory = state.farmerProducts.reduce((acc, p) => acc + (Number(p.quantity) || 0), 0);
    const totalSales = state.orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    DOM.farmerStatTotalProducts.textContent = total;
    DOM.farmerStatTotalInventory.textContent = `${totalInventory} units`;
    if (DOM.farmerStatOrdersCount) DOM.farmerStatOrdersCount.textContent = state.orders.length;
    if (DOM.farmerStatSalesRevenue) DOM.farmerStatSalesRevenue.textContent = `₹${totalSales.toFixed(2)}`;
  }

  // Open Add Product Modal
  function openAddProductModal() {
    state.editingProductId = null;
    DOM.farmerModalTitle.textContent = t('modalAddTitle', '🌾 List New Fruit or Vegetable');
    DOM.saveBtnText.textContent = t('saveProductBtn', 'Save & List Produce');
    DOM.farmerProductForm.reset();
    DOM.editProductId.value = '';

    DOM.prodUnit.value = 'kg';
    DOM.prodQuantity.value = '100';
    DOM.prodPrice.value = '40.00';
    DOM.prodHarvestDate.value = 'Harvested Today Early Morning';
    DOM.prodLocation.value = (state.farmerProfile && state.farmerProfile.farmLocation)
      ? state.farmerProfile.farmLocation
      : 'Green Valley Bio Farms, Pune, Maharashtra';

    openModal(DOM.farmerProductModal);
  }

  // Open Edit Product Modal
  function openEditProductModal(id) {
    const prod = state.farmerProducts.find(p => p.id === id) || state.products.find(p => p.id === id);
    if (!prod) return;

    state.editingProductId = id;
    DOM.farmerModalTitle.textContent = t('modalEditTitle', '✏️ Edit Produce Details');
    DOM.saveBtnText.textContent = 'Update Produce';
    DOM.editProductId.value = prod.id;

    DOM.prodName.value = prod.name || '';
    DOM.prodCategory.value = prod.category || 'Vegetables';
    DOM.prodPrice.value = prod.price || '';
    DOM.prodUnit.value = prod.unit || 'kg';
    DOM.prodQuantity.value = prod.quantity !== undefined ? prod.quantity : 0;
    DOM.prodHarvestDate.value = prod.harvestDate || 'Fresh Harvest';
    DOM.prodLocation.value = prod.farmLocation || '';
    DOM.prodImage.value = prod.image || '';
    DOM.prodDescription.value = prod.description || '';
    DOM.prodFeatured.checked = Boolean(prod.isFeatured);

    openModal(DOM.farmerProductModal);
  }

  // Submit Product Form (Create / Update)
  async function handleFarmerProductSubmit(e) {
    e.preventDefault();

    const name = DOM.prodName.value.trim();
    const category = DOM.prodCategory.value.trim();
    const price = parseFloat(DOM.prodPrice.value);
    const unit = DOM.prodUnit.value.trim();
    const quantity = parseInt(DOM.prodQuantity.value, 10);
    const harvestDate = DOM.prodHarvestDate.value.trim();
    const farmLocation = DOM.prodLocation.value.trim();
    const image = DOM.prodImage.value.trim();
    const description = DOM.prodDescription.value.trim();
    const isFeatured = DOM.prodFeatured.checked;

    if (!name || name.length < 2) {
      showToast('Please enter a valid produce name.', 'error');
      DOM.prodName.focus();
      return;
    }
    // STRICT FRUITS OR VEGETABLES CATEGORY CHECK
    if (category !== 'Fruits' && category !== 'Vegetables') {
      showToast('Only Fruits and Vegetables categories are allowed.', 'error');
      DOM.prodCategory.focus();
      return;
    }
    if (isNaN(price) || price <= 0) {
      showToast('Please enter a valid price in Indian Rupees (₹).', 'error');
      DOM.prodPrice.focus();
      return;
    }
    if (isNaN(quantity) || quantity < 0) {
      showToast('Please enter a valid stock quantity.', 'error');
      DOM.prodQuantity.focus();
      return;
    }
    if (!description || description.length < 5) {
      showToast('Please provide cultivation & harvesting notes.', 'error');
      DOM.prodDescription.focus();
      return;
    }

    const payload = {
      name,
      category,
      price,
      unit,
      quantity,
      harvestDate,
      farmer: (state.farmerProfile && state.farmerProfile.name) ? state.farmerProfile.name : 'Rajesh Kisan Sharma',
      farmLocation,
      image,
      description,
      isFeatured
    };

    const isEdit = Boolean(state.editingProductId);
    const url = isEdit ? `/api/products/${state.editingProductId}` : '/api/products';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const saveBtn = document.getElementById('saveProductBtn');
      if (saveBtn) saveBtn.disabled = true;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Operation failed');
      }

      closeModal(DOM.farmerProductModal);
      showToast(isEdit ? 'Produce details updated in persistent storage!' : 'New farm harvest listed on FRESHFOOD!', 'success');
      await loadFarmerProducts();
      await loadStats();
    } catch (err) {
      console.error(err);
      showToast(`Error: ${err.message}`, 'error');
    } finally {
      const saveBtn = document.getElementById('saveProductBtn');
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  // Delete Product
  async function deleteProduct(id, name) {
    const confirmed = confirm(`Are you sure you want to remove "${name}" from FRESHFOOD?\nThis will permanently delete it from the marketplace.`);
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Delete failed');
      }

      state.cart = state.cart.filter(item => item.id !== id);
      saveCart();
      renderCart();

      showToast(`Produce "${name}" was removed.`, 'info');
      await loadFarmerProducts();
      await loadStats();
    } catch (err) {
      console.error(err);
      showToast(`Could not delete: ${err.message}`, 'error');
    }
  }

  // ==========================================================================
  // PRODUCT DETAIL MODAL
  // ==========================================================================
  function openProductDetail(id) {
    const prod = state.products.find(p => p.id === id);
    if (!prod) return;

    const inCartItem = state.cart.find(i => i.id === prod.id);
    const inCartQty = inCartItem ? inCartItem.qty : 0;
    const isAtLimit = inCartQty >= 5;

    DOM.productDetailContent.innerHTML = `
      <div>
        <img src="${escapeHTML(prod.image)}" alt="${escapeHTML(prod.name)}" class="detail-modal-img" onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80'">
      </div>
      <div class="detail-modal-info">
        <span class="detail-category-badge">${prod.category === 'Fruits' ? '🍎 Fresh Fruit' : '🥬 Fresh Vegetable'}</span>
        <h2 class="detail-title">${escapeHTML(prod.name)}</h2>

        <div class="detail-farmer-badge">
          👨‍🌾 <strong>Farmer:</strong> ${escapeHTML(prod.farmer || 'Organic Grower')}<br>
          📍 <strong>Farm:</strong> ${escapeHTML(prod.farmLocation || 'Organic Sanctuary')}<br>
          🌱 <strong>Harvested:</strong> ${escapeHTML(prod.harvestDate || 'Fresh Today')}
        </div>

        <div class="detail-price-box">
          <span class="detail-price">₹${Number(prod.price).toFixed(2)}</span>
          <span style="color: var(--text-muted); font-size: 1rem;">per ${escapeHTML(prod.unit || 'kg')}</span>
        </div>

        <div style="background: #fffbeb; border: 1px solid #fde68a; padding: 0.5rem 0.75rem; border-radius: 6px; font-size: 0.82rem; color: #92400e; margin-bottom: 1rem;">
          ⚖️ <strong>Strict Limit:</strong> Maximum 5 units allowed per customer order.
        </div>

        <p class="detail-desc">${escapeHTML(prod.description)}</p>

        <div style="margin-bottom: 1.25rem; font-size: 0.88rem;">
          <strong>Stock Available:</strong> 
          ${prod.quantity > 0 
            ? `<span style="color: var(--primary-green); font-weight:700;">${prod.quantity} ${escapeHTML(prod.unit || 'units')} in farm storage</span>` 
            : `<span style="color: var(--danger-red); font-weight:700;">Out of Stock</span>`
          }
        </div>

        <div class="detail-cta-row">
          ${prod.quantity > 0 ? `
            <button class="btn btn-primary btn-block" onclick="window.naturefoods.addToCart('${prod.id}'); window.naturefoods.closeModal(document.getElementById('productDetailModal'));" ${isAtLimit ? 'disabled' : ''}>
              🛒 ${isAtLimit ? 'Limit Reached (5/5)' : `Add to Farm Basket (₹${Number(prod.price).toFixed(2)})`}
            </button>
          ` : `
            <button class="btn btn-secondary btn-block" disabled>Sold Out</button>
          `}
        </div>
      </div>
    `;

    openModal(DOM.productDetailModal);
  }

  // ==========================================================================
  // MODAL HELPERS & UTILITIES
  // ==========================================================================
  function openModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('open');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    [
      DOM.productDetailModal,
      DOM.farmerProductModal,
      DOM.checkoutModal,
      DOM.orderSuccessModal
    ].forEach(m => {
      if (m) m.classList.remove('open');
    });
    closeCart();
    document.body.style.overflow = '';
  }

  function showToast(message, type = 'success') {
    if (!DOM.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'info' ? 'toast-info' : ''}`;
    
    const icon = type === 'error' ? '⚠️' : type === 'info' ? 'ℹ️' : '✅';
    toast.innerHTML = `<span>${icon}</span><span>${escapeHTML(message)}</span>`;

    DOM.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s forwards cubic-bezier(0.16, 1, 0.3, 1)';
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, 3500);
  }

  function formatOrderDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return iso || 'Recent';
    }
  }

  function scrollToSection(id) {
    // Role-based access guard against direct navigation or hash jumps
    if (id === 'farmer-section' && state.currentRole !== 'Farmer') {
      showToast('Access restricted: Farmer Dashboard is only available to Farmer accounts.', 'error');
      return;
    }
    if (id === 'my-orders' && state.currentRole !== 'Buyer') {
      showToast('Access restricted: My Orders is only available to Buyer accounts.', 'error');
      return;
    }
    if (id === 'admin-section' && state.currentRole !== 'Admin') {
      showToast('Access restricted: Admin Dashboard is only available to Administrators.', 'error');
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    const navHeight = DOM.navbar ? DOM.navbar.offsetHeight : 70;
    const bodyRect = document.body.getBoundingClientRect().top;
    const elementRect = el.getBoundingClientRect().top;
    const elementPosition = elementRect - bodyRect;
    const offsetPosition = elementPosition - navHeight;

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth'
    });
  }

  function updateCategoryTabs() {
    if (!DOM.categoryTabs) return;
    DOM.categoryTabs.querySelectorAll('.cat-pill').forEach(pill => {
      if (pill.getAttribute('data-category') === state.activeCategory) {
        pill.classList.add('active');
      } else {
        pill.classList.remove('active');
      }
    });
  }

  function escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function escapeQuotes(str) {
    if (!str) return '';
    return String(str).replace(/'/g, "\\'").replace(/"/g, '\\"');
  }

  // ==========================================================================
  // EVENT LISTENERS & SETUP
  // ==========================================================================
  function setupEventListeners() {
    // Login-First Role Selection Cards (Farmer & Buyer only)
    if (DOM.chooseRoleFarmerBtn) {
      DOM.chooseRoleFarmerBtn.addEventListener('click', () => selectAuthRole('Farmer'));
    }
    if (DOM.chooseRoleBuyerBtn) {
      DOM.chooseRoleBuyerBtn.addEventListener('click', () => selectAuthRole('Buyer'));
    }
    if (DOM.backToRolesBtn) {
      DOM.backToRolesBtn.addEventListener('click', backToRoleChooser);
    }
    if (DOM.authTabLogin) {
      DOM.authTabLogin.addEventListener('click', () => switchAuthTab('login'));
    }
    if (DOM.authTabRegister) {
      DOM.authTabRegister.addEventListener('click', () => switchAuthTab('register'));
    }
    if (DOM.authLoginForm) {
      DOM.authLoginForm.addEventListener('submit', handleLoginSubmit);
    }
    if (DOM.buyerRegisterForm) {
      DOM.buyerRegisterForm.addEventListener('submit', handleBuyerRegisterSubmit);
    }
    if (DOM.farmerRegisterForm) {
      DOM.farmerRegisterForm.addEventListener('submit', handleFarmerRegisterSubmit);
    }
    if (DOM.forgotPasswordBtn) {
      DOM.forgotPasswordBtn.addEventListener('click', () => {
        showAuthAlert('Password reset via email is not enabled in this local educational MVP. Please contact the administrator or register a new account.', 'info');
      });
    }

    // Show/Hide Password Toggles
    document.querySelectorAll('.toggle-password-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (!input) return;
        const isPass = input.type === 'password';
        input.type = isPass ? 'text' : 'password';
        btn.textContent = isPass ? '🙈' : '👁️';
      });
    });

    // Logout button (Header)
    if (DOM.switchRoleHeaderBtn) {
      DOM.switchRoleHeaderBtn.addEventListener('click', handleLogout);
    }

    // Direct URL hash navigation guard
    window.addEventListener('hashchange', () => {
      const hash = (window.location.hash || '').replace('#', '');
      if (hash === 'farmer-section' && state.currentRole !== 'Farmer') {
        history.replaceState(null, '', window.location.pathname + window.location.search);
        scrollToSection('products');
      } else if (hash === 'my-orders' && state.currentRole !== 'Buyer') {
        history.replaceState(null, '', window.location.pathname + window.location.search);
        scrollToSection(state.currentRole === 'Farmer' ? 'farmer-section' : 'home');
      } else if (hash === 'admin-section' && state.currentRole !== 'Admin') {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });

    // Language dropdown change
    if (DOM.langSelector) {
      DOM.langSelector.addEventListener('change', (e) => setLanguage(e.target.value));
    }
    if (DOM.welcomeLangSelector) {
      DOM.welcomeLangSelector.addEventListener('change', (e) => setLanguage(e.target.value));
    }

    // Navigation Hamburger
    if (DOM.hamburgerBtn && DOM.navMenu) {
      DOM.hamburgerBtn.addEventListener('click', () => {
        DOM.navMenu.classList.toggle('mobile-open');
      });
    }

    // Nav smooth links
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        const targetId = link.getAttribute('data-target');
        if (targetId) {
          e.preventDefault();
          scrollToSection(targetId);
          document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
          link.classList.add('active');
          if (DOM.navMenu) DOM.navMenu.classList.remove('mobile-open');
        }
      });
    });

    // Buyer orders nav toggle
    if (DOM.buyerOrdersNav) {
      DOM.buyerOrdersNav.addEventListener('click', (e) => {
        e.preventDefault();
        if (DOM.buyerOrdersSection) {
          DOM.buyerOrdersSection.style.display = 'block';
          scrollToSection('my-orders');
        }
      });
    }
    if (DOM.refreshBuyerOrdersBtn) {
      DOM.refreshBuyerOrdersBtn.addEventListener('click', async () => {
        await loadOrders();
        showToast('Orders refreshed.', 'info');
      });
    }

    // Hero buttons
    if (DOM.exploreProductsBtn) {
      DOM.exploreProductsBtn.addEventListener('click', (e) => {
        e.preventDefault();
        scrollToSection('products');
      });
    }
    if (DOM.heroFarmerActionBtn) {
      DOM.heroFarmerActionBtn.addEventListener('click', () => {
        if (state.currentRole === 'Farmer') {
          scrollToSection('farmer-section');
        } else {
          showToast('Please log out and sign in with a Farmer account to access the Farmer Portal.', 'info');
        }
      });
    }

    // Category Tabs (Fruits & Vegetables only)
    if (DOM.categoryTabs) {
      DOM.categoryTabs.querySelectorAll('.cat-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          DOM.categoryTabs.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          state.activeCategory = pill.getAttribute('data-category');
          renderAllProducts();
        });
      });
    }

    // Search bar (debounced)
    let searchTimeout = null;
    if (DOM.globalSearchInput) {
      DOM.globalSearchInput.addEventListener('input', (e) => {
        const val = e.target.value;
        state.searchQuery = val;
        if (DOM.clearSearchBtn) {
          DOM.clearSearchBtn.style.display = val.length > 0 ? 'block' : 'none';
        }

        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          renderAllProducts();
          if (val.length > 1 && window.scrollY < 400) {
            scrollToSection('products');
          }
        }, 250);
      });
    }

    if (DOM.clearSearchBtn) {
      DOM.clearSearchBtn.addEventListener('click', () => {
        state.searchQuery = '';
        if (DOM.globalSearchInput) DOM.globalSearchInput.value = '';
        DOM.clearSearchBtn.style.display = 'none';
        renderAllProducts();
      });
    }

    // Sort selector
    if (DOM.sortSelector) {
      DOM.sortSelector.addEventListener('change', (e) => {
        state.sortOption = e.target.value;
        renderAllProducts();
      });
    }

    // Cart Drawer triggers
    if (DOM.openCartBtn) DOM.openCartBtn.addEventListener('click', openCart);
    if (DOM.closeCartBtn) DOM.closeCartBtn.addEventListener('click', closeCart);
    if (DOM.cartBackdrop) DOM.cartBackdrop.addEventListener('click', closeCart);
    if (DOM.clearCartBtn) DOM.clearCartBtn.addEventListener('click', clearCart);
    if (DOM.proceedCheckoutBtn) DOM.proceedCheckoutBtn.addEventListener('click', openCheckout);

    // Farmer Tabs Switching
    document.querySelectorAll('.farmer-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.farmer-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.farmer-tab-pane').forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        const tabTarget = btn.getAttribute('data-tab');
        const pane = document.getElementById(tabTarget);
        if (pane) pane.classList.add('active');
        state.activeFarmerTab = tabTarget;
      });
    });

    // Farmer Profile Form
    if (DOM.farmerProfileForm) {
      DOM.farmerProfileForm.addEventListener('submit', handleProfileSubmit);
    }

    // Farmer Product Management triggers
    if (DOM.openAddProductModalBtn) {
      DOM.openAddProductModalBtn.addEventListener('click', openAddProductModal);
    }
    if (DOM.refreshFarmerProductsBtn) {
      DOM.refreshFarmerProductsBtn.addEventListener('click', async () => {
        await loadFarmerProducts();
        showToast('Farmer inventory refreshed from persistent storage.', 'info');
      });
    }
    if (DOM.refreshFarmerOrdersBtn) {
      DOM.refreshFarmerOrdersBtn.addEventListener('click', async () => {
        await loadOrders();
        showToast('Orders refreshed.', 'info');
      });
    }
    if (DOM.closeFarmerModalBtn) {
      DOM.closeFarmerModalBtn.addEventListener('click', () => closeModal(DOM.farmerProductModal));
    }
    if (DOM.cancelFarmerModalBtn) {
      DOM.cancelFarmerModalBtn.addEventListener('click', () => closeModal(DOM.farmerProductModal));
    }
    if (DOM.farmerProductForm) {
      DOM.farmerProductForm.addEventListener('submit', handleFarmerProductSubmit);
    }

    // Preset image chips
    if (DOM.imagePresets) {
      DOM.imagePresets.querySelectorAll('.preset-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const imgUrl = chip.getAttribute('data-img');
          if (imgUrl && DOM.prodImage) {
            DOM.prodImage.value = imgUrl;
            showToast('Sample image URL applied!', 'info');
          }
        });
      });
    }

    // Weather Search triggers
    if (DOM.getWeatherBtn && DOM.weatherLocationInput) {
      DOM.getWeatherBtn.addEventListener('click', () => {
        const city = DOM.weatherLocationInput.value.trim();
        if (!city) {
          showToast('Please enter a village, city or district name.', 'error');
          return;
        }
        fetchWeather(city);
      });

      DOM.weatherLocationInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const city = DOM.weatherLocationInput.value.trim();
          if (!city) {
            showToast('Please enter a village, city or district name.', 'error');
            return;
          }
          fetchWeather(city);
        }
      });
    }

    // Geolocation detection
    if (DOM.detectLocationBtn) {
      DOM.detectLocationBtn.addEventListener('click', () => {
        if (!navigator.geolocation) {
          showToast('Geolocation is not supported by your browser.', 'error');
          return;
        }

        DOM.detectLocationBtn.disabled = true;
        DOM.detectLocationBtn.textContent = 'Detecting...';

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            DOM.detectLocationBtn.disabled = false;
            DOM.detectLocationBtn.textContent = '📍 Use My Location';
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            fetchWeather('Detected Location', { lat, lon });
          },
          (err) => {
            DOM.detectLocationBtn.disabled = false;
            DOM.detectLocationBtn.textContent = '📍 Use My Location';
            showToast(`Location permission denied or unavailable (${err.message}). Enter location manually.`, 'info');
          },
          { timeout: 8000 }
        );
      });
    }

    // Checkout Modal triggers
    if (DOM.closeCheckoutModalBtn) {
      DOM.closeCheckoutModalBtn.addEventListener('click', () => closeModal(DOM.checkoutModal));
    }
    if (DOM.cancelCheckoutBtn) {
      DOM.cancelCheckoutBtn.addEventListener('click', () => {
        closeModal(DOM.checkoutModal);
        openCart();
      });
    }
    if (DOM.checkoutForm) {
      DOM.checkoutForm.addEventListener('submit', handleCheckoutSubmit);
    }

    // Success Modal triggers
    if (DOM.closeSuccessModalBtn) {
      DOM.closeSuccessModalBtn.addEventListener('click', () => closeModal(DOM.orderSuccessModal));
    }

    // Detail Modal triggers
    if (DOM.closeDetailModalBtn) {
      DOM.closeDetailModalBtn.addEventListener('click', () => closeModal(DOM.productDetailModal));
    }

    // Global Keydown & Backdrop click handlers
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    [
      DOM.productDetailModal,
      DOM.farmerProductModal,
      DOM.checkoutModal,
      DOM.orderSuccessModal
    ].forEach(modal => {
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeModal(modal);
        });
      }
    });

    // Quick links in footer for farmer section
    document.querySelectorAll('.switchToFarmerLink').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        if (state.currentRole === 'Farmer') {
          scrollToSection('farmer-section');
        } else {
          showToast('Please log out and sign in with a Farmer account to access the Farmer Dashboard.', 'info');
        }
      });
    });
  }

  // Expose global methods
  window.naturefoods = {
    addToCart,
    updateCartQty,
    removeFromCart,
    openProductDetail,
    openEditProductModal,
    deleteProduct,
    updateOrderStatus,
    setLanguage,
    applyRole,
    closeModal
  };

  // Run on DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
