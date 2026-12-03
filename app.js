/* Finance · Fases 1 y 2: cuentas y registro de movimientos. */
(() => {
  'use strict';

  const STORAGE_KEY = 'finanzas_app_v1';
  const DEFAULT_CATEGORIES = ['Comida', 'Transporte', 'Sublimación', 'Gustos', 'Servicios', 'Otros'];
  const DEFAULT_ACCOUNTS = [
    { id: 'efectivo', name: 'Efectivo', balance: 0, color: '#10b981' },
    { id: 'nequi', name: 'Nequi', balance: 0, color: '#6366f1' },
    { id: 'cuenta-nu', name: 'Cuenta Nu', balance: 0, color: '#a855f7' },
    { id: 'bancolombia', name: 'Bancolombia', balance: 0, color: '#eab308' }
  ];
  const BANK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18M5 10v8m4-8v8m6-8v8m4-8v8M3 21h18M12 3 3 8v2h18V8l-9-5Z"></path></svg>';
  const WALLET_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v15H6.5A2.5 2.5 0 0 1 4 16.5v-10Z"></path><path d="M4 7h13a3 3 0 0 1 3 3v.5h-5a2.5 2.5 0 0 0 0 5h5v.5a3 3 0 0 1-3 3M15 13h.01"></path></svg>';
  const BOX_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"></path><path d="m4.3 7.6 7.7 4.5 7.7-4.5M12 12v9M8 5.3l8 4.6"></path></svg>';

  const els = {
    total: document.querySelector('#total-balance'), list: document.querySelector('#account-list'),
    count: document.querySelector('#account-count'), backdrop: document.querySelector('#modal-backdrop'),
    accountDialog: document.querySelector('#account-dialog'), resetDialog: document.querySelector('#reset-dialog'),
    transactionDialog: document.querySelector('#transaction-dialog'),
    form: document.querySelector('#account-form'), name: document.querySelector('#account-name'),
    balance: document.querySelector('#account-balance'), error: document.querySelector('#form-error'),
    title: document.querySelector('#dialog-title'), eyebrow: document.querySelector('#dialog-eyebrow'),
    save: document.querySelector('#save-account'), remove: document.querySelector('#delete-account'),
    toast: document.querySelector('#toast'), theme: document.querySelector('#theme-toggle'),
    transactionForm: document.querySelector('#transaction-form'), transactionAmount: document.querySelector('#transaction-amount'),
    transactionAccount: document.querySelector('#transaction-account'), transactionDestination: document.querySelector('#transaction-destination'),
    transactionCategory: document.querySelector('#transaction-category'), transactionNote: document.querySelector('#transaction-note'),
    transactionError: document.querySelector('#transaction-error'), accountFieldGroup: document.querySelector('#account-field-group'),
    destinationFieldGroup: document.querySelector('#destination-field-group'), categoryFieldGroup: document.querySelector('#category-field-group'),
    transactionAccountLabel: document.querySelector('#transaction-account-label')
  };
  let state;
  let editingId = null;
  let toastTimer;
  let lastFocused = null;
  let transactionMode = 'expense';

  function createId() {
    return globalThis.crypto?.randomUUID?.() || `cuenta-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function initialState() {
    return { accounts: DEFAULT_ACCOUNTS.map(account => ({ ...account })), transactions: [], categories: [...DEFAULT_CATEGORIES] };
  }

  // Mantiene las propiedades existentes y solo completa claves que falten.
  function loadState() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      const fresh = initialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Los datos guardados no tienen un formato válido.');
    const normalized = { ...parsed };
    if (!Array.isArray(normalized.accounts)) normalized.accounts = [];
    if (!Array.isArray(normalized.transactions)) normalized.transactions = [];
    if (!Array.isArray(normalized.categories)) normalized.categories = [...DEFAULT_CATEGORIES];
    return normalized;
  }

  function persist(nextState = state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      return true;
    } catch (error) {
      showToast('No se pudieron guardar los cambios en este dispositivo.');
      return false;
    }
  }

  function formatCop(value) {
    const amount = typeof value === 'bigint' ? value : (Number.isSafeInteger(value) ? value : 0);
    return `$ ${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(amount)}`;
  }

  function safeBalance(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  }

  function iconFor(account) {
    const name = String(account.name || '').toLocaleLowerCase('es');
    if (name.includes('efectivo') || name.includes('billetera')) return WALLET_ICON;
    if (name.includes('cajita') || name.includes('ahorro')) return BOX_ICON;
    return BANK_ICON;
  }

  function render() {
    const accounts = state.accounts;
    const total = accounts.reduce((sum, account) => sum + BigInt(safeBalance(account.balance)), 0n);
    els.total.textContent = formatCop(total);
    els.count.textContent = String(accounts.length);
    els.list.replaceChildren();
    if (accounts.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'Aún no tienes cuentas. Crea una para empezar.';
      els.list.append(empty);
    }
    accounts.forEach(account => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'account-card';
      button.setAttribute('aria-label', `${account.name}, saldo ${formatCop(safeBalance(account.balance))}. Editar cuenta.`);
      const color = validColor(account.color) ? account.color : '#10b981';
      button.style.setProperty('--account-color', color);
      button.style.setProperty('--account-soft', `${color}1c`);
      button.innerHTML = `<span class="account-icon">${iconFor(account)}</span><span class="account-copy"><span class="account-name"></span><span class="account-kind">${/cajita/i.test(String(account.name)) ? 'Cajita' : 'Cuenta'}</span></span><span class="account-end"><span class="account-balance"></span><svg class="chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 18 6-6-6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg></span>`;
      button.querySelector('.account-name').textContent = String(account.name || 'Cuenta');
      button.querySelector('.account-balance').textContent = formatCop(safeBalance(account.balance));
      button.addEventListener('click', () => openAccountDialog(account.id));
      els.list.append(button);
    });
  }

  function validColor(value) { return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value); }

  function openDialog(dialog) {
    lastFocused = document.activeElement;
    els.backdrop.hidden = false;
    dialog.hidden = false;
    document.body.classList.add('modal-open');
    const focusable = dialog.querySelector('input, button:not([hidden])');
    focusable?.focus();
  }

  function closeDialog() {
    els.backdrop.hidden = true;
    els.accountDialog.hidden = true;
    els.resetDialog.hidden = true;
    els.transactionDialog.hidden = true;
    document.body.classList.remove('modal-open');
    els.error.hidden = true;
    els.transactionError.hidden = true;
    lastFocused?.focus?.();
  }

  function openAccountDialog(id = null) {
    editingId = id;
    const account = id ? state.accounts.find(item => item.id === id) : null;
    els.form.reset();
    els.error.hidden = true;
    els.title.textContent = account ? 'Editar cuenta' : 'Nueva cuenta / cajita';
    els.eyebrow.textContent = account ? (account.isPocket ? 'CAJITA' : 'CUENTA') : 'NUEVA CUENTA';
    els.name.value = account?.name || '';
    els.balance.value = account ? String(safeBalance(account.balance)) : '0';
    els.save.textContent = account ? 'Guardar cambios' : 'Crear cuenta';
    els.remove.hidden = !account;
    openDialog(els.accountDialog);
  }

  function parseAmount(raw) {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) return null;
    const amount = Number(cleaned);
    return Number.isSafeInteger(amount) ? amount : null;
  }

  function showError(message) {
    els.error.textContent = message;
    els.error.hidden = false;
  }

  function saveAccount(event) {
    event.preventDefault();
    const name = els.name.value.trim();
    const balance = parseAmount(els.balance.value);
    if (!name) return showError('Escribe un nombre para la cuenta.');
    if (balance === null) return showError('Escribe un saldo válido en pesos, usando solo números.');
    if (editingId) {
      const index = state.accounts.findIndex(account => account.id === editingId);
      if (index < 0) return closeDialog();
      state.accounts[index] = { ...state.accounts[index], name, balance };
    } else {
      state.accounts.push({ id: createId(), name, balance, color: '#10b981' });
    }
    if (persist()) { render(); closeDialog(); showToast(editingId ? 'Cuenta actualizada.' : 'Cuenta creada.'); }
  }

  function deleteAccount() {
    const account = state.accounts.find(item => item.id === editingId);
    if (!account) return closeDialog();
    if (safeBalance(account.balance) !== 0) return showError('Para eliminarla, primero actualiza su saldo a $ 0.');
    state.accounts = state.accounts.filter(item => item.id !== editingId);
    if (persist()) { render(); closeDialog(); showToast('Cuenta eliminada.'); }
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2600);
  }

  function resetData() {
    state = initialState();
    if (persist()) { render(); closeDialog(); showToast('Datos de prueba reiniciados.'); }
  }

  function initializeTheme() {
    const theme = state.theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    updateThemeLabel(theme);
  }

  function updateThemeLabel(theme) {
    els.theme.setAttribute('aria-label', theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  }

  document.querySelector('#add-account').addEventListener('click', () => openAccountDialog());
  document.querySelector('#open-reset').addEventListener('click', () => openDialog(els.resetDialog));
  document.querySelector('#confirm-reset').addEventListener('click', resetData);
  document.querySelector('#quick-add').addEventListener('click', openTransactionDialog);
  els.form.addEventListener('submit', saveAccount);
  els.transactionForm.addEventListener('submit', saveTransaction);
  els.remove.addEventListener('click', deleteAccount);
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => setTransactionMode(button.dataset.mode)));
  els.transactionAccount.addEventListener('change', updateDestinationOptions);
  els.transactionAmount.addEventListener('input', () => {
    els.transactionAmount.value = els.transactionAmount.value.replace(/\D/g, '');
    els.transactionError.hidden = true;
  });
  els.backdrop.addEventListener('click', event => { if (event.target === els.backdrop) closeDialog(); });
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', closeDialog));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !els.backdrop.hidden) closeDialog(); });
  els.theme.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    updateThemeLabel(theme);
  });

  function setTransactionMode(mode) {
    transactionMode = ['expense', 'income', 'transfer'].includes(mode) ? mode : 'expense';
    document.querySelectorAll('[data-mode]').forEach(button => {
      const selected = button.dataset.mode === transactionMode;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const isTransfer = transactionMode === 'transfer';
    els.transactionAccountLabel.textContent = isTransfer ? 'Cuenta Origen' : 'Cuenta';
    els.destinationFieldGroup.hidden = !isTransfer;
    els.categoryFieldGroup.hidden = isTransfer;
    els.transactionError.hidden = true;
    updateDestinationOptions();
  }

  function fillSelect(select, items, placeholder, selectedValue = '') {
    select.replaceChildren();
    const prompt = document.createElement('option');
    prompt.value = '';
    prompt.textContent = placeholder;
    select.append(prompt);
    items.forEach(item => {
      const option = document.createElement('option');
      option.value = item.value;
      option.textContent = item.label;
      select.append(option);
    });
    if (items.some(item => item.value === selectedValue)) select.value = selectedValue;
  }

  function populateTransactionFields() {
    const accountOptions = state.accounts.map(account => ({ value: account.id, label: account.name }));
    const oldAccount = els.transactionAccount.value || state.accounts[0]?.id || '';
    const oldDestination = els.transactionDestination.value;
    const oldCategory = els.transactionCategory.value || state.categories[0] || '';
    fillSelect(els.transactionAccount, accountOptions, accountOptions.length ? 'Elige una cuenta' : 'Crea una cuenta primero', oldAccount);
    fillSelect(els.transactionCategory, state.categories.map(category => ({ value: category, label: category })), 'Elige una categoría', oldCategory);
    fillSelect(els.transactionDestination, accountOptions, accountOptions.length ? 'Elige cuenta destino' : 'Crea una cuenta primero', oldDestination);
    updateDestinationOptions();
  }

  function updateDestinationOptions() {
    const origin = els.transactionAccount.value;
    const currentDestination = els.transactionDestination.value;
    const destinations = state.accounts.filter(account => account.id !== origin).map(account => ({ value: account.id, label: account.name }));
    const selectedDestination = destinations.some(item => item.value === currentDestination) ? currentDestination : (destinations[0]?.value || '');
    fillSelect(els.transactionDestination, destinations, destinations.length ? 'Elige cuenta destino' : 'Necesitas otra cuenta', selectedDestination);
  }

  function openTransactionDialog() {
    els.transactionForm.reset();
    els.transactionError.hidden = true;
    transactionMode = 'expense';
    populateTransactionFields();
    setTransactionMode('expense');
    openDialog(els.transactionDialog);
    requestAnimationFrame(() => els.transactionAmount.focus());
  }

  function showTransactionError(message) {
    els.transactionError.textContent = message;
    els.transactionError.hidden = false;
  }

  function saveTransaction(event) {
    event.preventDefault();
    const amount = parseAmount(els.transactionAmount.value);
    if (amount === null || amount <= 0) return showTransactionError('Escribe un monto mayor que $ 0.');
    const accountId = els.transactionAccount.value;
    const sourceIndex = state.accounts.findIndex(account => account.id === accountId);
    if (!accountId || sourceIndex < 0) return showTransactionError('Selecciona una cuenta válida.');

    const toAccountId = transactionMode === 'transfer' ? els.transactionDestination.value : null;
    if (transactionMode === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      return showTransactionError('Elige una cuenta destino distinta de la cuenta origen.');
    }
    const category = transactionMode === 'transfer' ? null : els.transactionCategory.value;
    if (transactionMode !== 'transfer' && !category) return showTransactionError('Selecciona una categoría.');

    const nextAccounts = state.accounts.map(account => ({ ...account }));
    const currentBalance = safeBalance(nextAccounts[sourceIndex].balance);
    if ((transactionMode === 'expense' || transactionMode === 'transfer') && currentBalance < amount) {
      return showTransactionError(`Saldo insuficiente en ${nextAccounts[sourceIndex].name}. Disponible: ${formatCop(currentBalance)}.`);
    }

    if (transactionMode === 'expense' || transactionMode === 'transfer') {
      nextAccounts[sourceIndex].balance = currentBalance - amount;
    }
    if (transactionMode === 'income') {
      const updated = currentBalance + amount;
      if (!Number.isSafeInteger(updated)) return showTransactionError('El saldo superaría el límite permitido para una cuenta.');
      nextAccounts[sourceIndex].balance = updated;
    }
    if (transactionMode === 'transfer') {
      const destinationIndex = nextAccounts.findIndex(account => account.id === toAccountId);
      if (destinationIndex < 0) return showTransactionError('Selecciona una cuenta destino válida.');
      const destinationBalance = safeBalance(nextAccounts[destinationIndex].balance) + amount;
      if (!Number.isSafeInteger(destinationBalance)) return showTransactionError('El saldo destino superaría el límite permitido para una cuenta.');
      nextAccounts[destinationIndex].balance = destinationBalance;
    }

    const transaction = {
      id: createId(), type: transactionMode, amount, accountId, toAccountId,
      category, note: els.transactionNote.value.trim(), date: new Date().toISOString()
    };
    const nextState = { ...state, accounts: nextAccounts, transactions: [...state.transactions, transaction] };
    if (persist(nextState)) {
      state = nextState;
      render();
      closeDialog();
      showToast(transactionMode === 'transfer' ? 'Transferencia guardada.' : transactionMode === 'income' ? 'Ingreso guardado.' : 'Gasto guardado.');
    }
  }

  try {
    state = loadState();
    initializeTheme();
    render();
  } catch (error) {
    document.querySelector('#accounts-title').textContent = 'No se pudieron cargar tus cuentas';
    document.querySelector('#account-list').textContent = 'Los datos guardados no se modificaron. Revisa el almacenamiento del navegador para continuar.';
    document.querySelector('#add-account').disabled = true;
    console.error(error);
  }
})();
