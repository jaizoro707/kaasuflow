    (function () {
      'use strict';

      const STORAGE_KEY = 'kaasuflow_state_v2';
      const MAX_TRANSACTIONS = 5000;
      const MAX_TEXT_LENGTH = 60;
      const MAX_AMOUNT = 1000000000;
      const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

      const CURRENCIES = {
        INR: { symbol: '₹', locale: 'en-IN' },
        USD: { symbol: '$', locale: 'en-US' },
        EUR: { symbol: '€', locale: 'de-DE' },
        GBP: { symbol: '£', locale: 'en-GB' }
      };

      const WALLETS = [
        { id: 'Cash', emoji: '💵' },
        { id: 'Credit Card', emoji: '💳' },
        { id: 'Bank', emoji: '🏦' }
      ];

      const EXPENSE_CATS = [
        { id: 'Food', emoji: '🍽️', color: '#F59E0B' },
        { id: 'Grocery', emoji: '🛒', color: '#84CC16' },
        { id: 'Travel', emoji: '🚗', color: '#38BDF8' },
        { id: 'Petrol', emoji: '⛽', color: '#F97316' },
        { id: 'Bills', emoji: '⚡', color: '#A78BFA' },
        { id: 'Shopping', emoji: '🛍️', color: '#F43F5E' },
        { id: 'Medicines', emoji: '💊', color: '#10B981' },
        { id: 'Entertainment', emoji: '🎬', color: '#EC4899' },
        { id: 'Education', emoji: '📚', color: '#6366F1' },
        { id: 'Other', emoji: '📦', color: '#94A3B8' }
      ];

      const INCOME_CATS = [
        { id: 'Salary', emoji: '💼', color: '#10B981' },
        { id: 'Freelance', emoji: '💻', color: '#14B8A6' },
        { id: 'Business', emoji: '📈', color: '#22C55E' },
        { id: 'Gift', emoji: '🎁', color: '#84CC16' },
        { id: 'Refund', emoji: '↩️', color: '#38BDF8' },
        { id: 'Interest', emoji: '🏦', color: '#06B6D4' },
        { id: 'Rental', emoji: '🏠', color: '#A78BFA' },
        { id: 'Other', emoji: '✨', color: '#94A3B8' }
      ];

      function migrateCategoryName(cat) {
        if (cat === 'Fun') return 'Entertainment';
        if (cat === 'Health') return 'Medicines';
        return cat;
      }

      function migrateWalletName(w) {
        if (w === 'UPI') return 'Credit Card';
        return w;
      }

      const THEMES = [
        { id: 'obsidian', name: 'Obsidian', hex: '#050609', isDark: true, swatch: 'linear-gradient(135deg, #475569 0%, #0F172A 60%, #050609 100%)', dot: 'linear-gradient(135deg, #E2E8F0, #475569)' },
        { id: 'frost', name: 'Frost', hex: '#EEF2F8', isDark: false, swatch: 'linear-gradient(135deg, #FFFFFF 0%, #DCE6F4 60%, #B8CBE3 100%)', dot: 'linear-gradient(135deg, #FFFFFF, #94A3B8)' },
        { id: 'ocean', name: 'Ocean', hex: '#040B14', isDark: true, swatch: 'linear-gradient(135deg, #38BDF8 0%, #0369A1 55%, #040B14 100%)', dot: 'linear-gradient(135deg, #7DD3FC, #0284C7)' },
        { id: 'emerald', name: 'Emerald', hex: '#04100C', isDark: true, swatch: 'linear-gradient(135deg, #34D399 0%, #047857 55%, #04100C 100%)', dot: 'linear-gradient(135deg, #6EE7B7, #059669)' },
        { id: 'aurora', name: 'Aurora', hex: '#090612', isDark: true, swatch: 'linear-gradient(135deg, #C084FC 0%, #DB2777 55%, #090612 100%)', dot: 'linear-gradient(135deg, #E9D5FF, #A855F7)' }
      ];

      const CUSTOM_EMOJIS = ['☕', '🏋️', '📱', '🏠', '🎮', '🐶', '💇', '✈️', '💡', '🧴', '🎁', '🔧', '🍕', '🎵', '💎', '🧾'];
      const CUSTOM_COLORS = ['#38BDF8', '#10B981', '#F59E0B', '#F43F5E', '#A78BFA', '#EC4899', '#84CC16', '#94A3B8'];

      function migrateThemeName(t) {
        if (t === 'dark') return 'obsidian';
        if (t === 'light') return 'frost';
        return THEMES.some(th => th.id === t) ? t : 'obsidian';
      }

      function getThemeInfo(id) {
        const nid = migrateThemeName(id);
        return THEMES.find(th => th.id === nid) || THEMES[0];
      }

      function sanitizeCustomCats(raw) {
        const safe = { expense: [], income: [] };
        if (!raw || typeof raw !== 'object') return safe;
        ['expense', 'income'].forEach(type => {
          const builtIns = (type === 'expense' ? EXPENSE_CATS : INCOME_CATS).map(c => c.id.toLowerCase());
          const seen = new Set(builtIns);
          const list = Array.isArray(raw[type]) ? raw[type] : [];
          list.forEach(c => {
            if (!c || !c.id) return;
            const id = String(c.id).trim().slice(0, 20);
            const key = id.toLowerCase();
            if (!id || seen.has(key)) return;
            seen.add(key);
            safe[type].push({
              id,
              emoji: CUSTOM_EMOJIS.includes(String(c.emoji || '')) ? String(c.emoji) : '🏷️',
              color: /^#[0-9a-fA-F]{6}$/.test(String(c.color || '')) ? String(c.color) : '#38BDF8',
              custom: true
            });
          });
        });
        return safe;
      }

      function sanitizeText(value, maxLength = MAX_TEXT_LENGTH) {
        return String(value == null ? '' : value)
          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
          .trim()
          .slice(0, maxLength);
      }

      function sanitizeAmount(value) {
        const amount = Number(value);
        return Number.isFinite(amount) && amount > 0
          ? Math.min(Math.round(amount * 100) / 100, MAX_AMOUNT)
          : 0;
      }

      function sanitizeDate(value) {
        const date = sanitizeText(value, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return todayISO();
        const [year, month, day] = date.split('-').map(Number);
        const parsed = new Date(Date.UTC(year, month - 1, day));
        return parsed.getUTCFullYear() === year &&
          parsed.getUTCMonth() === month - 1 &&
          parsed.getUTCDate() === day
          ? date
          : todayISO();
      }

      function sanitizeTransactions(raw) {
        if (!Array.isArray(raw)) return [];
        const validWallets = WALLETS.map(w => w.id);
        return raw
          .filter(t => t && typeof t === 'object')
          .slice(0, MAX_TRANSACTIONS)
          .map((t, i) => {
            const type = t.type === 'income' ? 'income' : 'expense';
            const amount = sanitizeAmount(t.amount);
            if (!amount) return null;
            const wallet = migrateWalletName(sanitizeText(t.wallet, 20));
            const category = migrateCategoryName(sanitizeText(t.category, 20));
            return {
              id: sanitizeText(t.id, 80) || `restored_${Date.now()}_${i}`,
              type,
              amount,
              category: category || 'Other',
              wallet: validWallets.includes(wallet) ? wallet : 'Cash',
              date: sanitizeDate(t.date),
              note: sanitizeText(t.note)
            };
          })
          .filter(Boolean);
      }

      function sanitizeBudgets(raw, walletBudgets = false) {
        const safe = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return safe;
        Object.keys(raw).slice(0, walletBudgets ? 20 : 100).forEach(key => {
          const value = sanitizeAmount(raw[key]);
          if (!value) return;
          if (walletBudgets) {
            const wallet = migrateWalletName(sanitizeText(key, 20));
            if (WALLETS.some(w => w.id === wallet)) {
              safe[wallet] = Math.min(sanitizeAmount((safe[wallet] || 0) + value), MAX_AMOUNT);
            }
          } else {
            const category = migrateCategoryName(sanitizeText(key, 20));
            if (category) {
              safe[category] = Math.min(sanitizeAmount((safe[category] || 0) + value), MAX_AMOUNT);
            }
          }
        });
        return safe;
      }

      function getExpenseCats() {
        return EXPENSE_CATS.concat((state && state.customCategories && state.customCategories.expense) || []);
      }

      function getIncomeCats() {
        return INCOME_CATS.concat((state && state.customCategories && state.customCategories.income) || []);
      }

      function getCatInfo(catId) {
        const all = getExpenseCats().concat(getIncomeCats());
        return all.find(c => c.id === catId) || { id: catId, emoji: '🏷️', color: '#94A3B8' };
      }

      function isCustomCategory(type, catId) {
        const list = (state.customCategories && state.customCategories[type]) || [];
        return list.some(c => c.id === catId);
      }

      function todayISO() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }

      function offsetDateISO(daysAgo) {
        const d = new Date();
        d.setDate(d.getDate() - daysAgo);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }

      function defaultState() {
        return {
          theme: 'obsidian',
          currency: 'INR',
          defaultWallet: 'Cash',
          hideBalance: false,
          monthlyBudget: 0,
          walletBudgets: {},
          categoryBudgets: {},
          customCategories: { expense: [], income: [] },
          transactions: []
        };
      }

      let state = loadState();
      let activeTab = 'home';
      let activeFilter = 'All';
      let activeWalletFilter = 'All';
      let budgetSelectedWallet = 'All';
      let searchQuery = '';
      let editingTxId = null;
      let formType = 'expense';
      let formCategory = 'Food';
      let editingBudgetTarget = null; // null => overall, 'wallet:Cash' => wallet, string => category
      let statsMonthOffset = 0; // 0 = current month
      let catFormType = 'expense';
      let catFormEmoji = CUSTOM_EMOJIS[0];
      let catFormColor = CUSTOM_COLORS[0];
      let returnToTxSheetAfterCat = false;
      let stmtParsedItems = [];

      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return defaultState();
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return defaultState();
          return Object.assign(defaultState(), parsed, {
            theme: migrateThemeName(parsed.theme),
            currency: CURRENCIES[parsed.currency] ? parsed.currency : 'INR',
            defaultWallet: WALLETS.some(w => w.id === migrateWalletName(parsed.defaultWallet))
              ? migrateWalletName(parsed.defaultWallet)
              : 'Cash',
            hideBalance: Boolean(parsed.hideBalance),
            monthlyBudget: sanitizeAmount(parsed.monthlyBudget),
            walletBudgets: sanitizeBudgets(parsed.walletBudgets, true),
            categoryBudgets: sanitizeBudgets(parsed.categoryBudgets),
            customCategories: sanitizeCustomCats(parsed.customCategories),
            transactions: sanitizeTransactions(parsed.transactions)
          });
        } catch (e) {
          return defaultState();
        }
      }

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          return true;
        } catch (e) {
          showToast('Could not save data on this device');
          return false;
        }
      }

      function haptic() {
        try {
          if (window.AndroidBridge && window.AndroidBridge.haptic) {
            window.AndroidBridge.haptic();
          }
        } catch (e) {}
      }

      function notifyThemeBridge(theme) {
        const info = getThemeInfo(theme);
        document.getElementById('meta-theme-color').setAttribute('content', info.hex);
        try {
          if (window.AndroidBridge && window.AndroidBridge.setThemeHex) {
            window.AndroidBridge.setThemeHex(info.hex, info.isDark);
          } else if (window.AndroidBridge && window.AndroidBridge.setTheme) {
            window.AndroidBridge.setTheme(info.isDark);
          }
        } catch (e) {}
      }

      function formatMoney(num, signed) {
        const cfg = CURRENCIES[state.currency] || CURRENCIES.INR;
        const abs = Math.abs(Number(num) || 0);
        const formatted = abs.toLocaleString(cfg.locale, {
          minimumFractionDigits: abs % 1 !== 0 ? 2 : 0,
          maximumFractionDigits: 2
        });
        if (signed) {
          return `${num < 0 ? '−' : '+'}${cfg.symbol}${formatted}`;
        }
        return `${num < 0 ? '−' : ''}${cfg.symbol}${formatted}`;
      }

      function compactMoney(num) {
        const cfg = CURRENCIES[state.currency] || CURRENCIES.INR;
        const abs = Math.abs(Number(num) || 0);
        if (abs >= 100000) return `${num < 0 ? '−' : ''}${cfg.symbol}${(abs / 1000).toFixed(0)}k`;
        if (abs >= 10000) return `${num < 0 ? '−' : ''}${cfg.symbol}${(abs / 1000).toFixed(1)}k`;
        return formatMoney(num, false);
      }

      function escapeHtml(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      let toastTimer = null;
      function showToast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
      }

      function applyTheme() {
        const info = getThemeInfo(state.theme);
        state.theme = info.id;
        document.documentElement.setAttribute('data-theme', info.id);
        const dot = document.getElementById('theme-pill-dot');
        if (dot) dot.style.background = info.dot;
        const label = document.getElementById('theme-label');
        if (label) label.textContent = info.name;
        const grid = document.getElementById('theme-grid');
        if (grid) {
          grid.querySelectorAll('.theme-card').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.themeId === info.id);
          });
        }
        notifyThemeBridge(info.id);
      }

      function setTheme(themeId) {
        const info = getThemeInfo(themeId);
        if (state.theme === info.id) return;
        haptic();
        const root = document.documentElement;
        root.classList.add('theme-switching');
        state.theme = info.id;
        applyTheme();
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            root.classList.remove('theme-switching');
            saveState();
          });
        });
      }

      function toggleTheme() {
        const idx = THEMES.findIndex(t => t.id === getThemeInfo(state.theme).id);
        const next = THEMES[(idx + 1) % THEMES.length];
        setTheme(next.id);
        showToast(`${next.name} theme`);
      }

      function currentMonthKey(offset = 0) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() + offset);
        return {
          key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
          label: d.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
          short: d.toLocaleString('en-US', { month: 'short' })
        };
      }

      function formatDateGroup(dateStr) {
        const t = todayISO();
        const y = offsetDateISO(1);
        if (dateStr === t) return 'Today';
        if (dateStr === y) return 'Yesterday';
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
      }

      function renderHome() {
        const nowKey = currentMonthKey(0).key;
        const tIso = todayISO();

        const scoped = activeWalletFilter === 'All'
          ? state.transactions
          : state.transactions.filter(t => t.wallet === activeWalletFilter);

        let totalIncome = 0, totalExpense = 0;
        let monthIncome = 0, monthExpense = 0;
        let todayNet = 0;

        scoped.forEach(t => {
          const amt = Number(t.amount) || 0;
          if (t.type === 'income') {
            totalIncome += amt;
            if ((t.date || '').startsWith(nowKey)) monthIncome += amt;
            if (t.date === tIso) todayNet += amt;
          } else {
            totalExpense += amt;
            if ((t.date || '').startsWith(nowKey)) monthExpense += amt;
            if (t.date === tIso) todayNet -= amt;
          }
        });

        const balance = totalIncome - totalExpense;
        const savedPct = monthIncome > 0 ? Math.max(0, Math.round(((monthIncome - monthExpense) / monthIncome) * 100)) : 0;

        document.getElementById('wallet-cycle-btn').textContent = activeWalletFilter === 'All' ? 'All Wallets' : `${activeWalletFilter} Wallet`;
        document.getElementById('balance-caption-text').textContent = activeWalletFilter === 'All' ? 'Total Balance' : `${activeWalletFilter} Balance`;
        document.getElementById('balance-amount').textContent = state.hideBalance ? '••••••' : formatMoney(balance, false);
        document.getElementById('metric-income').textContent = state.hideBalance ? '•••' : compactMoney(monthIncome);
        document.getElementById('metric-expense').textContent = state.hideBalance ? '•••' : compactMoney(monthExpense);
        document.getElementById('metric-saved').textContent = `${savedPct}%`;
        const todayEl = document.getElementById('metric-today');
        todayEl.textContent = state.hideBalance ? '•••' : (todayNet === 0 ? formatMoney(0) : (todayNet > 0 ? '+' : '−') + compactMoney(Math.abs(todayNet)));
        todayEl.className = 'metric-val tabular ' + (todayNet > 0 ? 'val-income' : todayNet < 0 ? 'val-expense' : '');

        // Eye icon
        document.getElementById('eye-icon').innerHTML = state.hideBalance
          ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
          : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';

        // Monthly budget strip
        const allMonthExp = state.transactions
          .filter(t => t.type === 'expense' && (t.date || '').startsWith(nowKey))
          .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
        const cap = Number(state.monthlyBudget) || 0;
        const pct = cap > 0 ? Math.min(100, (allMonthExp / cap) * 100) : 0;
        document.getElementById('home-budget-title').textContent = cap > 0 && allMonthExp > cap ? 'Over Monthly Budget' : 'Monthly Budget';
        document.getElementById('home-budget-nums').textContent = `${formatMoney(allMonthExp)} / ${formatMoney(cap)}`;
        const fill = document.getElementById('home-budget-fill');
        fill.style.width = `${pct}%`;
        fill.classList.toggle('over', cap > 0 && allMonthExp > cap);

        // Filter chips
        const customChipNames = ((state.customCategories && state.customCategories.expense) || [])
          .concat((state.customCategories && state.customCategories.income) || [])
          .map(c => c.id);
        const chips = ['All', 'Income', 'Expense', 'Food', 'Grocery', 'Petrol', 'Travel', 'Bills', 'Shopping', 'Medicines', 'Entertainment', 'Salary'].concat(
          customChipNames.filter(n => !['Food', 'Grocery', 'Petrol', 'Travel', 'Bills', 'Shopping', 'Medicines', 'Entertainment', 'Salary'].includes(n))
        );
        const chipsEl = document.getElementById('filter-chips');
        chipsEl.innerHTML = chips.map(c =>
          `<button class="chip${activeFilter === c ? ' active' : ''}" data-filter="${escapeHtml(c)}" type="button">${escapeHtml(c)}</button>`
        ).join('');
        chipsEl.querySelectorAll('.chip').forEach(btn => {
          btn.addEventListener('click', () => {
            activeFilter = btn.dataset.filter;
            renderHome();
          });
        });

        // Filtered transactions
        const q = searchQuery.trim().toLowerCase();
        const filtered = scoped
          .filter(t => {
            if (activeFilter === 'Income') return t.type === 'income';
            if (activeFilter === 'Expense') return t.type === 'expense';
            if (activeFilter !== 'All') return t.category === activeFilter;
            return true;
          })
          .filter(t => {
            if (!q) return true;
            return (t.note || '').toLowerCase().includes(q)
              || (t.category || '').toLowerCase().includes(q)
              || (t.wallet || '').toLowerCase().includes(q);
          })
          .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.id).localeCompare(String(a.id)));

        document.getElementById('home-count-label').textContent = `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}`;

        const txContainer = document.getElementById('tx-container');
        if (!filtered.length) {
          txContainer.innerHTML = `
            <div class="tx-empty">
              <span class="tx-empty-emoji">💸</span>
              <div class="tx-empty-title">No transactions yet</div>
              <div class="tx-empty-sub">Tap + to record your first income or expense.</div>
            </div>`;
          return;
        }

        const groups = {};
        filtered.forEach(t => {
          const k = t.date || todayISO();
          if (!groups[k]) groups[k] = [];
          groups[k].push(t);
        });

        txContainer.innerHTML = Object.keys(groups).sort((a, b) => b.localeCompare(a)).map(dateKey => {
          const rows = groups[dateKey].map(t => {
            const cat = getCatInfo(t.category);
            const sign = t.type === 'income' ? '+' : '−';
            const cls = t.type === 'income' ? 'val-income' : 'val-expense';
            const title = t.note ? escapeHtml(t.note) : escapeHtml(t.category);
            return `
              <div class="tx-row" data-id="${escapeHtml(t.id)}">
                <div class="tx-icon ${t.type}">${cat.emoji}</div>
                <div class="tx-meta">
                  <div class="tx-title">${title}</div>
                  <div class="tx-sub">${escapeHtml(t.category)} · ${escapeHtml(t.wallet)}</div>
                </div>
                <div class="tx-amount tabular ${cls}">${sign}${formatMoney(t.amount)}</div>
              </div>`;
          }).join('');
          return `<div class="tx-group-label">${formatDateGroup(dateKey)}</div><div class="tx-list">${rows}</div>`;
        }).join('');

        txContainer.querySelectorAll('.tx-row').forEach(row => {
          row.addEventListener('click', () => openTxSheet(null, row.dataset.id));
        });
      }

      function renderStats() {
        const mInfo = currentMonthKey(statsMonthOffset);
        document.getElementById('stats-month-label').textContent = mInfo.label;

        const mTx = state.transactions.filter(t => (t.date || '').startsWith(mInfo.key));
        let inc = 0, exp = 0;
        const catTotals = {};
        mTx.forEach(t => {
          const amt = Number(t.amount) || 0;
          if (t.type === 'income') inc += amt;
          else {
            exp += amt;
            catTotals[t.category] = (catTotals[t.category] || 0) + amt;
          }
        });

        document.getElementById('stats-income').textContent = formatMoney(inc);
        document.getElementById('stats-expense').textContent = formatMoney(exp);
        const net = inc - exp;
        const netEl = document.getElementById('stats-net-label');
        netEl.textContent = `Net ${net === 0 ? formatMoney(0) : formatMoney(net, true)}`;
        netEl.className = 'budget-nums tabular ' + (net > 0 ? 'val-income' : net < 0 ? 'val-expense' : '');

        const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
        const donutWrap = document.getElementById('donut-wrap');

        if (!sortedCats.length || exp <= 0) {
          donutWrap.innerHTML = `<div style="width:100%; text-align:center; padding:18px 0; font-size:13px; color:var(--text-muted);">No expenses recorded in ${mInfo.short}.</div>`;
        } else {
          const r = 42, c = 2 * Math.PI * r;
          let acc = 0;
          const segs = sortedCats.map(([cat, amt]) => {
            const frac = amt / exp;
            const dash = frac * c;
            const offset = -acc * c;
            acc += frac;
            const color = getCatInfo(cat).color;
            return `<circle cx="56" cy="56" r="${r}" fill="none" stroke="${color}" stroke-width="14" stroke-dasharray="${dash} ${c - dash}" stroke-dashoffset="${offset}" stroke-linecap="butt" transform="rotate(-90 56 56)"/>`;
          }).join('');
          const legend = sortedCats.slice(0, 5).map(([cat, amt]) => {
            const color = getCatInfo(cat).color;
            const pct = Math.round((amt / exp) * 100);
            return `
              <div class="legend-item">
                <div class="legend-left">
                  <span class="legend-dot" style="background:${color}"></span>
                  <span class="legend-name">${escapeHtml(cat)}</span>
                </div>
                <span class="legend-pct tabular">${pct}%</span>
              </div>`;
          }).join('');

          donutWrap.innerHTML = `
            <svg width="112" height="112" viewBox="0 0 112 112" style="flex-shrink:0;">
              <circle cx="56" cy="56" r="${r}" fill="none" stroke="var(--chip-bg)" stroke-width="14"/>
              ${segs}
              <text x="56" y="54" text-anchor="middle" fill="var(--text-muted)" font-size="9" font-weight="600">SPENT</text>
              <text x="56" y="67" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="700">${compactMoney(exp)}</text>
            </svg>
            <div class="donut-legend">${legend}</div>`;
        }

        // 6-month bar chart
        const months = [];
        let maxVal = 1;
        for (let i = -5; i <= 0; i++) {
          const info = currentMonthKey(i);
          let mI = 0, mE = 0;
          state.transactions.forEach(t => {
            if ((t.date || '').startsWith(info.key)) {
              if (t.type === 'income') mI += Number(t.amount) || 0;
              else mE += Number(t.amount) || 0;
            }
          });
          maxVal = Math.max(maxVal, mI, mE);
          months.push({ label: info.short, inc: mI, exp: mE });
        }

        document.getElementById('bar-chart').innerHTML = months.map(m => {
          const incH = m.inc > 0 ? Math.max(4, Math.round((m.inc / maxVal) * 96)) : 3;
          const expH = m.exp > 0 ? Math.max(4, Math.round((m.exp / maxVal) * 96)) : 3;
          return `
          <div class="bar-col">
            <div class="bar-pair">
              <div class="bar ${m.inc > 0 ? 'inc' : 'empty'}" style="height:${incH}px" title="In: ${formatMoney(m.inc)}"></div>
              <div class="bar ${m.exp > 0 ? 'exp' : 'empty'}" style="height:${expH}px" title="Out: ${formatMoney(m.exp)}"></div>
            </div>
            <span class="bar-month">${m.label}</span>
          </div>`;
        }).join('');

        // Top categories list
        const topList = document.getElementById('top-cats-list');
        if (!sortedCats.length) {
          topList.innerHTML = `<div class="tx-empty"><div class="tx-empty-sub">Expenses will appear here by category.</div></div>`;
        } else {
          topList.innerHTML = sortedCats.map(([cat, amt]) => {
            const info = getCatInfo(cat);
            const pct = Math.round((amt / exp) * 100);
            return `
              <div class="cat-budget-item" style="cursor:default;">
                <div class="cat-budget-top">
                  <span class="cat-budget-name">${info.emoji} ${escapeHtml(cat)}</span>
                  <span class="cat-budget-vals tabular">${formatMoney(amt)} (${pct}%)</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${pct}%; background:${info.color};"></div>
                </div>
              </div>`;
          }).join('');
        }
      }

      function renderBudget() {
        const nowKey = currentMonthKey(0).key;
        const isScoped = budgetSelectedWallet !== 'All';

        // Wallets grid — tapping selects wallet right here on Budget tab (never jumps to Home!)
        const wGrid = document.getElementById('wallet-cards-grid');
        wGrid.innerHTML = WALLETS.map(w => {
          const bal = state.transactions.reduce((acc, t) => {
            if (t.wallet !== w.id) return acc;
            return acc + (t.type === 'income' ? Number(t.amount) : -Number(t.amount));
          }, 0);
          return `
            <div class="wallet-card${budgetSelectedWallet === w.id ? ' active' : ''}" data-wallet="${w.id}">
              <span class="wallet-card-emoji">${w.emoji}</span>
              <div class="wallet-card-name">${w.id}</div>
              <div class="wallet-card-bal tabular">${state.hideBalance ? '•••' : compactMoney(bal)}</div>
            </div>`;
        }).join('');
        wGrid.querySelectorAll('.wallet-card').forEach(el => {
          el.addEventListener('click', () => {
            haptic();
            const w = el.dataset.wallet;
            budgetSelectedWallet = budgetSelectedWallet === w ? 'All' : w;
            renderBudget();
          });
        });

        document.getElementById('budget-show-all-btn').style.display = isScoped ? 'inline-block' : 'none';
        document.getElementById('budget-wallet-hint').textContent = isScoped ? `${budgetSelectedWallet} selected` : 'Tap to view budget';

        // Scope transactions to current month (+ selected wallet if any)
        const monthTx = state.transactions.filter(t =>
          (t.date || '').startsWith(nowKey) && (!isScoped || t.wallet === budgetSelectedWallet)
        );
        const monthInc = monthTx.filter(t => t.type === 'income').reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
        const monthExp = monthTx.filter(t => t.type === 'expense').reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
        const monthNet = monthInc - monthExp;

        const cap = isScoped
          ? (Number((state.walletBudgets || {})[budgetSelectedWallet]) || 0)
          : (Number(state.monthlyBudget) || 0);
        const pct = cap > 0 ? Math.min(100, (monthExp / cap) * 100) : 0;

        document.getElementById('budget-overall-title').textContent = isScoped
          ? `${budgetSelectedWallet} Budget`
          : 'Monthly Overall Limit';
        document.getElementById('budget-tab-spent').textContent = isScoped
          ? `${budgetSelectedWallet} spent this month`
          : 'Spent this month';
        document.getElementById('budget-tab-nums').textContent = `${formatMoney(monthExp)} / ${formatMoney(cap)}`;

        const fill = document.getElementById('budget-tab-fill');
        fill.style.width = `${pct}%`;
        fill.classList.toggle('over', cap > 0 && monthExp > cap);

        const rem = cap - monthExp;
        document.getElementById('budget-tab-status').textContent = cap <= 0
          ? (isScoped ? `No limit set for ${budgetSelectedWallet}. Tap Edit to set one.` : 'No overall limit set.')
          : rem >= 0 ? `${formatMoney(rem)} left this month.` : `${formatMoney(Math.abs(rem))} over limit.`;

        document.getElementById('budget-sum-in').textContent = state.hideBalance ? '•••' : compactMoney(monthInc);
        document.getElementById('budget-sum-out').textContent = state.hideBalance ? '•••' : compactMoney(monthExp);
        const netEl = document.getElementById('budget-sum-net');
        netEl.textContent = state.hideBalance ? '•••' : (monthNet === 0 ? formatMoney(0) : (monthNet > 0 ? '+' : '−') + compactMoney(Math.abs(monthNet)));
        netEl.className = 'wallet-sum-val tabular ' + (monthNet > 0 ? 'val-income' : monthNet < 0 ? 'val-expense' : '');

        // Category limits heading
        document.getElementById('budget-cat-heading').textContent = isScoped
          ? `${budgetSelectedWallet} Categories`
          : 'Category Limits';

        // Category limits (built-in + custom expense categories, spent scoped to selected wallet!)
        const catList = document.getElementById('cat-budget-list');
        catList.innerHTML = getExpenseCats().map(c => {
          const spent = monthTx
            .filter(t => t.type === 'expense' && t.category === c.id)
            .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
          const limit = Number(state.categoryBudgets[c.id]) || 0;
          const p = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
          const over = limit > 0 && spent > limit;
          const delBtn = c.custom
            ? `<button class="cat-del-btn" data-del-type="expense" data-del-id="${escapeHtml(c.id)}" type="button" aria-label="Delete ${escapeHtml(c.id)}">×</button>`
            : '';
          return `
            <div class="cat-budget-item" data-cat="${escapeHtml(c.id)}">
              <div class="cat-budget-top">
                <span class="cat-budget-name">${c.emoji} ${escapeHtml(c.id)}${c.custom ? ' <span class="custom-cat-badge">Custom</span>' : ''}</span>
                <span class="cat-budget-right">
                  <span class="cat-budget-vals tabular">${formatMoney(spent)}${limit > 0 ? ` / ${formatMoney(limit)}` : ' · No limit'}</span>
                  ${delBtn}
                </span>
              </div>
              <div class="progress-track">
                <div class="progress-fill${over ? ' over' : ''}" style="width:${p}%;"></div>
              </div>
            </div>`;
        }).join('');
        catList.querySelectorAll('.cat-del-btn').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            deleteCustomCategory(btn.dataset.delType, btn.dataset.delId);
          });
        });
        catList.querySelectorAll('.cat-budget-item').forEach(el => {
          el.addEventListener('click', () => openBudgetSheet(el.dataset.cat));
        });

        // Show this month's wallet entries right below when a wallet is selected
        const wTxSection = document.getElementById('budget-wallet-tx-section');
        if (!isScoped) {
          wTxSection.style.display = 'none';
        } else {
          wTxSection.style.display = 'block';
          const sorted = monthTx.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.id).localeCompare(String(a.id)));
          document.getElementById('budget-wallet-tx-title').textContent = `${budgetSelectedWallet} This Month`;
          document.getElementById('budget-wallet-tx-count').textContent = `${sorted.length} ${sorted.length === 1 ? 'item' : 'items'}`;
          const listEl = document.getElementById('budget-wallet-tx-list');
          if (!sorted.length) {
            listEl.innerHTML = `<div class="tx-empty" style="padding:20px 16px;"><div class="tx-empty-sub">No ${escapeHtml(budgetSelectedWallet)} transactions this month yet.</div></div>`;
          } else {
            listEl.innerHTML = sorted.map(t => {
              const cat = getCatInfo(t.category);
              const sign = t.type === 'income' ? '+' : '−';
              const cls = t.type === 'income' ? 'val-income' : 'val-expense';
              const title = t.note ? escapeHtml(t.note) : escapeHtml(t.category);
              return `
                <div class="tx-row" data-id="${escapeHtml(t.id)}">
                  <div class="tx-icon ${t.type}">${cat.emoji}</div>
                  <div class="tx-meta">
                    <div class="tx-title">${title}</div>
                    <div class="tx-sub">${escapeHtml(t.category)} · ${formatDateGroup(t.date || todayISO())}</div>
                  </div>
                  <div class="tx-amount tabular ${cls}">${sign}${formatMoney(t.amount)}</div>
                </div>`;
            }).join('');
            listEl.querySelectorAll('.tx-row').forEach(row => {
              row.addEventListener('click', () => openTxSheet(null, row.dataset.id));
            });
          }
        }
      }

      function renderThemeGrid() {
        const grid = document.getElementById('theme-grid');
        if (!grid) return;
        const activeId = getThemeInfo(state.theme).id;
        grid.innerHTML = THEMES.map(t => `
          <button class="theme-card${activeId === t.id ? ' active' : ''}" data-theme-id="${t.id}" type="button">
            <span class="theme-swatch" style="background:${t.swatch};"></span>
            <span>${t.name}</span>
          </button>`).join('');
        grid.querySelectorAll('.theme-card').forEach(btn => {
          btn.addEventListener('click', () => {
            setTheme(btn.dataset.themeId);
            showToast(`${getThemeInfo(btn.dataset.themeId).name} theme`);
          });
        });
      }

      function renderSettingsCustomCats() {
        const wrap = document.getElementById('settings-custom-cats');
        if (!wrap) return;
        const all = []
          .concat(((state.customCategories && state.customCategories.expense) || []).map(c => Object.assign({}, c, { type: 'expense' })))
          .concat(((state.customCategories && state.customCategories.income) || []).map(c => Object.assign({}, c, { type: 'income' })));
        if (!all.length) {
          wrap.innerHTML = `<span style="font-size:12px; color:var(--text-muted);">No custom categories yet. Tap + Add to create one.</span>`;
          return;
        }
        wrap.innerHTML = all.map(c => `
          <span class="custom-cat-chip">
            <span>${c.emoji}</span>
            <span>${escapeHtml(c.id)}</span>
            <span class="custom-cat-badge">${c.type === 'income' ? 'In' : 'Exp'}</span>
            <button class="cat-del-btn" style="width:20px;height:20px;font-size:12px;" data-del-type="${c.type}" data-del-id="${escapeHtml(c.id)}" type="button" aria-label="Delete ${escapeHtml(c.id)}">×</button>
          </span>`).join('');
        wrap.querySelectorAll('.cat-del-btn').forEach(btn => {
          btn.addEventListener('click', () => deleteCustomCategory(btn.dataset.delType, btn.dataset.delId));
        });
      }

      function renderSettings() {
        renderThemeGrid();
        renderSettingsCustomCats();
        document.getElementById('currency-select').value = state.currency;
        document.getElementById('default-wallet-select').value = state.defaultWallet;
      }

      function renderAll() {
        renderHome();
        if (activeTab === 'stats') renderStats();
        if (activeTab === 'budget') renderBudget();
        if (activeTab === 'settings') renderSettings();
      }

      function switchTab(tab) {
        activeTab = tab;
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById(`view-${tab}`).classList.add('active');
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      // Sheet Helpers
      function renderCategoryGrid() {
        const list = formType === 'income' ? getIncomeCats() : getExpenseCats();
        if (!list.some(c => c.id === formCategory)) formCategory = list[0].id;
        const grid = document.getElementById('tx-cat-grid');
        grid.classList.toggle('cols-3', list.length + 1 > 8);
        const pills = list.map(c =>
          `<button class="cat-pill${formCategory === c.id ? ' active' : ''}" data-cat="${escapeHtml(c.id)}" type="button"><span>${c.emoji}</span><span>${escapeHtml(c.id)}</span></button>`
        ).join('');
        const addPill = `<button class="cat-pill add-pill" id="tx-add-cat-pill" type="button"><span>＋</span><span>New</span></button>`;
        grid.innerHTML = pills + addPill;
        grid.querySelectorAll('.cat-pill[data-cat]').forEach(btn => {
          btn.addEventListener('click', () => {
            formCategory = btn.dataset.cat;
            renderCategoryGrid();
          });
        });
        document.getElementById('tx-add-cat-pill').addEventListener('click', () => {
          openCatSheet(formType, true);
        });
      }

      function setFormType(type) {
        formType = type;
        document.querySelectorAll('#tx-form .type-btn').forEach(b => b.classList.toggle('active', b.dataset.type === type));
        renderCategoryGrid();
      }

      function openTxSheet(defaultType, editId, prefill) {
        haptic();
        editingTxId = editId || null;
        const deleteBtn = document.getElementById('tx-delete-btn');

        if (editingTxId) {
          const tx = state.transactions.find(t => String(t.id) === String(editingTxId));
          if (!tx) return;
          document.getElementById('tx-sheet-title').textContent = 'Edit Transaction';
          document.getElementById('tx-save-btn').textContent = 'Update';
          deleteBtn.style.display = 'inline-flex';
          formCategory = tx.category;
          setFormType(tx.type);
          document.getElementById('tx-amount').value = tx.amount;
          document.getElementById('tx-note').value = tx.note || '';
          document.getElementById('tx-wallet').value = tx.wallet || state.defaultWallet;
          document.getElementById('tx-date').value = tx.date || todayISO();
        } else {
          const pf = prefill && typeof prefill === 'object' ? prefill : {};
          document.getElementById('tx-sheet-title').textContent = 'Add Transaction';
          document.getElementById('tx-save-btn').textContent = 'Save Entry';
          deleteBtn.style.display = 'none';
          const t = pf.type === 'income' || pf.type === 'expense' ? pf.type : (defaultType || 'expense');
          const allowedCats = t === 'income' ? getIncomeCats() : getExpenseCats();
          formCategory = pf.category && allowedCats.some(c => c.id === pf.category)
            ? pf.category
            : (t === 'income' ? 'Salary' : 'Food');
          setFormType(t);
          document.getElementById('tx-amount').value = pf.amount ? String(pf.amount) : '';
          document.getElementById('tx-note').value = pf.note ? sanitizeText(pf.note) : '';
          document.getElementById('tx-wallet').value = pf.wallet && WALLETS.some(w => w.id === pf.wallet)
            ? pf.wallet
            : state.defaultWallet;
          document.getElementById('tx-date').value = pf.date ? sanitizeDate(pf.date) : todayISO();
        }

        const bd = document.getElementById('tx-sheet-backdrop');
        bd.classList.add('open');
        bd.setAttribute('aria-hidden', 'false');
        setTimeout(() => document.getElementById('tx-amount').focus(), 200);
      }

      function closeTxSheet() {
        const bd = document.getElementById('tx-sheet-backdrop');
        bd.classList.remove('open');
        bd.setAttribute('aria-hidden', 'true');
        editingTxId = null;
      }

      function openBudgetSheet(target) {
        editingBudgetTarget = target || null;
        const isWallet = typeof editingBudgetTarget === 'string' && editingBudgetTarget.startsWith('wallet:');
        const walletName = isWallet ? editingBudgetTarget.slice(7) : '';
        const isCat = Boolean(editingBudgetTarget) && !isWallet;
        if (isWallet) {
          document.getElementById('budget-sheet-title').textContent = `${walletName} Budget`;
          document.getElementById('budget-input-label').textContent = `Monthly limit for ${walletName} (0 to remove)`;
          document.getElementById('budget-amount-input').value = (state.walletBudgets && state.walletBudgets[walletName]) || 0;
        } else if (isCat) {
          document.getElementById('budget-sheet-title').textContent = `${editingBudgetTarget} Limit`;
          document.getElementById('budget-input-label').textContent = `Monthly limit for ${editingBudgetTarget} (0 to remove)`;
          document.getElementById('budget-amount-input').value = state.categoryBudgets[editingBudgetTarget] || 0;
        } else {
          document.getElementById('budget-sheet-title').textContent = 'Monthly Budget Limit';
          document.getElementById('budget-input-label').textContent = 'Overall monthly expense limit';
          document.getElementById('budget-amount-input').value = state.monthlyBudget || 0;
        }
        const bd = document.getElementById('budget-sheet-backdrop');
        bd.classList.add('open');
        bd.setAttribute('aria-hidden', 'false');
        setTimeout(() => document.getElementById('budget-amount-input').focus(), 200);
      }

      function closeBudgetSheet() {
        const bd = document.getElementById('budget-sheet-backdrop');
        bd.classList.remove('open');
        bd.setAttribute('aria-hidden', 'true');
      }

      function openConfirmSheet() {
        const bd = document.getElementById('confirm-sheet-backdrop');
        bd.classList.add('open');
        bd.setAttribute('aria-hidden', 'false');
      }

      function closeConfirmSheet() {
        const bd = document.getElementById('confirm-sheet-backdrop');
        bd.classList.remove('open');
        bd.setAttribute('aria-hidden', 'true');
      }

      function exportTextFile(filename, mime, content) {
        try {
          if (window.AndroidBridge && window.AndroidBridge.shareText) {
            window.AndroidBridge.shareText(filename, mime, content);
            showToast(`Exported ${filename}`);
            return;
          }
        } catch (e) {}
        try {
          const blob = new Blob([content], { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          showToast(`Exported ${filename}`);
        } catch (e) {
          showToast('Export failed');
        }
      }

      // Custom Category Sheet Helpers
      function updateCatPreview() {
        const nameVal = document.getElementById('custom-cat-name').value.trim();
        document.getElementById('preview-cat-emoji').textContent = catFormEmoji;
        document.getElementById('preview-cat-name').textContent = nameVal || 'Category Name';
        document.getElementById('custom-cat-preview').style.borderColor = catFormColor;
      }

      function renderCatSheetPickers() {
        document.querySelectorAll('#cat-form .type-btn').forEach(b => b.classList.toggle('active', b.dataset.ctype === catFormType));
        const eGrid = document.getElementById('emoji-grid');
        eGrid.innerHTML = CUSTOM_EMOJIS.map(em =>
          `<button class="emoji-opt${catFormEmoji === em ? ' active' : ''}" data-emoji="${em}" type="button">${em}</button>`
        ).join('');
        eGrid.querySelectorAll('.emoji-opt').forEach(btn => {
          btn.addEventListener('click', () => {
            catFormEmoji = btn.dataset.emoji;
            renderCatSheetPickers();
            updateCatPreview();
          });
        });

        const cRow = document.getElementById('cat-color-row');
        cRow.innerHTML = CUSTOM_COLORS.map(col =>
          `<button class="color-swatch${catFormColor === col ? ' active' : ''}" data-color="${col}" type="button" style="background:${col};" aria-label="Color ${col}"></button>`
        ).join('');
        cRow.querySelectorAll('.color-swatch').forEach(btn => {
          btn.addEventListener('click', () => {
            catFormColor = btn.dataset.color;
            renderCatSheetPickers();
            updateCatPreview();
          });
        });
        updateCatPreview();
      }

      function openCatSheet(defaultType, fromTxSheet) {
        haptic();
        catFormType = defaultType === 'income' ? 'income' : 'expense';
        catFormEmoji = CUSTOM_EMOJIS[0];
        catFormColor = CUSTOM_COLORS[0];
        returnToTxSheetAfterCat = Boolean(fromTxSheet);
        document.getElementById('custom-cat-name').value = '';
        renderCatSheetPickers();
        const bd = document.getElementById('cat-sheet-backdrop');
        bd.classList.add('open');
        bd.setAttribute('aria-hidden', 'false');
        setTimeout(() => document.getElementById('custom-cat-name').focus(), 200);
      }

      function closeCatSheet() {
        const bd = document.getElementById('cat-sheet-backdrop');
        bd.classList.remove('open');
        bd.setAttribute('aria-hidden', 'true');
        returnToTxSheetAfterCat = false;
      }

      function deleteCustomCategory(type, catId) {
        if (!state.customCategories || !state.customCategories[type]) return;
        state.customCategories[type] = state.customCategories[type].filter(c => c.id !== catId);
        if (type === 'expense' && state.categoryBudgets && state.categoryBudgets[catId]) {
          delete state.categoryBudgets[catId];
        }
        if (activeFilter === catId) activeFilter = 'All';
        if (formCategory === catId) formCategory = type === 'income' ? 'Salary' : 'Food';
        haptic();
        saveState();
        renderAll();
        showToast(`Removed ${catId}`);
      }

      // ================================================================
      // SMART STATEMENT PARSER & AUTO-SORTER (100% OFFLINE)
      // ================================================================
      const CAT_KEYWORDS = {
        expense: [
          { cat: 'Petrol', words: ['petrol', 'diesel', 'fuel', 'hpcl', 'iocl', 'bpcl', 'indian oil', 'bharat petroleum', 'shell ', 'petrol pump', 'bunk', 'ev charge'] },
          { cat: 'Grocery', words: ['blinkit', 'zepto', 'instamart', 'bigbasket', 'dmart', 'd-mart', 'reliance smart', 'supermarket', 'grocery', 'groceries', 'vegetable', 'vegetables', 'fruits', 'milk', 'dairy', 'kirana', 'provision', 'more retail', 'nilgiris', 'jiomart', 'spencer'] },
          { cat: 'Food', words: ['swiggy', 'zomato', 'domino', 'pizza', 'kfc', 'mcdonald', 'burger', 'starbucks', 'cafe', 'coffee', 'tea ', 'chai', 'restaurant', 'hotel', 'biryani', 'bakery', 'dining', 'canteen', 'mess', 'tiffin', 'snack', 'food', 'eatclub', 'subway'] },
          { cat: 'Medicines', words: ['pharmacy', 'apollo', 'medplus', '1mg', 'pharmeasy', 'netmeds', 'hospital', 'clinic', 'doctor', 'medical', 'medicine', 'medicines', 'tablet', 'lab ', 'diagnostic', 'health', 'dental', 'optical', 'scan'] },
          { cat: 'Travel', words: ['uber', 'ola ', 'olacabs', 'rapido', 'namma yatri', 'metro', 'irctc', 'railway', 'train', 'redbus', 'bus ', 'flight', 'indigo', 'air india', 'vistara', 'akasa', 'makemytrip', 'goibibo', 'cleartrip', 'toll', 'fastag', 'parking', 'auto ', 'cab ', 'ticket'] },
          { cat: 'Bills', words: ['electricity', 'eb bill', 'tneb', 'bescom', 'msedcl', 'recharge', 'airtel', 'jio ', 'jiofiber', 'vodafone', 'vi ', 'broadband', 'act fibernet', 'wifi', 'internet', 'dth', 'tataplay', 'gas bill', 'lpg', 'indane', 'hp gas', 'bharatgas', 'water bill', 'rent', 'maintenance', 'insurance', 'lic ', 'emi', 'loan', 'credit card bill', 'utility', 'bill'] },
          { cat: 'Entertainment', words: ['netflix', 'prime video', 'hotstar', 'jiohotstar', 'spotify', 'youtube', 'bookmyshow', 'pvr', 'inox', 'cinema', 'movie', 'theatre', 'concert', 'playstation', 'xbox', 'steam', 'game', 'gaming', 'disney', 'sony liv', 'zee5', 'outing', 'club'] },
          { cat: 'Education', words: ['school', 'college', 'university', 'tuition', 'fees', 'course', 'udemy', 'coursera', 'book', 'books', 'stationery', 'exam', 'library', 'coaching', 'byju', 'unacademy'] },
          { cat: 'Shopping', words: ['amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'nykaa', 'zudio', 'westside', 'trends', 'pantaloons', 'shoppers stop', 'mall', 'store', 'cloth', 'clothes', 'apparel', 'shoe', 'shoes', 'croma', 'reliance digital', 'apple', 'samsung', 'decathlon', 'ikea'] }
        ],
        income: [
          { cat: 'Salary', words: ['salary', 'payroll', 'stipend', 'wages', 'neft sal', 'monthly sal', 'sal cr'] },
          { cat: 'Freelance', words: ['freelance', 'consulting', 'invoice', 'upwork', 'fiverr', 'client', 'design gig', 'project pay'] },
          { cat: 'Refund', words: ['refund', 'cashback', 'reversal', 'chargeback', 'returned', 'reward credit'] },
          { cat: 'Interest', words: ['interest', 'int.pd', 'sb int', 'dividend', 'fd int', 'rd int'] },
          { cat: 'Rental', words: ['rent received', 'rental', 'tenant', 'lease'] },
          { cat: 'Gift', words: ['gift', 'bonus', 'festival'] },
          { cat: 'Business', words: ['sales', 'settlement', 'merchant', 'revenue', 'business'] }
        ]
      };

      const MONTH_MAP = {
        jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
        may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
        sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
      };

      function pad2(n) { return String(n).padStart(2, '0'); }

      function validYMD(y, m, d) {
        if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
        return `${y}-${pad2(m)}-${pad2(d)}`;
      }

      function parseFlexibleDate(raw) {
        if (!raw) return null;
        const s = String(raw).trim();
        // YYYY-MM-DD or YYYY/MM/DD
        let m = s.match(/(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
        if (m) return validYMD(Number(m[1]), Number(m[2]), Number(m[3]));
        // DD-Mon-YYYY or DD Mon YY
        m = s.match(/(\d{1,2})[\s\-\/]([A-Za-z]{3,9})[\s\-\/,]*(\d{2,4})/);
        if (m && MONTH_MAP[m[2].toLowerCase()]) {
          const yr = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
          return validYMD(yr, MONTH_MAP[m[2].toLowerCase()], Number(m[1]));
        }
        // Mon DD, YYYY
        m = s.match(/([A-Za-z]{3,9})[\s\-\/]+(\d{1,2})[\s,\/\-]+(\d{2,4})/);
        if (m && MONTH_MAP[m[1].toLowerCase()]) {
          const yr = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
          return validYMD(yr, MONTH_MAP[m[1].toLowerCase()], Number(m[2]));
        }
        // DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY (Indian default!)
        m = s.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
        if (m) {
          let a = Number(m[1]), b = Number(m[2]);
          const yr = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
          if (a <= 12 && b > 12) return validYMD(yr, a, b); // MM/DD/YYYY fallback
          return validYMD(yr, b, a); // DD/MM/YYYY default
        }
        return null;
      }

      function parseCleanAmount(raw) {
        if (raw === null || raw === undefined) return NaN;
        let s = String(raw).trim();
        if (!s || s === '-' || s === '--') return NaN;
        let neg = false;
        if (/^\(.*\)$/.test(s)) {
          neg = true;
          s = s.slice(1, -1);
        }
        s = s.replace(/[₹$€£,\s]/g, '').replace(/(rs\.?|inr|usd|eur|gbp|cr\.?|dr\.?)/gi, '');
        if (!s) return NaN;
        const val = parseFloat(s);
        if (!Number.isFinite(val)) return NaN;
        return neg ? -Math.abs(val) : val;
      }

      function autoCategorize(desc, type) {
        const lower = ` ${String(desc || '').toLowerCase()} `;
        // 1. Check user custom categories first so personal tags win!
        const customList = ((state.customCategories && state.customCategories[type]) || []);
        for (let i = 0; i < customList.length; i++) {
          const name = customList[i].id.toLowerCase();
          if (name.length >= 2 && lower.includes(name)) return customList[i].id;
        }
        // 2. Match curated Indian & global merchant keywords
        const rules = CAT_KEYWORDS[type] || [];
        for (let i = 0; i < rules.length; i++) {
          const rule = rules[i];
          for (let j = 0; j < rule.words.length; j++) {
            if (lower.includes(rule.words[j])) return rule.cat;
          }
        }
        return type === 'income' ? 'Other' : 'Other';
      }

      function splitDelimitedLine(line, delim) {
        const out = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
            else inQuotes = !inQuotes;
          } else if (ch === delim && !inQuotes) {
            out.push(cur.trim());
            cur = '';
          } else {
            cur += ch;
          }
        }
        out.push(cur.trim());
        return out;
      }

      function isDuplicateTx(date, type, amount) {
        const rounded = Math.round(Number(amount) * 100) / 100;
        return state.transactions.some(t =>
          t.date === date && t.type === type && Math.abs((Number(t.amount) || 0) - rounded) < 0.01
        );
      }

      function parseStatementText(rawText) {
        const text = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
        if (!text) return [];
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        const results = [];

        // Detect delimiter across lines
        const sample = lines.slice(0, 15).join('\n');
        const tabCnt = (sample.match(/\t/g) || []).length;
        const semiCnt = (sample.match(/;/g) || []).length;
        const commaCnt = (sample.match(/,/g) || []).length;
        const delim = tabCnt >= commaCnt && tabCnt >= semiCnt && tabCnt > 2 ? '\t'
          : (semiCnt > commaCnt && semiCnt > 2 ? ';' : ',');

        // Look for a CSV header row in the first 15 lines
        let headerIdx = -1;
        let cols = null;
        for (let i = 0; i < Math.min(lines.length, 15); i++) {
          const cells = splitDelimitedLine(lines[i], delim).map(c => c.toLowerCase().replace(/[^a-z0-9\s\/]/g, ' ').trim());
          if (cells.length < 3) continue;
          const dateCol = cells.findIndex(c => c.includes('date') || c === 'dt');
          const descCol = cells.findIndex(c => /desc|narration|particular|detail|remark|merchant|note|payee|title/.test(c));
          const debitCol = cells.findIndex(c => /debit|withdrawal|dr\b|spent|paid|out\b/.test(c));
          const creditCol = cells.findIndex(c => /credit|deposit|cr\b|received|in\b/.test(c));
          const amtCol = cells.findIndex(c => /amount|amt|value|txn amt/.test(c));
          const typeCol = cells.findIndex(c => /^type$|dr\s*\/?\s*cr|cr\s*\/?\s*dr|txn type|mode/.test(c));
          if (dateCol >= 0 && (debitCol >= 0 || creditCol >= 0 || amtCol >= 0)) {
            headerIdx = i;
            cols = { dateCol, descCol, debitCol, creditCol, amtCol, typeCol };
            break;
          }
        }

        if (headerIdx >= 0 && cols) {
          for (let i = headerIdx + 1; i < lines.length; i++) {
            const cells = splitDelimitedLine(lines[i], delim);
            if (cells.length < 2) continue;
            const date = parseFlexibleDate(cells[cols.dateCol]);
            if (!date) continue;

            let type = 'expense';
            let amount = NaN;
            if (cols.debitCol >= 0 || cols.creditCol >= 0) {
              const dr = cols.debitCol >= 0 ? Math.abs(parseCleanAmount(cells[cols.debitCol])) : NaN;
              const cr = cols.creditCol >= 0 ? Math.abs(parseCleanAmount(cells[cols.creditCol])) : NaN;
              if (Number.isFinite(cr) && cr > 0 && (!Number.isFinite(dr) || dr === 0)) {
                type = 'income';
                amount = cr;
              } else if (Number.isFinite(dr) && dr > 0) {
                type = 'expense';
                amount = dr;
              } else if (Number.isFinite(cr) && cr > 0) {
                type = 'income';
                amount = cr;
              }
            }
            if (!Number.isFinite(amount) && cols.amtCol >= 0) {
              const rawCell = String(cells[cols.amtCol] || '');
              const parsedAmt = parseCleanAmount(rawCell);
              if (Number.isFinite(parsedAmt) && parsedAmt !== 0) {
                amount = Math.abs(parsedAmt);
                const tStr = cols.typeCol >= 0 ? String(cells[cols.typeCol] || '').toLowerCase() : '';
                if (parsedAmt < 0 || /\b(dr|debit|expense|paid|out|sent)\b/i.test(tStr) || /\bdr\b/i.test(rawCell)) {
                  type = 'expense';
                } else if (/\b(cr|credit|income|deposit|received|in)\b/i.test(tStr) || /\bcr\b/i.test(rawCell)) {
                  type = 'income';
                } else {
                  type = 'expense';
                }
              }
            }
            if (!Number.isFinite(amount) || amount <= 0) continue;

            let note = cols.descCol >= 0 ? String(cells[cols.descCol] || '').trim() : '';
            if (!note) note = cells.find((c, idx) => idx !== cols.dateCol && idx !== cols.debitCol && idx !== cols.creditCol && idx !== cols.amtCol && c.length > 2) || 'Statement Entry';
            note = note.replace(/\s+/g, ' ').slice(0, 60);
            const rounded = Math.round(amount * 100) / 100;
            const cat = autoCategorize(note, type);
            const dup = isDuplicateTx(date, type, rounded);
            results.push({ date, type, amount: rounded, category: cat, note, dup, selected: !dup });
          }
        }

        // Fallback: headerless CSV rows or pasted SMS / text statement lines
        if (!results.length) {
          lines.forEach(line => {
            const lower = line.toLowerCase();
            if (/opening balance|closing balance|statement period|account no|branch/i.test(line)) return;

            // Try simple delimited row (Date, Note, Amount[, Dr/Cr])
            const cells = splitDelimitedLine(line, delim);
            if (cells.length >= 3) {
              const d = parseFlexibleDate(cells[0]);
              if (d) {
                const rawAmtStr = cells[2];
                let a = parseCleanAmount(rawAmtStr);
                if (Number.isFinite(a) && a !== 0) {
                  const flag = `${cells[3] || ''} ${rawAmtStr}`.toLowerCase();
                  let type = a < 0 ? 'expense' : 'expense';
                  if (/\b(cr|credit|income|deposit|received)\b/.test(flag)) type = 'income';
                  else if (/\b(dr|debit|expense|paid|spent)\b/.test(flag)) type = 'expense';
                  else if (a > 0 && /salary|refund|cashback|interest|credited/i.test(cells[1])) type = 'income';
                  const rounded = Math.round(Math.abs(a) * 100) / 100;
                  const note = String(cells[1] || 'Statement Entry').replace(/\s+/g, ' ').slice(0, 60);
                  const dup = isDuplicateTx(d, type, rounded);
                  results.push({ date: d, type, amount: rounded, category: autoCategorize(note, type), note, dup, selected: !dup });
                  return;
                }
              }
            }

            // Free-form SMS / text parsing
            const date = parseFlexibleDate(line) || todayISO();
            const isCredit = /\b(credited|credit|received|deposited|refund|cashback|salary|\bcr\b)/i.test(line);
            const isDebit = /\b(debited|debit|spent|paid|withdrawn|purchase|sent|\bdr\b)/i.test(line);
            if (!isCredit && !isDebit) {
              // Require an explicit date if no debit/credit keyword is found
              if (!parseFlexibleDate(line)) return;
            }
            const type = isCredit && !isDebit ? 'income' : 'expense';

            // Extract currency amount
            let amtMatch = line.match(/(?:rs\.?|inr|₹|\$|€|£)\s*([\d,]+(?:\.\d{1,2})?)/i);
            if (!amtMatch) {
              // Remove date substrings before picking standalone number
              const noDate = line
                .replace(/\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}/g, ' ')
                .replace(/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/g, ' ')
                .replace(/\d{1,2}[\s\-\/](?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-\/,]*\d{2,4}/gi, ' ');
              const nums = noDate.match(/\d[\d,]*(?:\.\d{1,2})?/g);
              if (!nums) return;
              const lastNum = nums[nums.length - 1];
              amtMatch = [lastNum, lastNum];
            }
            const amount = parseCleanAmount(amtMatch[1]);
            if (!Number.isFinite(amount) || amount <= 0) return;

            let note = line
              .replace(/\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}/g, ' ')
              .replace(/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/g, ' ')
              .replace(/\d{1,2}[\s\-\/](?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-\/,]*\d{2,4}/gi, ' ')
              .replace(/(?:rs\.?|inr|₹|\$|€|£)\s*[\d,]+(?:\.\d{1,2})?/gi, ' ')
              .replace(/\b(your a\/?c|account|xx+\d+|is debited|is credited|debited by|credited by|debited|credited|spent|paid|withdrawn|on|at|to|info:|ref no\.?\s*\S*|avl bal.*|balance.*|\bdr\b|\bcr\b)\b/gi, ' ')
              .replace(/[^\w\s&'\-\/\.]/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            if (!note || note.length < 2) note = autoCategorize(line, type);
            note = note.slice(0, 60);
            const rounded = Math.round(amount * 100) / 100;
            const dup = isDuplicateTx(date, type, rounded);
            results.push({ date, type, amount: rounded, category: autoCategorize(line, type), note, dup, selected: !dup });
          });
        }

        // Sort newest date first
        results.sort((a, b) => b.date.localeCompare(a.date));
        return results;
      }

      function openStmtSheet(preferredWallet) {
        haptic();
        stmtParsedItems = [];
        document.getElementById('stmt-step-input').style.display = 'block';
        document.getElementById('stmt-step-preview').style.display = 'none';
        document.getElementById('stmt-file-label').textContent = 'Pick CSV / TXT / TSV Statement';
        document.getElementById('stmt-paste-input').value = '';
        document.getElementById('stmt-file-input').value = '';
        const targetW = preferredWallet && WALLETS.some(w => w.id === preferredWallet)
          ? preferredWallet
          : (budgetSelectedWallet !== 'All' ? budgetSelectedWallet : 'Bank');
        document.getElementById('stmt-wallet-select').value = targetW;
        const bd = document.getElementById('stmt-sheet-backdrop');
        bd.classList.add('open');
        bd.setAttribute('aria-hidden', 'false');
      }

      function closeStmtSheet() {
        const bd = document.getElementById('stmt-sheet-backdrop');
        bd.classList.remove('open');
        bd.setAttribute('aria-hidden', 'true');
      }

      function updateStmtTotals() {
        const chosen = stmtParsedItems.filter(it => it.selected);
        const totIn = chosen.filter(it => it.type === 'income').reduce((a, b) => a + b.amount, 0);
        const totOut = chosen.filter(it => it.type === 'expense').reduce((a, b) => a + b.amount, 0);
        const dupCount = stmtParsedItems.filter(it => it.dup).length;
        document.getElementById('stmt-sum-count').textContent = `${chosen.length}/${stmtParsedItems.length}`;
        document.getElementById('stmt-sum-in').textContent = compactMoney(totIn);
        document.getElementById('stmt-sum-out').textContent = compactMoney(totOut);
        document.getElementById('stmt-dup-note').textContent = dupCount > 0
          ? `${dupCount} duplicate${dupCount > 1 ? 's' : ''} unchecked · sorted newest first`
          : 'Sorted newest first · edit any category';
        const btn = document.getElementById('stmt-confirm-import-btn');
        btn.textContent = chosen.length > 0 ? `Import ${chosen.length} Entr${chosen.length === 1 ? 'y' : 'ies'}` : 'Select Entries';
        btn.disabled = chosen.length === 0;
      }

      function renderStmtPreview() {
        const listEl = document.getElementById('stmt-preview-list');
        listEl.innerHTML = stmtParsedItems.map((it, idx) => {
          const cats = it.type === 'income' ? getIncomeCats() : getExpenseCats();
          const opts = cats.map(c =>
            `<option value="${escapeHtml(c.id)}"${c.id === it.category ? ' selected' : ''}>${c.emoji} ${escapeHtml(c.id)}</option>`
          ).join('');
          const sign = it.type === 'income' ? '+' : '−';
          const cls = it.type === 'income' ? 'val-income' : 'val-expense';
          return `
            <div class="stmt-row${it.dup ? ' dup' : ''}">
              <input class="stmt-check" type="checkbox" data-idx="${idx}" ${it.selected ? 'checked' : ''} />
              <div class="stmt-row-body">
                <div class="stmt-row-top">
                  <span class="stmt-row-title">${escapeHtml(it.note)}</span>
                  <span class="stmt-row-amt tabular ${cls}">${sign}${formatMoney(it.amount)}</span>
                </div>
                <div class="stmt-row-meta">
                  <span class="stmt-date">${escapeHtml(it.date)}</span>
                  <select class="stmt-cat-select" data-idx="${idx}">${opts}</select>
                  ${it.dup ? '<span class="stmt-dup-badge">Duplicate</span>' : ''}
                </div>
              </div>
            </div>`;
        }).join('');

        listEl.querySelectorAll('.stmt-check').forEach(chk => {
          chk.addEventListener('change', () => {
            stmtParsedItems[Number(chk.dataset.idx)].selected = chk.checked;
            updateStmtTotals();
          });
        });
        listEl.querySelectorAll('.stmt-cat-select').forEach(sel => {
          sel.addEventListener('change', () => {
            stmtParsedItems[Number(sel.dataset.idx)].category = sel.value;
          });
        });
        updateStmtTotals();
      }

      // Android Hardware Back Button hook
      window.handleAndroidBack = function () {
        if (document.getElementById('stmt-sheet-backdrop').classList.contains('open')) {
          closeStmtSheet();
          return true;
        }
        if (document.getElementById('cat-sheet-backdrop').classList.contains('open')) {
          closeCatSheet();
          return true;
        }
        if (document.getElementById('tx-sheet-backdrop').classList.contains('open')) {
          closeTxSheet();
          return true;
        }
        if (document.getElementById('budget-sheet-backdrop').classList.contains('open')) {
          closeBudgetSheet();
          return true;
        }
        if (document.getElementById('confirm-sheet-backdrop').classList.contains('open')) {
          closeConfirmSheet();
          return true;
        }
        if (activeTab !== 'home') {
          switchTab('home');
          return true;
        }
        return false;
      };

      // Hide floating bottom nav while soft keyboard is open / user is typing
      let nativeImeOpen = false;
      let kbBlurTimer = null;
      function isTextInput(el) {
        if (!el) return false;
        if (el.tagName === 'TEXTAREA') return true;
        if (el.tagName !== 'INPUT') return false;
        const t = (el.type || 'text').toLowerCase();
        return ['text', 'search', 'number', 'email', 'tel', 'password', 'url'].includes(t);
      }
      window.setKeyboardOpen = function (isOpen) {
        nativeImeOpen = Boolean(isOpen);
        clearTimeout(kbBlurTimer);
        document.documentElement.classList.toggle('keyboard-open', nativeImeOpen);
      };
      document.addEventListener('focusin', e => {
        if (isTextInput(e.target)) {
          clearTimeout(kbBlurTimer);
          document.documentElement.classList.add('keyboard-open');
        }
      });
      document.addEventListener('focusout', e => {
        if (isTextInput(e.target)) {
          clearTimeout(kbBlurTimer);
          kbBlurTimer = setTimeout(() => {
            if (!nativeImeOpen && !isTextInput(document.activeElement)) {
              document.documentElement.classList.remove('keyboard-open');
            }
          }, 120);
        }
      });
      document.getElementById('search-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.target.blur();
        }
      });

      // Pointer-tracking 3D Liquid Glass tilt on Cash Card
      const card = document.getElementById('cash-card');
      const glare = document.getElementById('card-glare');
      function updateTilt(clientX, clientY) {
        const rect = card.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
        const rotY = (x - 0.5) * 10;
        const rotX = (0.5 - y) * 10;
        card.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
        glare.style.setProperty('--glare-x', `${(x * 100).toFixed(1)}%`);
        glare.style.setProperty('--glare-y', `${(y * 100).toFixed(1)}%`);
      }
      function resetTilt() {
        card.style.transform = 'rotateX(0deg) rotateY(0deg)';
      }
      card.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        updateTilt(e.clientX, e.clientY);
      });
      card.addEventListener('pointerleave', resetTilt);
      card.addEventListener('pointercancel', resetTilt);

      // Wire events
      document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
      document.getElementById('add-cat-budget-btn').addEventListener('click', () => openCatSheet('expense', false));
      document.getElementById('add-cat-settings-btn').addEventListener('click', () => openCatSheet('expense', false));
      document.getElementById('cat-sheet-close').addEventListener('click', closeCatSheet);
      document.getElementById('cat-cancel-btn').addEventListener('click', closeCatSheet);
      document.getElementById('cat-sheet-backdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeCatSheet(); });
      document.getElementById('custom-cat-name').addEventListener('input', updateCatPreview);
      document.querySelectorAll('#cat-form .type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          catFormType = btn.dataset.ctype;
          renderCatSheetPickers();
        });
      });
      document.getElementById('cat-form').addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('custom-cat-name').value.trim().slice(0, 20);
        if (!name) return showToast('Enter a category name');
        if (!state.customCategories) state.customCategories = { expense: [], income: [] };
        const existingList = catFormType === 'income' ? getIncomeCats() : getExpenseCats();
        if (existingList.some(c => c.id.toLowerCase() === name.toLowerCase())) {
          return showToast('Category already exists');
        }
        state.customCategories[catFormType].push({
          id: name,
          emoji: catFormEmoji,
          color: catFormColor,
          custom: true
        });
        const shouldSelectInTx = returnToTxSheetAfterCat;
        const addedType = catFormType;
        haptic();
        saveState();
        closeCatSheet();
        if (shouldSelectInTx && document.getElementById('tx-sheet-backdrop').classList.contains('open')) {
          formCategory = name;
          setFormType(addedType);
        }
        renderAll();
        showToast(`Added ${name}`);
      });

      document.getElementById('toggle-hide-btn').addEventListener('click', () => {
        haptic();
        state.hideBalance = !state.hideBalance;
        saveState();
        renderAll();
      });

      document.getElementById('wallet-cycle-btn').addEventListener('click', () => {
        const order = ['All', 'Cash', 'Credit Card', 'Bank'];
        activeWalletFilter = order[(order.indexOf(activeWalletFilter) + 1) % order.length];
        renderHome();
      });

      document.getElementById('btn-add-expense').addEventListener('click', () => openTxSheet('expense'));
      document.getElementById('btn-add-income').addEventListener('click', () => openTxSheet('income'));
      document.getElementById('fab-add').addEventListener('click', () => openTxSheet('expense'));
      document.getElementById('home-budget-strip').addEventListener('click', () => switchTab('budget'));

      document.getElementById('search-input').addEventListener('input', e => {
        searchQuery = e.target.value;
        renderHome();
      });

      document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });

      document.getElementById('stats-prev-month').addEventListener('click', () => { statsMonthOffset -= 1; renderStats(); });
      document.getElementById('stats-next-month').addEventListener('click', () => { statsMonthOffset += 1; renderStats(); });

      document.getElementById('budget-show-all-btn').addEventListener('click', () => {
        budgetSelectedWallet = 'All';
        renderBudget();
      });
      document.getElementById('edit-overall-budget-btn').addEventListener('click', () => {
        openBudgetSheet(budgetSelectedWallet !== 'All' ? `wallet:${budgetSelectedWallet}` : null);
      });
      document.getElementById('budget-import-stmt-btn').addEventListener('click', () => {
        openStmtSheet(budgetSelectedWallet !== 'All' ? budgetSelectedWallet : 'Bank');
      });
      document.getElementById('settings-import-stmt-btn').addEventListener('click', () => openStmtSheet('Bank'));
      document.getElementById('stmt-sheet-close').addEventListener('click', closeStmtSheet);
      document.getElementById('stmt-sheet-backdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeStmtSheet(); });
      document.getElementById('stmt-back-btn').addEventListener('click', () => {
        document.getElementById('stmt-step-input').style.display = 'block';
        document.getElementById('stmt-step-preview').style.display = 'none';
      });
      function runStatementParse() {
        const raw = document.getElementById('stmt-paste-input').value.trim();
        if (!raw) return showToast('Pick a file or paste statement text');
        stmtParsedItems = parseStatementText(raw);
        if (!stmtParsedItems.length) {
          return showToast('Could not detect transactions');
        }
        document.getElementById('stmt-step-input').style.display = 'none';
        document.getElementById('stmt-step-preview').style.display = 'block';
        renderStmtPreview();
        showToast(`Found ${stmtParsedItems.length} entries`);
      }
      document.getElementById('stmt-parse-btn').addEventListener('click', runStatementParse);
      document.getElementById('stmt-file-input').addEventListener('change', e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (file.size > MAX_BACKUP_BYTES) {
          e.target.value = '';
          return showToast('Statement file is too large');
        }
        document.getElementById('stmt-file-label').textContent = file.name;
        if (/credit|card|\bcc\b/i.test(file.name)) {
          document.getElementById('stmt-wallet-select').value = 'Credit Card';
        }
        const reader = new FileReader();
        reader.onload = () => {
          document.getElementById('stmt-paste-input').value = String(reader.result || '');
          runStatementParse();
        };
        reader.readAsText(file);
      });
      document.getElementById('stmt-toggle-all-btn').addEventListener('click', () => {
        const anyDupSelected = stmtParsedItems.some(it => it.dup && it.selected);
        if (anyDupSelected) {
          stmtParsedItems.forEach(it => { if (it.dup) it.selected = false; });
          showToast('Duplicates unchecked');
        } else {
          const allSelected = stmtParsedItems.every(it => it.selected);
          stmtParsedItems.forEach(it => { it.selected = !allSelected; });
        }
        renderStmtPreview();
      });
      document.getElementById('stmt-confirm-import-btn').addEventListener('click', () => {
        const chosen = stmtParsedItems.filter(it => it.selected);
        if (!chosen.length) return showToast('Select at least 1 entry');
        const targetWallet = document.getElementById('stmt-wallet-select').value || 'Bank';
        if (!WALLETS.some(w => w.id === targetWallet)) return showToast('Select a valid wallet');
        if (state.transactions.length + chosen.length > MAX_TRANSACTIONS) {
          return showToast(`Transaction limit is ${MAX_TRANSACTIONS}`);
        }
        const stamp = Date.now();
        chosen.forEach((it, i) => {
          const amount = sanitizeAmount(it.amount);
          if (!amount) return;
          state.transactions.push({
            id: `stmt_${stamp}_${i}`,
            type: it.type,
            amount,
            category: sanitizeText(it.category, 20) || 'Other',
            wallet: targetWallet,
            date: sanitizeDate(it.date),
            note: sanitizeText(it.note)
          });
        });
        haptic();
        saveState();
        closeStmtSheet();
        if (activeTab === 'budget') budgetSelectedWallet = targetWallet;
        renderAll();
        showToast(`Imported ${chosen.length} into ${targetWallet}!`);
      });

      // Sheet closes
      document.getElementById('tx-sheet-close').addEventListener('click', closeTxSheet);
      document.getElementById('tx-sheet-backdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeTxSheet(); });
      document.getElementById('budget-sheet-close').addEventListener('click', closeBudgetSheet);
      document.getElementById('budget-cancel-btn').addEventListener('click', closeBudgetSheet);
      document.getElementById('budget-sheet-backdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeBudgetSheet(); });
      document.getElementById('confirm-sheet-close').addEventListener('click', closeConfirmSheet);
      document.getElementById('confirm-cancel-btn').addEventListener('click', closeConfirmSheet);
      document.getElementById('confirm-sheet-backdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeConfirmSheet(); });

      document.querySelectorAll('#tx-form .type-btn').forEach(btn => {
        btn.addEventListener('click', () => setFormType(btn.dataset.type));
      });

      document.getElementById('tx-form').addEventListener('submit', e => {
        e.preventDefault();
        const rawAmt = document.getElementById('tx-amount').value.trim().replace(',', '.');
        const amount = parseFloat(rawAmt);
        if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
          return showToast(`Enter an amount up to ${MAX_AMOUNT}`);
        }
        const wallet = document.getElementById('tx-wallet').value;
        if (!WALLETS.some(w => w.id === wallet)) return showToast('Select a valid wallet');
        if (!getExpenseCats().concat(getIncomeCats()).some(c => c.id === formCategory)) {
          return showToast('Select a valid category');
        }
        const payload = {
          id: sanitizeText(editingTxId, 80) || `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: formType,
          amount: Math.min(Math.round(amount * 100) / 100, MAX_AMOUNT),
          category: formCategory,
          wallet,
          date: sanitizeDate(document.getElementById('tx-date').value),
          note: sanitizeText(document.getElementById('tx-note').value)
        };
        if (editingTxId) {
          const idx = state.transactions.findIndex(t => String(t.id) === String(editingTxId));
          if (idx >= 0) state.transactions[idx] = payload;
          showToast('Entry updated');
        } else {
          if (state.transactions.length >= MAX_TRANSACTIONS) {
            return showToast(`Transaction limit is ${MAX_TRANSACTIONS}`);
          }
          state.transactions.push(payload);
          showToast(formType === 'income' ? 'Income added' : 'Expense added');
        }
        haptic();
        saveState();
        closeTxSheet();
        renderAll();
      });

      document.getElementById('tx-delete-btn').addEventListener('click', () => {
        if (!editingTxId) return;
        state.transactions = state.transactions.filter(t => String(t.id) !== String(editingTxId));
        haptic();
        saveState();
        closeTxSheet();
        renderAll();
        showToast('Entry deleted');
      });

      document.getElementById('budget-form').addEventListener('submit', e => {
        e.preventDefault();
        const val = Math.max(0, parseFloat(document.getElementById('budget-amount-input').value) || 0);
        if (val > MAX_AMOUNT) return showToast(`Enter a budget up to ${MAX_AMOUNT}`);
        if (typeof editingBudgetTarget === 'string' && editingBudgetTarget.startsWith('wallet:')) {
          const wName = editingBudgetTarget.slice(7);
          if (!state.walletBudgets) state.walletBudgets = {};
          if (val <= 0) delete state.walletBudgets[wName];
          else state.walletBudgets[wName] = val;
        } else if (editingBudgetTarget) {
          if (val <= 0) delete state.categoryBudgets[editingBudgetTarget];
          else state.categoryBudgets[editingBudgetTarget] = val;
        } else {
          state.monthlyBudget = val;
        }
        haptic();
        saveState();
        closeBudgetSheet();
        renderAll();
        showToast('Budget updated');
      });

      document.getElementById('currency-select').addEventListener('change', e => {
        state.currency = e.target.value;
        saveState();
        renderAll();
        showToast(`Currency: ${state.currency}`);
      });

      document.getElementById('default-wallet-select').addEventListener('change', e => {
        state.defaultWallet = e.target.value;
        saveState();
        showToast(`Default wallet: ${state.defaultWallet}`);
      });

      document.getElementById('export-csv-btn').addEventListener('click', () => {
        const csvCell = value => {
          let text = String(value == null ? '' : value);
          if (/^[=+\-@]/.test(text)) text = `'${text}`;
          return `"${text.replace(/"/g, '""')}"`;
        };
        const header = ['Date', 'Type', 'Category', 'Wallet', 'Amount', 'Note'].map(csvCell).join(',');
        const lines = state.transactions.map(t => {
          return [t.date, t.type, t.category, t.wallet, t.amount, t.note].map(csvCell).join(',');
        });
        exportTextFile(`kaasu-flow-${todayISO()}.csv`, 'text/csv', [header, ...lines].join('\n'));
      });

      document.getElementById('export-json-btn').addEventListener('click', () => {
        exportTextFile(`kaasu-flow-backup-${todayISO()}.json`, 'application/json', JSON.stringify(state, null, 2));
      });

      document.getElementById('import-json-input').addEventListener('change', e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (file.size > MAX_BACKUP_BYTES) {
          e.target.value = '';
          return showToast('Backup file is too large');
        }
        if (!file.name.toLowerCase().endsWith('.json') &&
            file.type !== 'application/json') {
          e.target.value = '';
          return showToast('Choose a JSON backup file');
        }
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            if (parsed && Array.isArray(parsed.transactions)) {
              const validWallets = WALLETS.map(w => w.id);
              const safeTx = sanitizeTransactions(parsed.transactions);
              const safeCatBudgets = sanitizeBudgets(parsed.categoryBudgets);
              const safeWB = sanitizeBudgets(parsed.walletBudgets, true);
              const mdw = migrateWalletName(parsed.defaultWallet);
              state = {
                theme: migrateThemeName(parsed.theme),
                currency: CURRENCIES[parsed.currency] ? parsed.currency : 'INR',
                defaultWallet: validWallets.includes(mdw) ? mdw : 'Cash',
                hideBalance: Boolean(parsed.hideBalance),
                monthlyBudget: sanitizeAmount(parsed.monthlyBudget),
                walletBudgets: safeWB,
                categoryBudgets: safeCatBudgets,
                customCategories: sanitizeCustomCats(parsed.customCategories),
                transactions: safeTx
              };
              saveState();
              applyTheme();
              renderAll();
              showToast(`Restored ${safeTx.length} entries!`);
            } else {
              showToast('Invalid backup file');
            }
          } catch (err) {
            showToast('Could not read file');
          }
          e.target.value = '';
        };
        reader.readAsText(file);
      });

      document.getElementById('clear-data-btn').addEventListener('click', openConfirmSheet);
      document.getElementById('confirm-ok-btn').addEventListener('click', () => {
        state.transactions = [];
        state.monthlyBudget = 0;
        state.walletBudgets = {};
        state.categoryBudgets = {};
        activeFilter = 'All';
        activeWalletFilter = 'All';
        budgetSelectedWallet = 'All';
        searchQuery = '';
        document.getElementById('search-input').value = '';
        saveState();
        closeConfirmSheet();
        renderAll();
        showToast('All data reset to zero');
      });

      // ================================================================
      // SHORTCUTS, WEB SHARE TARGET & SERVICE WORKER
      // ================================================================
      function parseSharedExpense(rawText) {
        const cleaned = sanitizeText(rawText, 240);
        if (!cleaned) return null;

        const amountMatch =
          cleaned.match(/(?:rs\.?|inr|₹|\$|€|£)\s*([\d,]+(?:\.\d{1,2})?)/i) ||
          cleaned.match(/\b([\d,]+(?:\.\d{1,2})?)\b/);
        const rawAmt = amountMatch ? amountMatch[1].replace(/,/g, '') : '';
        const parsedAmt = sanitizeAmount(rawAmt);
        const amount = parsedAmt > 0 ? String(parsedAmt) : '';

        const isCredit = /\b(credited|credit|received|deposited|refund|cashback|salary|\bcr\b)/i.test(cleaned);
        const isDebit = /\b(debited|debit|spent|paid|withdrawn|purchase|sent|\bdr\b)/i.test(cleaned);
        const type = isCredit && !isDebit ? 'income' : 'expense';

        let wallet = '';
        if (/\b(card|visa|mastercard|rupay|credit|debit|pos|cc)\b/i.test(cleaned)) {
          wallet = 'Credit Card';
        } else if (/\b(cash|atm|hand)\b/i.test(cleaned)) {
          wallet = 'Cash';
        } else if (/\b(bank|neft|imps|rtgs|upi|gpay|google pay|phonepe|paytm|bhim|vpa)\b/i.test(cleaned)) {
          wallet = 'Bank';
        }

        const category = autoCategorize(cleaned, type);
        const date = parseFlexibleDate(cleaned) || todayISO();
        const note = sanitizeText(
          cleaned
            .replace(/(?:rs\.?|inr|₹|\$|€|£)\s*[\d,]+(?:\.\d{1,2})?/gi, ' ')
            .replace(/\b(your a\/?c|account|xx+\d+|is debited|is credited|debited by|credited by|debited|credited|via|on|at|to|avl bal.*|balance.*)\b/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim() || cleaned,
          MAX_TEXT_LENGTH
        );

        return { type, amount, wallet: wallet || state.defaultWallet, category, date, note };
      }

      function executeLaunchAction(shortcut, sharedCombined) {
        if (shortcut) {
          if (shortcut === 'add-cash') {
            switchTab('home');
            openTxSheet('expense', null, { wallet: 'Cash' });
          } else if (shortcut === 'add-card') {
            switchTab('home');
            openTxSheet('expense', null, { wallet: 'Credit Card' });
          } else if (shortcut === 'add-bank' || shortcut === 'add-upi') {
            switchTab('home');
            openTxSheet('expense', null, { wallet: 'Bank' });
          } else if (shortcut === 'summary') {
            switchTab('stats');
          }
          return true;
        }
        if (sharedCombined) {
          const parsed = parseSharedExpense(sharedCombined);
          if (parsed) {
            switchTab('home');
            openTxSheet(parsed.type, null, parsed);
            showToast('Shared text loaded — review & save');
          }
          return true;
        }
        return false;
      }

      window.handleNativeLaunch = function (shortcut, sharedText) {
        executeLaunchAction(
          sanitizeText(shortcut, 32).toLowerCase(),
          sanitizeText(sharedText, 240)
        );
      };

      function handleLaunchParams() {
        const params = new URLSearchParams(window.location.search);
        const shortcut = (params.get('shortcut') || '').trim().toLowerCase();
        const sharedCombined = [
          params.get('title'),
          params.get('text'),
          params.get('url')
        ].filter(Boolean).join(' ').trim();

        const handled = executeLaunchAction(shortcut, sharedCombined);
        if (handled && window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }

      // Register Service Worker on HTTP/HTTPS only (safe inside Android file:// WebView)
      if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.protocol === 'http:')) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('./sw.js').catch(() => {});
        });
      }

      // Boot
      applyTheme();
      renderAll();
      handleLaunchParams();
    })();
