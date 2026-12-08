
import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API = 'http://localhost:8080/api';

const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const money = value => `₹${(Number(value) || 0).toFixed(2)}`;

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('trackerUser')) || null;
    } catch {
      return null;
    }
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const [subscriptions, setSubscriptions] = useState([]);
  const [payments, setPayments] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [updatingUsageId, setUpdatingUsageId] = useState(null);

  // Search and filter state
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('default');

  const emptyForm = {
    serviceName: '',
    category: '',
    amount: '',
    billingCycle: 'Monthly',
    startDate: '',
    nextPaymentDate: '',
    status: 'Active',
    lastUsedDate: '',
    usageStatus: 'Not Used'
  };

  const emptyPaymentForm = {
    amountPaid: '',
    paymentDate: '',
    paymentStatus: 'Paid',
    subscriptionId: ''
  };

  const [form, setForm] = useState(emptyForm);
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    const savedUser = (() => { try { return JSON.parse(localStorage.getItem('trackerUser')); } catch { return null; } })();
    return Number(localStorage.getItem(`trackerBudget_${savedUser?.userId || 'guest'}`)) || 0;
  });
  const [budgetInput, setBudgetInput] = useState('');

  // LOGIN
  async function handleLogin(event) {
    event.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        setMessage('Invalid email or password.');
        return;
      }

      const data = await response.json();
      const loggedInUser = {
        userId: data.userId,
        name: data.name,
        email: data.email
      };

      localStorage.setItem('trackerUser', JSON.stringify(loggedInUser));
      setUser(loggedInUser);
      setMessage('');
    } catch {
      setMessage('Unable to connect to backend. Check Spring Boot.');
    } finally {
      setLoading(false);
    }
  }

  // LOAD DATA
  async function loadData() {
    if (!user) return;

    try {
      const [subscriptionResponse, paymentResponse] = await Promise.all([
        fetch(`${API}/subscriptions`),
        fetch(`${API}/payments`)
      ]);

      if (!subscriptionResponse.ok || !paymentResponse.ok) {
        throw new Error('Unable to load data');
      }

      const subscriptionData = await subscriptionResponse.json();
      const paymentData = await paymentResponse.json();

      setSubscriptions(
        subscriptionData.filter(
          item => Number(item.userId) === Number(user.userId)
        )
      );
      setPayments(paymentData);
    } catch {
      setMessage('Could not load dashboard data. Check your backend.');
    }
  }

  useEffect(() => {
    if (user) {
      loadData();
      const savedBudget = Number(localStorage.getItem(`trackerBudget_${user.userId}`)) || 0;
      setMonthlyBudget(savedBudget);
      setBudgetInput(savedBudget ? String(savedBudget) : '');
    }
  }, [user]);


  // FORM HANDLERS
  function handleFormChange(event) {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  }

  function handlePaymentFormChange(event) {
    const { name, value } = event.target;
    setPaymentForm(previous => ({ ...previous, [name]: value }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(subscription) {
    setEditingId(subscription.subscriptionId);
    setForm({
      serviceName: subscription.serviceName || '',
      category: subscription.category || '',
      amount: subscription.amount || '',
      billingCycle: subscription.billingCycle || 'Monthly',
      startDate: subscription.startDate || '',
      nextPaymentDate: subscription.nextPaymentDate || '',
      status: subscription.status || 'Active',
      lastUsedDate: subscription.lastUsedDate || '',
      usageStatus: subscription.usageStatus || 'Not Used'
    });
    setShowForm(true);
  }

  // SAVE SUBSCRIPTION
  async function saveSubscription(event) {
    event.preventDefault();

    const duplicate = subscriptions.find(item =>
      Number(item.subscriptionId) !== Number(editingId) &&
      (item.serviceName || '').trim().toLowerCase() === form.serviceName.trim().toLowerCase() &&
      item.status !== 'Cancelled'
    );
    if (duplicate && !window.confirm(`${form.serviceName} already exists in your subscriptions. Add another record anyway?`)) return;

    const requestData = {
      ...form,
      amount: Number(form.amount),
      lastUsedDate: form.lastUsedDate || null,
      userId: user.userId
    };

    try {
      const response = await fetch(
        editingId
          ? `${API}/subscriptions/${editingId}`
          : `${API}/subscriptions`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestData)
        }
      );

      if (!response.ok) throw new Error('Unable to save subscription');

      setMessage(editingId
        ? 'Subscription updated successfully.'
        : 'Subscription added successfully.');

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadData();
    } catch {
      setMessage('Unable to save subscription. Check the entered details and backend.');
    }
  }

  // UPDATE USAGE
  async function updateUsageStatus(subscription, newStatus) {
    setUpdatingUsageId(subscription.subscriptionId);
    setMessage('');

    const requestData = {
      serviceName: subscription.serviceName,
      category: subscription.category,
      amount: Number(subscription.amount),
      billingCycle: subscription.billingCycle,
      startDate: subscription.startDate,
      nextPaymentDate: subscription.nextPaymentDate,
      status: subscription.status,
      userId: user.userId,
      usageStatus: newStatus,
      lastUsedDate: newStatus === 'Used'
        ? todayString()
        : subscription.lastUsedDate || null
    };

    try {
      const response = await fetch(
        `${API}/subscriptions/${subscription.subscriptionId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestData)
        }
      );

      if (!response.ok) throw new Error('Unable to update usage');

      setMessage(`${subscription.serviceName} marked as ${newStatus}.`);
      await loadData();
    } catch {
      setMessage('Unable to update usage status. Check the backend.');
    } finally {
      setUpdatingUsageId(null);
    }
  }

  // SAVE PAYMENT
  async function savePayment(event) {
    event.preventDefault();

    const requestData = {
      amountPaid: Number(paymentForm.amountPaid),
      paymentDate: paymentForm.paymentDate,
      paymentStatus: paymentForm.paymentStatus,
      subscriptionId: Number(paymentForm.subscriptionId)
    };

    try {
      const response = await fetch(`${API}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      });

      if (!response.ok) throw new Error('Unable to save payment');

      setMessage('Payment added successfully.');
      setShowPaymentForm(false);
      setPaymentForm(emptyPaymentForm);
      await loadData();
    } catch {
      setMessage('Unable to save payment. Check payment details and backend.');
    }
  }

  // DELETE SUBSCRIPTION
  async function deleteSubscription(id) {
    if (!window.confirm('Are you sure you want to delete this subscription?')) {
      return;
    }

    try {
      const response = await fetch(`${API}/subscriptions/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Delete failed');

      setMessage('Subscription deleted successfully.');
      await loadData();
    } catch {
      setMessage('Could not delete. This subscription may have linked payments.');
    }
  }

  function logout() {
    localStorage.removeItem('trackerUser');
    setUser(null);
    setSubscriptions([]);
    setPayments([]);
    setEmail('');
    setPassword('');
    setMessage('');
  }

  // MONTHLY COST
  function getMonthlyAmount(item) {
    const amount = Number(item.amount) || 0;
    const cycle = (item.billingCycle || '').toLowerCase();

    if (cycle === 'monthly') return amount;
    if (cycle === 'yearly' || cycle === 'annually') return amount / 12;
    if (cycle === 'weekly') return amount * 4.33;
    return 0;
  }

  const activeSubscriptions = subscriptions.filter(
    item => item.status === 'Active'
  );

  const totalMonthly = activeSubscriptions.reduce(
    (total, item) => total + getMonthlyAmount(item), 0
  );

  const estimatedYearly = totalMonthly * 12;

  // SEARCH, FILTER AND SORT
  const categories = useMemo(
    () => [...new Set(
      subscriptions
        .map(item => item.category)
        .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b)),
    [subscriptions]
  );

  const filteredSubscriptions = useMemo(() => {
    let result = [...subscriptions];

    const query = searchText.trim().toLowerCase();

    if (query) {
      result = result.filter(item =>
        (item.serviceName || '').toLowerCase().includes(query)
      );
    }

    if (categoryFilter !== 'All') {
      result = result.filter(
        item => item.category === categoryFilter
      );
    }

    if (statusFilter !== 'All') {
      result = result.filter(
        item => item.status === statusFilter
      );
    }

    if (sortBy === 'amountLow') {
      result.sort((a, b) => Number(a.amount) - Number(b.amount));
    } else if (sortBy === 'amountHigh') {
      result.sort((a, b) => Number(b.amount) - Number(a.amount));
    } else if (sortBy === 'dateSoon') {
      result.sort((a, b) =>
        (a.nextPaymentDate || '9999-12-31')
          .localeCompare(b.nextPaymentDate || '9999-12-31')
      );
    } else if (sortBy === 'dateLate') {
      result.sort((a, b) =>
        (b.nextPaymentDate || '').localeCompare(a.nextPaymentDate || '')
      );
    } else if (sortBy === 'name') {
      result.sort((a, b) =>
        (a.serviceName || '').localeCompare(b.serviceName || '')
      );
    }

    return result;
  }, [subscriptions, searchText, categoryFilter, statusFilter, sortBy]);

  function clearFilters() {
    setSearchText('');
    setCategoryFilter('All');
    setStatusFilter('All');
    setSortBy('default');
  }

  // PAYMENTS FOR CURRENT USER'S SUBSCRIPTIONS
  const userPayments = payments.filter(payment =>
    subscriptions.some(
      subscription =>
        Number(subscription.subscriptionId) === Number(payment.subscriptionId)
    )
  );

  const paidPayments = userPayments.filter(
    payment => (payment.paymentStatus || '').toLowerCase() === 'paid'
  );

  const totalActualPayments = paidPayments.reduce(
    (total, payment) => total + (Number(payment.amountPaid) || 0), 0
  );

  // DATES
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingSubscriptions = activeSubscriptions
    .filter(item => item.nextPaymentDate)
    .map(item => {
      const dueDate = new Date(`${item.nextPaymentDate}T00:00:00`);
      const daysLeft = Math.ceil(
        (dueDate - today) / (1000 * 60 * 60 * 24)
      );
      return { ...item, daysLeft };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const overdueSubscriptions = upcomingSubscriptions.filter(
    item => item.daysLeft < 0
  );

  const dueIn7Days = upcomingSubscriptions.filter(
    item => item.daysLeft >= 0 && item.daysLeft <= 7
  );

  const dueIn30Days = upcomingSubscriptions.filter(
    item => item.daysLeft >= 0 && item.daysLeft <= 30
  );

  // WASTE DETECTOR
  const unusedSubscriptions = activeSubscriptions
    .filter(item => {
      if (item.usageStatus !== 'Not Used') return false;

      const referenceDate = item.lastUsedDate || item.startDate;
      if (!referenceDate) return false;

      const lastUsed = new Date(`${referenceDate}T00:00:00`);
      const unusedDays = Math.floor(
        (today - lastUsed) / (1000 * 60 * 60 * 24)
      );

      return unusedDays >= 30;
    })
    .map(item => {
      const referenceDate = item.lastUsedDate || item.startDate;
      const lastUsed = new Date(`${referenceDate}T00:00:00`);
      const unusedDays = Math.floor(
        (today - lastUsed) / (1000 * 60 * 60 * 24)
      );

      return {
        ...item,
        unusedDays,
        monthlyCost: getMonthlyAmount(item)
      };
    });

  const potentialMonthlySavings = unusedSubscriptions.reduce(
    (total, item) => total + item.monthlyCost, 0
  );

  // SIX-MONTH ANALYTICS
  const monthlyAnalytics = [];

  for (let i = 5; i >= 0; i--) {
    const monthDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const year = monthDate.getFullYear();
    const month = String(monthDate.getMonth() + 1).padStart(2, '0');

    monthlyAnalytics.push({
      key: `${year}-${month}`,
      label: monthDate.toLocaleString('en-IN', { month: 'short' }),
      amount: 0
    });
  }

  paidPayments.forEach(payment => {
    if (!payment.paymentDate) return;

    const month = monthlyAnalytics.find(
      item => item.key === payment.paymentDate.substring(0, 7)
    );

    if (month) month.amount += Number(payment.amountPaid) || 0;
  });

  const maxMonthlyPayment = Math.max(
    ...monthlyAnalytics.map(item => item.amount), 1
  );

  // CATEGORY ANALYTICS
  const categoryTotals = {};

  paidPayments.forEach(payment => {
    const subscription = subscriptions.find(
      item => Number(item.subscriptionId) === Number(payment.subscriptionId)
    );

    if (!subscription) return;

    const category = subscription.category || 'Other';
    categoryTotals[category] =
      (categoryTotals[category] || 0) + (Number(payment.amountPaid) || 0);
  });

  const categoryAnalytics = Object.entries(categoryTotals)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const maxCategoryPayment = Math.max(
    ...categoryAnalytics.map(item => item.amount), 1
  );

  // SUBSCRIPTION COST COMPARISON (active subscriptions only)
  const costComparison = activeSubscriptions
    .map(item => ({
      ...item,
      monthlyEquivalent: getMonthlyAmount(item),
      yearlyEquivalent: getMonthlyAmount(item) * 12
    }))
    .sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent);

  const highestCostSubscription = costComparison[0] || null;
  const lowestCostSubscription = costComparison.length
    ? costComparison[costComparison.length - 1]
    : null;
  const maxComparisonCost = Math.max(
    ...costComparison.map(item => item.monthlyEquivalent), 1
  );

  const comparisonCategoryTotals = Object.entries(
    costComparison.reduce((totals, item) => {
      const category = item.category || 'Other';
      totals[category] = (totals[category] || 0) + item.monthlyEquivalent;
      return totals;
    }, {})
  )
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const highestCostCategory = comparisonCategoryTotals[0] || null;
  const maxComparisonCategory = Math.max(
    ...comparisonCategoryTotals.map(item => item.amount), 1
  );

  const highestSpendingCategory =
    categoryAnalytics.length ? categoryAnalytics[0].category : 'No data';

  // EXPORT HELPERS
  function csvCell(value) {
    const text = value === null || value === undefined ? '' : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  }

  function downloadCsv(filename, headers, rows) {
    const content = [headers, ...rows]
      .map(row => row.map(csvCell).join(','))
      .join('\r\n');
    const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMessage(`${filename} downloaded.`);
  }

  function exportSubscriptionsCsv() {
    const rows = subscriptions.map(item => [
      item.subscriptionId, item.serviceName, item.category, item.amount,
      item.billingCycle, item.startDate, item.nextPaymentDate,
      item.status, item.usageStatus || '', item.lastUsedDate || ''
    ]);
    downloadCsv('subscriptions-report.csv', [
      'Subscription ID', 'Service Name', 'Category', 'Amount', 'Billing Cycle',
      'Start Date', 'Next Payment Date', 'Status', 'Usage Status', 'Last Used Date'
    ], rows);
  }

  function exportPaymentsCsv() {
    const rows = userPayments.map(payment => {
      const subscription = subscriptions.find(item =>
        Number(item.subscriptionId) === Number(payment.subscriptionId)
      );
      return [
        payment.paymentId, subscription?.serviceName || 'Unknown subscription',
        payment.amountPaid, payment.paymentDate, payment.paymentStatus,
        payment.subscriptionId
      ];
    });
    downloadCsv('payment-history-report.csv', [
      'Payment ID', 'Subscription', 'Amount Paid', 'Payment Date',
      'Payment Status', 'Subscription ID'
    ], rows);
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function printExpenseReport(period) {
    const now = new Date();
    const year = now.getFullYear();
    const monthKey = `${year}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const selectedPayments = paidPayments.filter(payment => {
      if (!payment.paymentDate) return false;
      return period === 'month'
        ? payment.paymentDate.substring(0, 7) === monthKey
        : payment.paymentDate.substring(0, 4) === String(year);
    });
    const total = selectedPayments.reduce(
      (sum, payment) => sum + (Number(payment.amountPaid) || 0), 0
    );
    const reportCategoryTotals = {};
    selectedPayments.forEach(payment => {
      const subscription = subscriptions.find(item =>
        Number(item.subscriptionId) === Number(payment.subscriptionId)
      );
      const category = subscription?.category || 'Other';
      reportCategoryTotals[category] =
        (reportCategoryTotals[category] || 0) + (Number(payment.amountPaid) || 0);
    });
    const periodLabel = period === 'month'
      ? now.toLocaleString('en-IN', { month: 'long', year: 'numeric' })
      : String(year);
    const paymentRows = selectedPayments.map(payment => {
      const subscription = subscriptions.find(item =>
        Number(item.subscriptionId) === Number(payment.subscriptionId)
      );
      return `<tr><td>${escapeHtml(payment.paymentDate)}</td><td>${escapeHtml(subscription?.serviceName || 'Unknown')}</td><td>${escapeHtml(payment.paymentStatus)}</td><td>${money(payment.amountPaid)}</td></tr>`;
    }).join('');
    const categoryRows = Object.entries(reportCategoryTotals).map(([category, amount]) =>
      `<tr><td>${escapeHtml(category)}</td><td>${money(amount)}</td></tr>`
    ).join('');

    const reportWindow = window.open('', '_blank', 'width=900,height=700');
    if (!reportWindow) {
      setMessage('Please allow pop-ups to generate the PDF report.');
      return;
    }
    reportWindow.document.write(`<!DOCTYPE html><html><head><title>Expense Report - ${escapeHtml(periodLabel)}</title><style>
      body{font-family:Arial,sans-serif;padding:32px;color:#202938}h1{color:#172554;margin-bottom:4px}.muted{color:#667085;margin-bottom:24px}.summary{padding:18px;background:#f1f5fb;border-radius:8px;margin:20px 0}h2{font-size:18px;margin-top:28px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{padding:10px;border:1px solid #dce2ea;text-align:left;font-size:13px}th{background:#f1f5fb}.empty{color:#667085}@media print{button{display:none}}
      </style></head><body><h1>Subscription Tracker</h1><div class="muted">${period === 'month' ? 'Monthly' : 'Yearly'} Expense Report · ${escapeHtml(periodLabel)}</div>
      <div class="summary"><strong>Total recorded payments: ${money(total)}</strong><br/>Number of paid transactions: ${selectedPayments.length}<br/>Estimated yearly cost of active subscriptions: ${money(estimatedYearly)}</div>
      <h2>Category-wise Spending</h2><table><thead><tr><th>Category</th><th>Amount</th></tr></thead><tbody>${categoryRows || '<tr><td colspan="2">No paid transactions for this period.</td></tr>'}</tbody></table>
      <h2>Payment Details</h2><table><thead><tr><th>Date</th><th>Subscription</th><th>Status</th><th>Amount</th></tr></thead><tbody>${paymentRows || '<tr><td colspan="4">No paid transactions for this period.</td></tr>'}</tbody></table>
      <p class="muted">Generated on ${escapeHtml(todayString())}. This report includes payment records marked Paid.</p><script>window.onload=()=>window.print();</script></body></html>`);
    reportWindow.document.close();
    setMessage(`${periodLabel} expense report opened. Choose Save as PDF in the print dialog.`);
  }

  // BUDGET, REMINDERS AND BACKUP HELPERS
  const budgetRemaining = monthlyBudget - totalMonthly;
  const budgetUsagePercent = monthlyBudget > 0 ? Math.min((totalMonthly / monthlyBudget) * 100, 100) : 0;

  function saveBudget(event) {
    event.preventDefault();
    const value = Number(budgetInput);
    if (!Number.isFinite(value) || value <= 0) {
      setMessage('Enter a monthly budget greater than zero.');
      return;
    }
    setMonthlyBudget(value);
    localStorage.setItem(`trackerBudget_${user.userId}`, String(value));
    setMessage('Monthly budget saved.');
  }

  async function enablePaymentNotifications() {
    if (!("Notification" in window)) {
      setMessage('This browser does not support desktop notifications.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      setMessage('Notification permission was not granted.');
      return;
    }
    const dueSoon = upcomingSubscriptions.filter(item => item.daysLeft >= 0 && item.daysLeft <= 7);
    const overdue = upcomingSubscriptions.filter(item => item.daysLeft < 0);
    new Notification('Subscription Tracker reminders', {
      body: `${overdue.length} overdue and ${dueSoon.length} due within 7 days. Open the dashboard for details.`
    });
    setMessage('Browser notifications enabled. Keep the dashboard open to check reminders.');
  }

  function downloadBackup() {
    const backup = {
      app: 'Subscription Tracker',
      exportedAt: new Date().toISOString(),
      user: { userId: user.userId, name: user.name, email: user.email },
      subscriptions,
      payments: userPayments,
      monthlyBudget
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'subscription-tracker-backup.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMessage('Backup downloaded. Keep it somewhere safe.');
  }

  // LOGIN SCREEN
  if (!user) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="logo">S</div>
          <h1>Subscription Tracker</h1>
          <p className="subtitle">
            Manage all your subscriptions in one place.
          </p>

          <form onSubmit={handleLogin}>
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          {message && <p className="message">{message}</p>}
          <p className="footer-text">Your subscriptions. Your control.</p>
        </div>
      </div>
    );
  }

  // DASHBOARD
  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <h2>Subscription Tracker</h2>
          <p>Welcome, {user.name}!</p>
        </div>
        <button className="logout-button" onClick={logout}>Logout</button>
      </header>

      <main className="dashboard-content">
        <h1>Dashboard</h1>
        <p className="subtitle">
          Manage subscriptions and recurring expenses in one place.
        </p>

        {message && <p className="dashboard-message">{message}</p>}

        {/* SUMMARY */}
        <section className="summary-grid">
          <div className="summary-card">
            <span>Total Subscriptions</span>
            <h2>{subscriptions.length}</h2>
          </div>
          <div className="summary-card">
            <span>Active Subscriptions</span>
            <h2>{activeSubscriptions.length}</h2>
          </div>
          <div className="summary-card">
            <span>Estimated Monthly Spending</span>
            <h2>{money(totalMonthly)}</h2>
          </div>
          <div className="summary-card">
            <span>Payment Records</span>
            <h2>{userPayments.length}</h2>
          </div>
        </section>

        {/* MONTHLY BUDGET PLANNER */}
        <section className="budget-section">
          <div className="section-heading">
            <h2>Monthly Budget Planner</h2>
            <span className={monthlyBudget > 0 && budgetRemaining < 0 ? 'budget-status over' : 'budget-status'}>
              {monthlyBudget > 0 ? (budgetRemaining < 0 ? 'Over budget' : 'Within budget') : 'Budget not set'}
            </span>
          </div>
          <form className="budget-form" onSubmit={saveBudget}>
            <div>
              <label htmlFor="monthlyBudget">Monthly budget (₹)</label>
              <input id="monthlyBudget" type="number" min="1" step="0.01" value={budgetInput}
                onChange={event => setBudgetInput(event.target.value)} placeholder="Example: 5000" required />
            </div>
            <button type="submit">Save Budget</button>
          </form>
          {monthlyBudget > 0 ? (
            <>
              <div className="budget-metrics">
                <span>Budget: <strong>{money(monthlyBudget)}</strong></span>
                <span>Estimated monthly cost: <strong>{money(totalMonthly)}</strong></span>
                <span>{budgetRemaining >= 0 ? 'Remaining' : 'Over by'}: <strong>{money(Math.abs(budgetRemaining))}</strong></span>
              </div>
              <div className="budget-track"><div className={budgetRemaining < 0 ? 'budget-fill over' : 'budget-fill'} style={{ width: `${budgetUsagePercent}%` }} /></div>
              <p className="analytics-note">Budget calculations use active subscriptions and their monthly-equivalent costs.</p>
            </>
          ) : <p className="analytics-note">Set a monthly budget to track your recurring subscription spending.</p>}
        </section>

        {/* SUBSCRIPTIONS HEADING */}
        <section className="section-heading">
          <h2>My Subscriptions</h2>
          <button onClick={openAddForm}>+ Add Subscription</button>
        </section>

        {/* SEARCH AND FILTERS */}
        <section className="filter-panel">
          <h3>Search and Filter Subscriptions</h3>

          <div className="filter-grid">
            <div>
              <label htmlFor="subscriptionSearch">Search service</label>
              <input
                id="subscriptionSearch"
                type="search"
                placeholder="Search Netflix, Spotify..."
                value={searchText}
                onChange={event => setSearchText(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="categoryFilter">Category</label>
              <select
                id="categoryFilter"
                value={categoryFilter}
                onChange={event => setCategoryFilter(event.target.value)}
              >
                <option value="All">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="statusFilter">Status</label>
              <select
                id="statusFilter"
                value={statusFilter}
                onChange={event => setStatusFilter(event.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label htmlFor="sortBy">Sort by</label>
              <select
                id="sortBy"
                value={sortBy}
                onChange={event => setSortBy(event.target.value)}
              >
                <option value="default">Default order</option>
                <option value="name">Service name (A-Z)</option>
                <option value="amountLow">Amount (low to high)</option>
                <option value="amountHigh">Amount (high to low)</option>
                <option value="dateSoon">Next payment (soonest)</option>
                <option value="dateLate">Next payment (latest)</option>
              </select>
            </div>
          </div>

          <div className="filter-footer">
            <span>
              Showing {filteredSubscriptions.length} of {subscriptions.length} subscriptions
            </span>
            <button type="button" className="clear-filter-button" onClick={clearFilters}>
              Clear Filters
            </button>
          </div>
        </section>

        {/* SUBSCRIPTION FORM */}
        {showForm && (
          <form className="subscription-form" onSubmit={saveSubscription}>
            <h2>{editingId ? 'Edit Subscription' : 'Add Subscription'}</h2>

            <div className="form-grid">
              <div>
                <label>Service Name</label>
                <input name="serviceName" value={form.serviceName}
                  onChange={handleFormChange} required />
              </div>
              <div>
                <label>Category</label>
                <input name="category" value={form.category}
                  onChange={handleFormChange} required />
              </div>
              <div>
                <label>Amount (₹)</label>
                <input name="amount" type="number" min="0.01" step="0.01"
                  value={form.amount} onChange={handleFormChange} required />
              </div>
              <div>
                <label>Billing Cycle</label>
                <select name="billingCycle" value={form.billingCycle}
                  onChange={handleFormChange}>
                  <option>Monthly</option>
                  <option>Yearly</option>
                  <option>Weekly</option>
                </select>
              </div>
              <div>
                <label>Start Date</label>
                <input name="startDate" type="date" value={form.startDate}
                  onChange={handleFormChange} required />
              </div>
              <div>
                <label>Next Payment Date</label>
                <input name="nextPaymentDate" type="date"
                  value={form.nextPaymentDate} onChange={handleFormChange} required />
              </div>
              <div>
                <label>Subscription Status</label>
                <select name="status" value={form.status} onChange={handleFormChange}>
                  <option>Active</option>
                  <option>Paused</option>
                  <option>Cancelled</option>
                </select>
              </div>
              <div>
                <label>Usage Status</label>
                <select name="usageStatus" value={form.usageStatus}
                  onChange={handleFormChange}>
                  <option>Used</option>
                  <option>Not Used</option>
                </select>
              </div>
              <div>
                <label>Last Used Date</label>
                <input name="lastUsedDate" type="date"
                  value={form.lastUsedDate} onChange={handleFormChange} />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit">
                {editingId ? 'Update Subscription' : 'Save Subscription'}
              </button>
              <button type="button" className="cancel-button"
                onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* FILTERED SUBSCRIPTION LIST */}
        <section className="subscription-list">
          {filteredSubscriptions.length === 0 ? (
            <p className="empty-message">
              No subscriptions match your search or filters. Try changing
              your filters or click Clear Filters.
            </p>
          ) : (
            filteredSubscriptions.map(item => (
              <div className="subscription-card" key={item.subscriptionId}>
                <div className="subscription-info">
                  <h3>{item.serviceName}</h3>
                  <p>{item.category} · {item.billingCycle}</p>
                  <p>Next payment: {item.nextPaymentDate || 'Not set'}</p>
                  <p>Usage: {item.usageStatus || 'Not Used'}</p>
                  <p>Last used: {item.lastUsedDate || 'Not recorded'}</p>
                  <span className="status">{item.status}</span>
                </div>

                <div className="subscription-price">
                  <h3>{money(item.amount)}</h3>
                  <button
                    disabled={updatingUsageId === item.subscriptionId || item.usageStatus === 'Used'}
                    onClick={() => updateUsageStatus(item, 'Used')}
                  >
                    {updatingUsageId === item.subscriptionId ? 'Updating...' : 'Mark as Used'}
                  </button>
                  <button
                    disabled={updatingUsageId === item.subscriptionId || item.usageStatus === 'Not Used'}
                    onClick={() => updateUsageStatus(item, 'Not Used')}
                  >
                    Mark as Not Used
                  </button>
                  <button onClick={() => openEditForm(item)}>Edit</button>
                  <button className="delete-button"
                    onClick={() => deleteSubscription(item.subscriptionId)}>
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        {/* WASTE DETECTOR */}
        <section className="payments-section waste-section">
          <h2>Subscription Waste Detector</h2>
          <p className="subtitle">
            Find active subscriptions not used for 30 days or more.
          </p>

          <div className="summary-grid waste-summary">
            <div className="summary-card">
              <span>Unused Subscriptions</span>
              <h2>{unusedSubscriptions.length}</h2>
            </div>
            <div className="summary-card">
              <span>Potential Monthly Savings</span>
              <h2>{money(potentialMonthlySavings)}</h2>
            </div>
          </div>

          {unusedSubscriptions.length === 0 ? (
            <p className="empty-message">
              No subscriptions currently meet the 30-day unused criteria.
            </p>
          ) : (
            <>
              <h3>Subscriptions to Review</h3>
              {unusedSubscriptions.map(item => (
                <div className="payment-row" key={item.subscriptionId}>
                  <span>{item.serviceName}</span>
                  <span>Unused for {item.unusedDays} days</span>
                  <span>{money(item.monthlyCost)}/month</span>
                  <button onClick={() => openEditForm(item)}>Review</button>
                </div>
              ))}
              <p className="analytics-note">
                Review these subscriptions before deciding whether to cancel.
                Potential savings are estimates.
              </p>
            </>
          )}
        </section>

        {/* UPCOMING PAYMENTS */}
        <section className="payments-section">
          <h2>Upcoming Payments & Reminders</h2>

          <div className="summary-grid reminder-summary">
            <div className="summary-card">
              <span>Overdue</span>
              <h2>{overdueSubscriptions.length}</h2>
            </div>
            <div className="summary-card">
              <span>Due Within 7 Days</span>
              <h2>{dueIn7Days.length}</h2>
            </div>
            <div className="summary-card">
              <span>Due Within 30 Days</span>
              <h2>{dueIn30Days.length}</h2>
            </div>
          </div>

          {upcomingSubscriptions.length === 0 ? (
            <p className="empty-message">No upcoming payments found.</p>
          ) : (
            upcomingSubscriptions.map(item => (
              <div className="payment-row" key={item.subscriptionId}>
                <span>{item.serviceName}</span>
                <span>{money(item.amount)}</span>
                <span>{item.nextPaymentDate}</span>
                <span>
                  {item.daysLeft < 0
                    ? `${Math.abs(item.daysLeft)} days overdue`
                    : item.daysLeft === 0
                      ? 'Due today'
                      : `${item.daysLeft} days left`}
                </span>
              </div>
            ))
          )}
        </section>

        {/* PAYMENT HISTORY */}
        <section className="payments-section">
          <div className="section-heading">
            <h2>Payment History</h2>
            <button
              onClick={() => {
                setPaymentForm(emptyPaymentForm);
                setShowPaymentForm(true);
              }}
              disabled={subscriptions.length === 0}
            >
              + Add Payment
            </button>
          </div>

          {showPaymentForm && (
            <form className="subscription-form" onSubmit={savePayment}>
              <h2>Add Payment</h2>

              <div className="form-grid">
                <div>
                  <label>Subscription</label>
                  <select name="subscriptionId"
                    value={paymentForm.subscriptionId}
                    onChange={handlePaymentFormChange} required>
                    <option value="">Select Subscription</option>
                    {subscriptions.map(item => (
                      <option key={item.subscriptionId} value={item.subscriptionId}>
                        {item.serviceName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Amount Paid (₹)</label>
                  <input name="amountPaid" type="number" min="0.01" step="0.01"
                    value={paymentForm.amountPaid}
                    onChange={handlePaymentFormChange} required />
                </div>
                <div>
                  <label>Payment Date</label>
                  <input name="paymentDate" type="date"
                    value={paymentForm.paymentDate}
                    onChange={handlePaymentFormChange} required />
                </div>
                <div>
                  <label>Payment Status</label>
                  <select name="paymentStatus" value={paymentForm.paymentStatus}
                    onChange={handlePaymentFormChange}>
                    <option>Paid</option>
                    <option>Pending</option>
                    <option>Failed</option>
                  </select>
                </div>
              </div>

              <div className="form-actions">
                <button type="submit">Save Payment</button>
                <button type="button" className="cancel-button"
                  onClick={() => setShowPaymentForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {userPayments.length === 0 ? (
            <p className="empty-message">No payment records found.</p>
          ) : (
            userPayments.map(payment => (
              <div className="payment-row" key={payment.paymentId}>
                <span>Payment #{payment.paymentId}</span>
                <span>{money(payment.amountPaid)}</span>
                <span>{payment.paymentDate}</span>
                <span>{payment.paymentStatus}</span>
              </div>
            ))
          )}
        </section>

        {/* EXPORT REPORTS */}
        <section className="export-section">
          <h2>Export Reports</h2>
          <p className="subtitle">
            Download your subscription and payment data, or print expense reports as PDF.
          </p>
          <div className="export-grid">
            <div className="export-card">
              <h3>Subscriptions CSV</h3>
              <p>Export all your subscription details, billing cycles and statuses.</p>
              <button type="button" onClick={exportSubscriptionsCsv}
                disabled={subscriptions.length === 0}>Download CSV</button>
            </div>
            <div className="export-card">
              <h3>Payment History CSV</h3>
              <p>Export payment dates, amounts, statuses and linked services.</p>
              <button type="button" onClick={exportPaymentsCsv}
                disabled={userPayments.length === 0}>Download CSV</button>
            </div>
            <div className="export-card">
              <h3>Monthly Expense PDF</h3>
              <p>Generate this month's paid transactions and category totals.</p>
              <button type="button" onClick={() => printExpenseReport('month')}>
                Generate PDF
              </button>
            </div>
            <div className="export-card">
              <h3>Yearly Expense PDF</h3>
              <p>Generate this year's payment summary and category totals.</p>
              <button type="button" onClick={() => printExpenseReport('year')}>
                Generate PDF
              </button>
            </div>
          </div>
          <p className="export-note">
            PDF reports open the browser print window. Select “Save as PDF” as the destination.
          </p>
        </section>

        {/* REMINDERS AND DATA BACKUP */}
        <section className="export-section utility-section">
          <h2>Reminders & Data Backup</h2>
          <p className="subtitle">Check upcoming payment alerts and keep a downloadable copy of your data.</p>
          <div className="utility-actions">
            <div className="export-card">
              <h3>Browser Payment Reminder</h3>
              <p>Request permission and show a summary of overdue and upcoming payments. The dashboard must remain open for manual checks.</p>
              <button type="button" onClick={enablePaymentNotifications}>Check Payment Reminders</button>
            </div>
            <div className="export-card">
              <h3>Download Data Backup</h3>
              <p>Save your subscriptions, payment history and budget setting as a JSON backup file.</p>
              <button type="button" onClick={downloadBackup}>Download JSON Backup</button>
            </div>
          </div>
          <p className="export-note">The backup is a local file and does not automatically restore data to the database. Browser reminders are not server-side notifications.</p>
        </section>

        {/* SUBSCRIPTION COST COMPARISON */}
        <section className="payments-section cost-comparison-section">
          <h2>Subscription Cost Comparison</h2>
          <p className="subtitle">
            Compare the monthly-equivalent and yearly cost of your active subscriptions.
          </p>

          <div className="summary-grid analytics-summary">
            <div className="summary-card">
              <span>Most Expensive (Monthly Equivalent)</span>
              <h2>{highestCostSubscription
                ? money(highestCostSubscription.monthlyEquivalent)
                : money(0)}</h2>
              <p className="comparison-caption">
                {highestCostSubscription ? highestCostSubscription.serviceName : 'No active subscriptions'}
              </p>
            </div>
            <div className="summary-card">
              <span>Lowest Cost (Monthly Equivalent)</span>
              <h2>{lowestCostSubscription
                ? money(lowestCostSubscription.monthlyEquivalent)
                : money(0)}</h2>
              <p className="comparison-caption">
                {lowestCostSubscription ? lowestCostSubscription.serviceName : 'No active subscriptions'}
              </p>
            </div>
            <div className="summary-card">
              <span>Highest Spending Category</span>
              <h2>{highestCostCategory ? highestCostCategory.category : 'No data'}</h2>
              <p className="comparison-caption">
                {highestCostCategory ? `${money(highestCostCategory.amount)} / month` : 'No active subscriptions'}
              </p>
            </div>
          </div>

          <h3>Monthly and Yearly Cost by Subscription</h3>
          {costComparison.length === 0 ? (
            <p className="empty-message">Add an active subscription to see its cost comparison.</p>
          ) : (
            <>
              <div className="comparison-table-wrap">
                <table className="comparison-table">
                  <thead>
                    <tr>
                      <th>Subscription</th>
                      <th>Billing Cycle</th>
                      <th>Entered Amount</th>
                      <th>Monthly Equivalent</th>
                      <th>Estimated Yearly Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {costComparison.map(item => (
                      <tr key={item.subscriptionId}>
                        <td>{item.serviceName}</td>
                        <td>{item.billingCycle}</td>
                        <td>{money(item.amount)}</td>
                        <td>{money(item.monthlyEquivalent)}</td>
                        <td>{money(item.yearlyEquivalent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h3>Monthly Cost Ranking</h3>
              {costComparison.map(item => (
                <div className="comparison-bar-row" key={`cost-${item.subscriptionId}`}>
                  <div className="comparison-bar-details">
                    <span>{item.serviceName}</span>
                    <strong>{money(item.monthlyEquivalent)} / month</strong>
                  </div>
                  <div className="category-bar-container">
                    <div
                      className="comparison-bar"
                      style={{ width: `${(item.monthlyEquivalent / maxComparisonCost) * 100}%` }}
                    />
                  </div>
                </div>
              ))}

              <h3>Monthly Cost by Category</h3>
              {comparisonCategoryTotals.map(item => (
                <div className="comparison-bar-row" key={item.category}>
                  <div className="comparison-bar-details">
                    <span>{item.category}</span>
                    <strong>{money(item.amount)} / month</strong>
                  </div>
                  <div className="category-bar-container">
                    <div
                      className="comparison-bar category-comparison-bar"
                      style={{ width: `${(item.amount / maxComparisonCategory) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </>
          )}
          <p className="analytics-note">
            Monthly equivalents are calculated from the billing cycle: monthly amount as entered,
            yearly amount divided by 12, and weekly amount multiplied by approximately 4.33.
            Yearly cost is the monthly equivalent multiplied by 12. Only active subscriptions are included.
            This compares your recorded plans; it does not estimate savings against alternative plans.
          </p>
        </section>

        {/* MONTHLY EXPENSE ANALYTICS */}
        <section className="payments-section analytics-section">
          <h2>Monthly Expense Analytics</h2>

          <div className="summary-grid analytics-summary">
            <div className="summary-card">
              <span>Total Actual Payments</span>
              <h2>{money(totalActualPayments)}</h2>
            </div>
            <div className="summary-card">
              <span>Estimated Yearly Subscription Cost</span>
              <h2>{money(estimatedYearly)}</h2>
            </div>
            <div className="summary-card">
              <span>Highest Spending Category</span>
              <h2>{highestSpendingCategory}</h2>
            </div>
          </div>

          <h3>Payments During the Last Six Months</h3>
          <div className="analytics-chart">
            {monthlyAnalytics.map(item => {
              const height = item.amount > 0
                ? Math.max((item.amount / maxMonthlyPayment) * 100, 3)
                : 0;

              return (
                <div className="chart-column" key={item.key}>
                  <span className="chart-value">₹{item.amount.toFixed(0)}</span>
                  <div className="chart-bar-container">
                    <div className="chart-bar" style={{ height: `${height}%` }} />
                  </div>
                  <span className="chart-label">{item.label}</span>
                </div>
              );
            })}
          </div>

          <h3>Category-wise Spending</h3>
          {categoryAnalytics.length === 0 ? (
            <p className="empty-message">
              No paid transactions available for category analysis.
            </p>
          ) : (
            categoryAnalytics.map(item => (
              <div className="category-row" key={item.category}>
                <div className="category-details">
                  <span>{item.category}</span>
                  <strong>{money(item.amount)}</strong>
                </div>
                <div className="category-bar-container">
                  <div className="category-bar"
                    style={{ width: `${(item.amount / maxCategoryPayment) * 100}%` }} />
                </div>
              </div>
            ))
          )}

          <p className="analytics-note">
            Actual payments include records marked Paid. Yearly subscription
            cost is an estimate based on active subscriptions.
          </p>
        </section>
      </main>
    </div>
  );
}

export default App;
