// State
let currentUser = null;
let allData = [];
let users = [];
let accounts = [];
let transactions = [];
let recordCount = 0;
let authReady = false;

// Default config
const defaultConfig = {
  bank_name: 'Apna Bank',
  tagline: 'Your Trusted Financial Partner',
  hero_title: 'Banking Made Simple & Secure',
  hero_subtitle: 'Experience seamless banking with instant transfers, secure transactions, and complete financial control at your fingertips.',
  gradient_start: '#1e3c72',
  gradient_end: '#2a5298',
  primary_color: '#1e3c72',
  text_color: '#111827',
  background_color: '#f9fafb'
};

// Utilities
function generateId() {
  return 'ID' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function generateAccountNumber() {
  return 'ACC' + Date.now().toString().slice(-8) + Math.random().toString(36).substr(2, 4).toUpperCase();
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount);
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.className = `fixed bottom-6 right-6 px-6 py-4 rounded-2xl shadow-2xl transform transition-all duration-300 z-50 ${type === 'success' ? 'bg-emerald-500' : 'bg-red-500'} text-white font-medium`;
  toast.textContent = message;
  toast.classList.remove('translate-y-32', 'opacity-0');
  setTimeout(() => {
    toast.classList.add('translate-y-32', 'opacity-0');
  }, 3000);
}

// Auth Functions
function showAuthTab(tab) {
  const loginBtn = document.getElementById('login-tab-btn');
  const registerBtn = document.getElementById('register-tab-btn');
  const loginForm = document.getElementById('login-form-container');
  const registerForm = document.getElementById('register-form-container');

  if (tab === 'login') {
    loginBtn.classList.add('bg-white', 'shadow-sm', 'text-gray-900');
    loginBtn.classList.remove('text-gray-600');
    registerBtn.classList.remove('bg-white', 'shadow-sm', 'text-gray-900');
    registerBtn.classList.add('text-gray-600');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
  } else {
    registerBtn.classList.add('bg-white', 'shadow-sm', 'text-gray-900');
    registerBtn.classList.remove('text-gray-600');
    loginBtn.classList.remove('bg-white', 'shadow-sm', 'text-gray-900');
    loginBtn.classList.add('text-gray-600');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
  }
}

// Demo-only local authentication. Use localhost or HTTPS for Web Crypto.
async function derivePassword(password, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Open the app using localhost or HTTPS.');
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bytes = await crypto.subtle.deriveBits({name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256'}, key, 256);
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

function newSalt() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
}

// Login
 document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!authReady) return showToast('Storage unavailable. Reload using localhost or HTTPS.', 'error');
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('login-btn');
  if (btn.disabled) return;
  btn.disabled = true;
  try {
    const user = users.find(u => u.email.trim().toLowerCase() === email);
    let valid = false;
    if (user?.password_hash && user?.password_salt) {
      valid = (await derivePassword(password, user.password_salt)) === user.password_hash;
    } else if (user && typeof user.password === 'string' && user.password.length > 0) {
      valid = user.password === password;
      if (valid) {
        const salt = newSalt();
        const updated = {...user, password_salt: salt, password_hash: await derivePassword(password, salt)};
        delete updated.password;
        const result = await window.dataSdk.update(updated);
        if (!result.isOk) throw new Error('Could not migrate saved credentials.');
      }
    }
    if (!valid) return showToast('Invalid email or password', 'error');
    currentUser = users.find(u => u.user_id === user.user_id);
    document.getElementById('welcome-screen').classList.add('hidden');
    document.getElementById('dashboard-screen').classList.remove('hidden');
    showPage('dashboard');
    updateUserInterface();
    updateAccountDropdowns();
    renderAccounts();
    renderTransactions();
    updateStats();
    e.target.reset();
    showToast('Welcome back!');
  } catch (error) {
    showToast('Login failed: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
  }
});

// Register
 document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!authReady) return showToast('Storage unavailable. Reload using localhost or HTTPS.', 'error');
  if (recordCount >= 999) return showToast('System limit reached', 'error');
  const email = document.getElementById('register-email').value.trim().toLowerCase();
  const fullName = document.getElementById('register-fullname').value.trim();
  const phone = document.getElementById('register-phone').value.trim();
  const password = document.getElementById('register-password').value;
  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\+?[\d ()-]{7,20}$/.test(phone) || phone.replace(/\D/g, '').length < 7 || password.length < 8) {
    return showToast('Enter a name, valid email and phone, and at least 8 password characters.', 'error');
  }
  if (users.some(u => u.email.trim().toLowerCase() === email)) return showToast('Email already registered', 'error');
  const btn = document.getElementById('register-btn');
  if (btn.disabled) return;
  btn.disabled = true;
  btn.innerHTML = '<div class="loading-spinner mx-auto"></div>';
  try {
    const salt = newSalt();
    const userData = {
      type: 'user', user_id: generateId(), username: email.split('@')[0], email,
      password_salt: salt, password_hash: await derivePassword(password, salt),
      full_name: fullName, phone, created_at: new Date().toISOString(),
      account_number: '', account_holder: '', account_type: '', balance: 0,
      transaction_type: '', amount: 0, description: '', date: '', related_account: ''
    };
    const result = await window.dataSdk.create(userData);
    if (!result?.isOk) throw new Error(result?.error || 'Unable to save data');
    showToast('Account created! Please login.');
    e.target.reset();
    document.getElementById('login-email').value = email;
    showAuthTab('login');
  } catch (error) {
    showToast('Registration failed: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Create Account';
  }
});

// Logout
function logout() {
  currentUser = null;
  document.getElementById('dashboard-screen').classList.add('hidden');
  document.getElementById('welcome-screen').classList.remove('hidden');
  document.getElementById('login-form').reset();
  showToast('Logged out successfully');
}

// Navigation
function showPage(page) {
  document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
  document.getElementById(`${page}-page`).classList.remove('hidden');
  updateProfilePage();
}

// Modals
function showCreateAccountModal() {
  document.getElementById('create-account-modal').classList.remove('hidden');
}

function showTransactionModal() {
  document.getElementById('transaction-modal').classList.remove('hidden');
}

function showTransferModal() {
  document.getElementById('transfer-modal').classList.remove('hidden');
}

function hideModal(modalId) {
  document.getElementById(modalId).classList.add('hidden');
}

// Update UI
function updateUserInterface() {
  if (!currentUser) return;
  
  const initial = currentUser.full_name.charAt(0).toUpperCase();
  document.getElementById('user-avatar').textContent = initial;
  document.getElementById('nav-username').textContent = currentUser.username;
  document.getElementById('dashboard-username').textContent = currentUser.full_name;
}

function updateProfilePage() {
  if (!currentUser) return;
  
  const userAccounts = accounts.filter(a => a.user_id === currentUser.user_id);
  const userTransactions = transactions.filter(t => t.user_id === currentUser.user_id);
  const totalBalance = userAccounts.reduce((sum, acc) => sum + acc.balance, 0);

  document.getElementById('profile-avatar').textContent = currentUser.full_name.charAt(0).toUpperCase();
  document.getElementById('profile-name').textContent = currentUser.full_name;
  document.getElementById('profile-email').textContent = currentUser.email;
  document.getElementById('profile-fullname').textContent = currentUser.full_name;
  document.getElementById('profile-email-detail').textContent = currentUser.email;
  document.getElementById('profile-phone').textContent = currentUser.phone;
  document.getElementById('profile-since').textContent = formatDate(currentUser.created_at);
  document.getElementById('profile-accounts').textContent = userAccounts.length;
  document.getElementById('profile-balance').textContent = formatCurrency(totalBalance);
  document.getElementById('profile-transactions').textContent = userTransactions.length;
}

// Stats
function updateStats() {
  if (!currentUser) return;
  
  const userAccounts = accounts.filter(a => a.user_id === currentUser.user_id);
  const userTransactions = transactions.filter(t => t.user_id === currentUser.user_id);
  const totalBalance = userAccounts.reduce((sum, acc) => sum + acc.balance, 0);
  
  const thisMonth = new Date().getMonth();
  const monthTransactions = userTransactions.filter(t => new Date(t.date).getMonth() === thisMonth);
  const monthActivity = monthTransactions.reduce((sum, t) => sum + t.amount, 0);

  document.getElementById('total-accounts').textContent = userAccounts.length;
  document.getElementById('total-balance').textContent = formatCurrency(totalBalance);
  document.getElementById('total-transactions').textContent = userTransactions.length;
  document.getElementById('month-activity').textContent = formatCurrency(monthActivity);
}

// Dropdowns
function updateAccountDropdowns() {
  if (!currentUser) return;
  
  const userAccounts = accounts.filter(a => a.user_id === currentUser.user_id);
  const allAccounts = accounts; // All accounts in the system
  
  // Transaction account dropdown - only user's accounts
  const transSelect = document.getElementById('trans-account');
  if (transSelect) {
    transSelect.innerHTML = '<option value="">Choose an account</option>';
    userAccounts.forEach(acc => {
      const option = document.createElement('option');
      option.value = acc.account_number;
      option.textContent = `${acc.account_holder} (${acc.account_number}) - ${formatCurrency(acc.balance)}`;
      transSelect.appendChild(option);
    });
  }

  // Transfer From dropdown - only user's accounts
  const transferFromSelect = document.getElementById('transfer-from');
  if (transferFromSelect) {
    transferFromSelect.innerHTML = '<option value="">Choose an account</option>';
    userAccounts.forEach(acc => {
      const option = document.createElement('option');
      option.value = acc.account_number;
      option.textContent = `${acc.account_holder} (${acc.account_number}) - ${formatCurrency(acc.balance)}`;
      transferFromSelect.appendChild(option);
    });
  }

  // Transfer To dropdown - all accounts in the system
  const transferToSelect = document.getElementById('transfer-to');
  if (transferToSelect) {
    transferToSelect.innerHTML = '<option value="">Choose an account</option>';
    allAccounts.forEach(acc => {
      const option = document.createElement('option');
      option.value = acc.account_number;
      option.textContent = `${acc.account_holder} (${acc.account_number}) - Bank: ${acc.user_id.substring(0, 8)}...`;
      transferToSelect.appendChild(option);
    });
  }
}

// Render Accounts
function renderAccounts() {
  if (!currentUser) return;
  
  const container = document.getElementById('accounts-list');
  const userAccounts = accounts.filter(a => a.user_id === currentUser.user_id);

  if (userAccounts.length === 0) {
    container.innerHTML = `
      <div class="p-8 text-center text-gray-400">
        <svg class="w-16 h-16 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/>
        </svg>
        <p>No accounts yet. Create your first one!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = '';
  userAccounts.forEach(account => {
    const typeColors = {
      checking: 'bg-blue-100 text-blue-700',
      savings: 'bg-emerald-100 text-emerald-700',
      business: 'bg-purple-100 text-purple-700'
    };

    const card = document.createElement('div');
    card.className = 'p-4 hover:bg-gray-50 transition-all duration-300 transform hover:translate-x-2';
    card.style.animation = 'fadeIn 0.4s ease-out forwards';
    card.style.animationDelay = `${userAccounts.indexOf(account) * 0.1}s`;
    card.style.opacity = '0';
    card.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 gradient-bg rounded-xl flex items-center justify-center text-white font-bold icon-3d shimmer">
            ${account.account_holder.charAt(0).toUpperCase()}
          </div>
          <div>
            <p class="font-semibold text-gray-900">${account.account_holder}</p>
            <p class="text-sm text-gray-500">${account.account_number}</p>
          </div>
        </div>
        <div class="text-right">
          <p class="text-lg font-bold text-gray-900">${formatCurrency(account.balance)}</p>
          <span class="px-2 py-1 text-xs font-medium rounded-full capitalize ${typeColors[account.account_type]}">${account.account_type}</span>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

// Render Transactions
function renderTransactions() {
  if (!currentUser) return;
  
  const container = document.getElementById('transactions-list');
  const userTransactions = transactions.filter(t => t.user_id === currentUser.user_id).slice(0, 10);

  if (userTransactions.length === 0) {
    container.innerHTML = `
      <div class="p-8 text-center text-gray-400">
        <svg class="w-16 h-16 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
        </svg>
        <p>No transactions yet</p>
      </div>
    `;
    return;
  }

  const sortedTransactions = [...userTransactions].sort((a, b) => new Date(b.date) - new Date(a.date));
  container.innerHTML = '';

  sortedTransactions.forEach(trans => {
    const isPositive = trans.transaction_type === 'deposit' || trans.transaction_type === 'transfer_in';
    
    const row = document.createElement('div');
    row.className = 'p-4 hover:bg-gray-50 transition-all duration-300 transform hover:translate-x-2';
    row.style.animation = 'fadeIn 0.4s ease-out forwards';
    row.style.animationDelay = `${sortedTransactions.indexOf(trans) * 0.1}s`;
    row.style.opacity = '0';
    row.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 ${isPositive ? 'bg-emerald-100' : 'bg-red-100'} rounded-xl flex items-center justify-center icon-3d">
            <svg class="w-5 h-5 ${isPositive ? 'text-emerald-600' : 'text-red-600'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${isPositive ? 'M19 14l-7 7m0 0l-7-7m7 7V3' : 'M5 10l7-7m0 0l7 7m-7-7v18'}"/>
            </svg>
          </div>
          <div>
            <p class="font-medium text-gray-900 capitalize">${trans.transaction_type.replace('_', ' ')}</p>
            <p class="text-sm text-gray-500">${trans.description || 'No description'}</p>
          </div>
        </div>
        <div class="text-right">
          <p class="font-bold ${isPositive ? 'text-emerald-600' : 'text-red-600'}">${isPositive ? '+' : '-'}${formatCurrency(trans.amount)}</p>
          <p class="text-xs text-gray-500">${formatDate(trans.date)}</p>
        </div>
      </div>
    `;
    container.appendChild(row);
  });
}

// Create Account
document.getElementById('create-account-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!currentUser) return;
  if (recordCount >= 999) {
    showToast('Maximum limit reached', 'error');
    return;
  }

  const accountHolder = document.getElementById('account-holder').value.trim();
  const initialDeposit = parseFloat(document.getElementById('initial-deposit').value) || 0;

  // Validation
  if (!accountHolder) {
    showToast('Please enter account holder name', 'error');
    return;
  }

  if (initialDeposit < 0) {
    showToast('Initial deposit cannot be negative', 'error');
    return;
  }

  // Check for duplicate account names
  const userAccounts = accounts.filter(a => a.user_id === currentUser.user_id);
  if (userAccounts.some(a => a.account_holder.toLowerCase() === accountHolder.toLowerCase())) {
    showToast('You already have an account with this name', 'error');
    return;
  }

  const btn = document.getElementById('create-account-btn');
  btn.disabled = true;
  btn.innerHTML = '<div class="loading-spinner mx-auto"></div>';

  const accountData = {
    type: 'account',
    user_id: currentUser.user_id,
    username: '',
    email: '',
    password: '',
    full_name: '',
    phone: '',
    created_at: '',
    account_number: generateAccountNumber(),
    account_holder: accountHolder,
    account_type: document.getElementById('account-type').value,
    balance: initialDeposit,
    transaction_type: '',
    amount: 0,
    description: '',
    date: new Date().toISOString(),
    related_account: ''
  };

  const result = await window.dataSdk.create(accountData);
  
  btn.disabled = false;
  btn.innerHTML = 'Create Account';

  if (result.isOk) {
    hideModal('create-account-modal');
    document.getElementById('create-account-form').reset();
    showToast('✅ Account created successfully!');
  } else {
    showToast('Failed to create account', 'error');
  }
});

// Transaction
document.getElementById('transaction-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!currentUser) return;
  if (recordCount >= 999) {
    showToast('Maximum limit reached', 'error');
    return;
  }

  const accountNumber = document.getElementById('trans-account').value;
  const transType = document.getElementById('trans-type').value;
  const amount = parseFloat(document.getElementById('trans-amount').value);
  const description = document.getElementById('trans-description').value;

  // Validation
  if (!accountNumber) {
    showToast('Please select an account', 'error');
    return;
  }

  if (!amount || amount <= 0) {
    showToast('Please enter a valid amount', 'error');
    return;
  }

  if (amount > 100000) {
    showToast('Daily transaction limit is ₹100,000', 'error');
    return;
  }

  const account = accounts.find(a => a.account_number === accountNumber && a.user_id === currentUser.user_id);
  if (!account) {
    showToast('Please select an account', 'error');
    return;
  }

  if (transType === 'withdrawal' && amount > account.balance) {
    showToast('Insufficient funds', 'error');
    return;
  }

  const btn = document.getElementById('transaction-btn');
  btn.disabled = true;
  btn.innerHTML = '<div class="loading-spinner mx-auto"></div>';

  const newBalance = transType === 'deposit' ? account.balance + amount : account.balance - amount;
  const accountRecord = allData.find(d => d.__backendId === account.__backendId);
  
  const updateResult = await window.dataSdk.update({ ...accountRecord, balance: newBalance });

  if (updateResult.isOk) {
    const transData = {
      type: 'transaction',
      user_id: currentUser.user_id,
      username: '',
      email: '',
      password: '',
      full_name: '',
      phone: '',
      created_at: '',
      account_number: accountNumber,
      account_holder: account.account_holder,
      account_type: '',
      balance: 0,
      transaction_type: transType,
      amount: amount,
      description: description,
      date: new Date().toISOString(),
      related_account: ''
    };

    await window.dataSdk.create(transData);
    hideModal('transaction-modal');
    document.getElementById('transaction-form').reset();
    showToast('✅ ' + transType.charAt(0).toUpperCase() + transType.slice(1) + ' successful!');
  } else {
    showToast('Transaction failed', 'error');
  }

  btn.disabled = false;
  btn.innerHTML = 'Process';
});

// Transfer
document.getElementById('transfer-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!currentUser) return;
  if (recordCount >= 997) {
    showToast('Maximum limit reached', 'error');
    return;
  }

  const fromAccountNum = document.getElementById('transfer-from').value;
  const toAccountNum = document.getElementById('transfer-to').value;
  const amount = parseFloat(document.getElementById('transfer-amount').value);
  const note = document.getElementById('transfer-note').value;

  // Validation
  if (!fromAccountNum || !toAccountNum) {
    showToast('Please select both accounts', 'error');
    return;
  }

  if (fromAccountNum === toAccountNum) {
    showToast('Cannot transfer to same account', 'error');
    return;
  }

  if (!amount || amount <= 0) {
    showToast('Please enter a valid amount', 'error');
    return;
  }

  if (amount > 500000) {
    showToast('Daily transfer limit is ₹500,000', 'error');
    return;
  }

  const fromAccount = accounts.find(a => a.account_number === fromAccountNum);
  const toAccount = accounts.find(a => a.account_number === toAccountNum);

  if (!fromAccount || !toAccount) {
    showToast('Please select both accounts', 'error');
    return;
  }

  if (amount > fromAccount.balance) {
    showToast('Insufficient funds', 'error');
    return;
  }

  // Confirmation dialog
  const confirmed = confirm(`Confirm transfer of ${formatCurrency(amount)} from ${fromAccount.account_holder} to ${toAccount.account_holder}?`);
  if (!confirmed) return;

  const btn = document.getElementById('transfer-btn');
  btn.disabled = true;
  btn.innerHTML = '<div class="loading-spinner mx-auto"></div>';

  const fromRecord = allData.find(d => d.__backendId === fromAccount.__backendId);
  await window.dataSdk.update({ ...fromRecord, balance: fromAccount.balance - amount });

  const toRecord = allData.find(d => d.__backendId === toAccount.__backendId);
  await window.dataSdk.update({ ...toRecord, balance: toAccount.balance + amount });

  await window.dataSdk.create({
    type: 'transaction',
    user_id: currentUser.user_id,
    username: '',
    email: '',
    password: '',
    full_name: '',
    phone: '',
    created_at: '',
    account_number: fromAccountNum,
    account_holder: fromAccount.account_holder,
    account_type: '',
    balance: 0,
    transaction_type: 'transfer_out',
    amount: amount,
    description: note || `Transfer to ${toAccount.account_holder}`,
    date: new Date().toISOString(),
    related_account: toAccountNum
  });

  await window.dataSdk.create({
    type: 'transaction',
    user_id: currentUser.user_id,
    username: '',
    email: '',
    password: '',
    full_name: '',
    phone: '',
    created_at: '',
    account_number: toAccountNum,
    account_holder: toAccount.account_holder,
    account_type: '',
    balance: 0,
    transaction_type: 'transfer_in',
    amount: amount,
    description: note || `Transfer from ${fromAccount.account_holder}`,
    date: new Date().toISOString(),
    related_account: fromAccountNum
  });

  btn.disabled = false;
  btn.innerHTML = 'Transfer';
  hideModal('transfer-modal');
  document.getElementById('transfer-form').reset();
  showToast('✅ Transfer completed successfully!');
});

// Data Handler
const dataHandler = {
  onDataChanged(data) {
    allData = data;
    recordCount = data.length;
    
    users = data.filter(d => d.type === 'user');
    accounts = data.filter(d => d.type === 'account').map(d => ({
      ...d,
      balance: Number(d.balance) || 0
    }));
    transactions = data.filter(d => d.type === 'transaction').map(d => ({
      ...d,
      amount: Number(d.amount) || 0
    }));

    if (currentUser) {
      updateStats();
      updateAccountDropdowns();
      renderAccounts();
      renderTransactions();
    }
  }
};

// Config Handler
async function onConfigChange(config) {
  const bankName = config.bank_name || defaultConfig.bank_name;
  const tagline = config.tagline || defaultConfig.tagline;
  const heroTitle = config.hero_title || defaultConfig.hero_title;
  const heroSubtitle = config.hero_subtitle || defaultConfig.hero_subtitle;

  document.getElementById('nav-bank-name').textContent = bankName;
  document.getElementById('nav-tagline').textContent = tagline;
  document.getElementById('hero-title').textContent = heroTitle;
  document.getElementById('hero-subtitle').textContent = heroSubtitle;
}

// Initialize
async function init() {
  if (window.elementSdk) {
    await window.elementSdk.init({
      defaultConfig,
      onConfigChange,
      mapToCapabilities: () => ({
        recolorables: [],
        borderables: [],
        fontEditable: undefined,
        fontSizeable: undefined
      }),
      mapToEditPanelValues: (config) => new Map([
        ['bank_name', config.bank_name || defaultConfig.bank_name],
        ['tagline', config.tagline || defaultConfig.tagline],
        ['hero_title', config.hero_title || defaultConfig.hero_title],
        ['hero_subtitle', config.hero_subtitle || defaultConfig.hero_subtitle]
      ])
    });
  }

  if (!window.dataSdk) throw new Error('Data SDK failed to load. Check the _sdk folder.');
  const result = await window.dataSdk.init(dataHandler);
  if (!result?.isOk) throw new Error(result?.error || 'Storage initialization failed');
  authReady = true;
}

init().catch(error => showToast(error.message, 'error'));
