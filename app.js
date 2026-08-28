// App State
let people = [];
let expenses = [];
let currencySymbol = '$';

// DOM Elements: Navigation
const navTabs = document.querySelectorAll('.nav-tab');
const viewSections = document.querySelectorAll('.view-section');
const navSummary = document.getElementById('nav-active-summary');
const resetBtn = document.getElementById('reset-all-btn');
const currencySelect = document.getElementById('currency-select');

// Tab Switching
navTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const targetId = tab.getAttribute('data-target');

    navTabs.forEach(t => t.classList.remove('active'));
    viewSections.forEach(v => v.classList.remove('active'));

    tab.classList.add('active');
    document.getElementById(targetId).classList.add('active');
  });
});

// Currency Switcher
currencySelect.addEventListener('change', (e) => {
  currencySymbol = e.target.value;
  renderHistory();
  recalculate();
});

// Reset Handler
resetBtn.addEventListener('click', () => {
  if (people.length === 0 && expenses.length === 0) return;
  if (confirm('Are you sure you want to reset all data?')) {
    people = [];
    expenses = [];
    updatePeopleUI();
    renderHistory();
    recalculate();
  }
});

function updateNavbar() {
  navSummary.textContent = `${people.length} People • ${expenses.length} Expenses`;
}

// Attach Form Listeners to all Person Forms (Dashboard & Roommates tab)
document.querySelectorAll('.add-person-form').forEach(form => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('.person-name-input');
    const name = input.value.trim();
    if (name && !people.includes(name)) {
      people.push(name);
      document.querySelectorAll('.person-name-input').forEach(i => (i.value = ''));
      updatePeopleUI();
      recalculate();
    }
  });
});

// Remove Person
window.removePerson = function(name) {
  people = people.filter(p => p !== name);
  expenses = expenses.filter(e => e.payer !== name);
  expenses.forEach(e => {
    e.splitWith = e.splitWith.filter(p => p !== name);
  });
  expenses = expenses.filter(e => e.splitWith.length > 0);

  updatePeopleUI();
  renderHistory();
  recalculate();
};

// Delete Single Expense Entry
window.deleteExpense = function(id) {
  expenses = expenses.filter(e => e.id !== id);
  renderHistory();
  recalculate();
};

window.toggleSplitPill = function(labelEl) {
  const checkbox = labelEl.querySelector('input');
  checkbox.checked = !checkbox.checked;
  
  // Sync all matching pills across views
  const val = checkbox.value;
  document.querySelectorAll(`.split-checkbox-group input[value="${val}"]`).forEach(cb => {
    cb.checked = checkbox.checked;
    cb.closest('.split-pill').classList.toggle('active', checkbox.checked);
  });
};

// Toggle Select All/None for all split sections
document.querySelectorAll('.toggle-all-split').forEach(btn => {
  btn.addEventListener('click', () => {
    const allCheckboxes = document.querySelectorAll('.split-checkbox-group input[type="checkbox"]');
    const allChecked = Array.from(allCheckboxes).every(cb => cb.checked);

    allCheckboxes.forEach(cb => {
      cb.checked = !allChecked;
      cb.closest('.split-pill').classList.toggle('active', !allChecked);
    });

    document.querySelectorAll('.toggle-all-split').forEach(b => {
      b.textContent = allChecked ? 'Select all' : 'Deselect all';
    });
  });
});

function updatePeopleUI() {
  document.querySelectorAll('.people-count-badge').forEach(b => {
    b.textContent = `${people.length} people`;
  });
  updateNavbar();

  const emptyStates = document.querySelectorAll('.people-empty');
  const chipContainers = document.querySelectorAll('.people-chips-container');
  const payerSelects = document.querySelectorAll('.expense-payer-select');
  const splitEmpties = document.querySelectorAll('.split-empty-indicator');
  const splitGroups = document.querySelectorAll('.split-checkboxes-target');
  const toggleBtns = document.querySelectorAll('.toggle-all-split');

  if (people.length === 0) {
    emptyStates.forEach(el => (el.style.display = 'flex'));
    chipContainers.forEach(el => (el.style.display = 'none'));

    payerSelects.forEach(select => {
      select.innerHTML = '<option value="" disabled selected>Add people first</option>';
      select.disabled = true;
    });

    splitEmpties.forEach(el => (el.style.display = 'block'));
    splitGroups.forEach(el => (el.style.display = 'none'));
    toggleBtns.forEach(el => (el.style.display = 'none'));
  } else {
    emptyStates.forEach(el => (el.style.display = 'none'));
    chipContainers.forEach(el => {
      el.style.display = 'flex';
      el.innerHTML = people.map(name => `
        <span class="chip">
          ${name}
          <span class="chip-remove" onclick="removePerson('${name}')">&times;</span>
        </span>
      `).join('');
    });

    payerSelects.forEach(select => {
      select.disabled = false;
      select.innerHTML = '<option value="" disabled selected>Select payer</option>' +
        people.map(name => `<option value="${name}">${name}</option>`).join('');
    });

    splitEmpties.forEach(el => (el.style.display = 'none'));
    splitGroups.forEach(el => {
      el.style.display = 'flex';
      el.innerHTML = people.map(name => `
        <label class="split-pill active" onclick="toggleSplitPill(this); event.preventDefault();">
          <input type="checkbox" value="${name}" checked />
          <span>${name}</span>
        </label>
      `).join('');
    });

    toggleBtns.forEach(el => {
      el.style.display = 'inline-block';
      el.textContent = 'Deselect all';
    });
  }
}

// Attach listeners to Expense Forms (Dashboard & Expenses tab)
document.querySelectorAll('.expense-entry-form').forEach(form => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const desc = form.querySelector('.expense-desc-input').value.trim();
    const amount = parseFloat(form.querySelector('.expense-amount-input').value);
    const payer = form.querySelector('.expense-payer-select').value;

    const splitWith = Array.from(
      form.querySelectorAll('.split-checkbox-group input[type="checkbox"]:checked')
    ).map(cb => cb.value);

    if (!desc || isNaN(amount) || !payer) return;

    if (splitWith.length === 0) {
      alert('Please select at least one person to split this expense with.');
      return;
    }

    expenses.push({ id: Date.now(), desc, amount, payer, splitWith });
    document.querySelectorAll('.expense-desc-input').forEach(i => (i.value = ''));
    document.querySelectorAll('.expense-amount-input').forEach(i => (i.value = ''));

    renderHistory();
    recalculate();
  });
});

function renderHistory() {
  document.querySelectorAll('.expense-count-badge').forEach(b => {
    b.textContent = `${expenses.length} logged`;
  });
  updateNavbar();

  const emptyStates = document.querySelectorAll('.history-empty');
  const historyLists = document.querySelectorAll('.history-list-container');

  if (expenses.length === 0) {
    emptyStates.forEach(el => (el.style.display = 'flex'));
    historyLists.forEach(el => (el.style.display = 'none'));
  } else {
    emptyStates.forEach(el => (el.style.display = 'none'));
    const html = expenses.map(e => `
      <li class="list-row">
        <div>
          <strong>${e.desc}</strong>
          <div style="font-size: 0.75rem; color: var(--text-muted)">
            Paid by ${e.payer} • Split (${e.splitWith.length}): ${e.splitWith.join(', ')}
          </div>
        </div>
        <div class="expense-right-meta">
          <strong style="color: var(--text-main);">${currencySymbol}${e.amount.toFixed(2)}</strong>
          <button type="button" class="btn-delete-expense" onclick="deleteExpense(${e.id})" title="Delete expense">&times;</button>
        </div>
      </li>
    `).join('');

    historyLists.forEach(el => {
      el.style.display = 'flex';
      el.innerHTML = html;
    });
  }
}

// Balance Calculation & Debt Minimization
function recalculate() {
  const balanceEmpties = document.querySelectorAll('.balance-empty');
  const balanceLists = document.querySelectorAll('.balance-list-container');
  const settlementEmpties = document.querySelectorAll('.settlement-empty');
  const settlementLists = document.querySelectorAll('.settlement-list-container');
  const settlementBadges = document.querySelectorAll('.settlement-count-badge');

  if (people.length === 0 || expenses.length === 0) {
    balanceEmpties.forEach(el => (el.style.display = 'flex'));
    balanceLists.forEach(el => (el.style.display = 'none'));
    settlementEmpties.forEach(el => {
      el.style.display = 'flex';
      el.querySelector('span:last-child').textContent = 'Add an expense to see the plan.';
    });
    settlementLists.forEach(el => (el.style.display = 'none'));
    settlementBadges.forEach(b => (b.textContent = '0 payments'));
    return;
  }

  const balances = {};
  people.forEach(p => (balances[p] = 0));

  expenses.forEach(e => {
    if (e.splitWith.length > 0) {
      const splitAmount = e.amount / e.splitWith.length;
      balances[e.payer] += e.amount;
      e.splitWith.forEach(person => {
        balances[person] -= splitAmount;
      });
    }
  });

  const balanceHTML = Object.entries(balances).map(([person, amt]) => {
    const isPos = amt >= 0.005;
    const formatted = Math.abs(amt).toFixed(2);
    return `
      <li class="list-row">
        <span>${person}</span>
        <span class="${isPos ? 'balance-positive' : 'balance-negative'}">
          ${isPos ? '+' : '-'}${currencySymbol}${formatted}
        </span>
      </li>
    `;
  }).join('');

  balanceEmpties.forEach(el => (el.style.display = 'none'));
  balanceLists.forEach(el => {
    el.style.display = 'flex';
    el.innerHTML = balanceHTML;
  });

  let debtors = [];
  let creditors = [];

  for (const [person, balance] of Object.entries(balances)) {
    if (balance < -0.01) debtors.push({ person, amount: -balance });
    else if (balance > 0.01) creditors.push({ person, amount: balance });
  }

  const settlements = [];
  let d = 0, c = 0;

  while (d < debtors.length && c < creditors.length) {
    const debtor = debtors[d];
    const creditor = creditors[c];
    const payment = Math.min(debtor.amount, creditor.amount);

    settlements.push({
      from: debtor.person,
      to: creditor.person,
      amount: payment
    });

    debtor.amount -= payment;
    creditor.amount -= payment;

    if (debtor.amount < 0.01) d++;
    if (creditor.amount < 0.01) c++;
  }

  settlementBadges.forEach(b => (b.textContent = `${settlements.length} payments`));

  if (settlements.length === 0) {
    settlementEmpties.forEach(el => {
      el.style.display = 'flex';
      el.querySelector('span:last-child').textContent = 'Everyone is all square!';
    });
    settlementLists.forEach(el => (el.style.display = 'none'));
  } else {
    const settlementHTML = settlements.map(s => `
      <div class="settle-row">
        <span><b>${s.from}</b> pays <b>${s.to}</b></span>
        <span class="settle-amount">${currencySymbol}${s.amount.toFixed(2)}</span>
      </div>
    `).join('');

    settlementEmpties.forEach(el => (el.style.display = 'none'));
    settlementLists.forEach(el => {
      el.style.display = 'flex';
      el.innerHTML = settlementHTML;
    });
  }
}
