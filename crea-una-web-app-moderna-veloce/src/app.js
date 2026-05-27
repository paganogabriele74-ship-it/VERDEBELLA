(function () {
  const app = document.getElementById("app");
  const storage = window.VerdeBellaStorage;
  const exporter = window.VerdeBellaExport;
  const articleImporter = window.VerdeBellaArticleImport;
  const brandAssets = {
    wordmark: "./assets/verde-bella-wordmark.png",
    logo: "./assets/verde-bella-logo.png",
  };

  const initialArticles = [];

  const initialCustomers = ["PAGANOPIANTE", "I GIARDINI DI GIULIA", "PAGANOFIORI", "DIMENSIONE VERDE"];
  const loginUsers = [
    "Gabriele Pagano",
    "Carlo Pagano",
    "Gianluca Vallarelli",
    "Juma Kombo",
    "Pasquale Foglia",
    "Luca Bellomo",
  ];
  const sharedPassword = "1234";
  const adminPassword = "1974";
  const elevatedPasswordUsers = ["Gabriele Pagano", "Carlo Pagano"];
  const saleEnabledUsers = ["Gabriele Pagano", "Carlo Pagano", "Gianluca Vallarelli"];
  const statsEnabledUsers = ["Gabriele Pagano", "Carlo Pagano"];
  const historyEnabledUsers = ["Gabriele Pagano", "Carlo Pagano"];

  const icons = {
    leaf: '<svg viewBox="0 0 24 24"><path d="M5 21c8-1 14-7 16-18C12 4 5 9 4 16c-.4 2.4.7 4 1 5Z"/><path d="M4 20c4-5 8-8 13-10"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    history: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v6l4 2"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg>',
    user: '<svg viewBox="0 0 24 24"><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M6 6h15l-2 8H8L6 3H3"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></svg>',
    recycle: '<svg viewBox="0 0 24 24"><path d="m7 19-4-7 4-7"/><path d="M3 12h18"/><path d="m17 5 4 7-4 7"/></svg>',
    file: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 16v-5"/><path d="M12 16V8"/><path d="M16 16v-3"/></svg>',
  };

  const state = {
    operator: storage.getOperator(),
    records: storage.getRecords(),
    accessLogs: storage.getAccessLogs(),
    articles: mergeArticles(storage.getArticles()),
    view: "new",
    form: defaultForm(storage.getOperator()),
    filters: {
      articolo: "",
      lotto: "",
      cliente: "",
      date: "",
      type: "",
      sort: "recent",
    },
    errors: {},
    importStatus: "",
    mobileMenuOpen: false,
  };

  function mergeArticles(extraArticles = []) {
    return [...new Set([...initialArticles, ...extraArticles].map((article) => article.trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "it")
    );
  }

  function today() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function defaultForm(operator = null) {
    const saleAllowed = canOperatorSell(operator);
    return {
      data: today(),
      items: [blankItem()],
      tipoUscita: saleAllowed ? "Vendita" : "Macero",
      cliente: saleAllowed ? "PAGANOPIANTE" : "",
      clienteAltro: "",
      note: "",
    };
  }

  function icon(name, className = "icon") {
    return `<span class="${className}" aria-hidden="true">${icons[name]}</span>`;
  }

  function blankItem() {
    return {
      id: window.crypto && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      articolo: "",
      lotto: "",
      quantita: "",
    };
  }

  function render() {
    if (!state.operator) {
      renderLogin();
      return;
    }
    ensureAllowedView();

    app.innerHTML = `
      <div class="app-shell">
        ${renderHeader()}
        ${renderTabs()}
        <main class="page-grid">
          ${state.view === "new" ? renderNewRecord() : ""}
          ${state.view === "history" && canViewHistory() ? renderHistory() : ""}
          ${state.view === "stats" && canViewStats() ? renderStats() : ""}
          ${state.view === "export" && isAdmin() ? renderExport() : ""}
          ${state.view === "access" && isAdmin() ? renderAccessLogs() : ""}
        </main>
      </div>
      <div id="successToast" class="success-toast">
        <span class="check-badge">${icons.check}</span>
        <span>Uscita salvata correttamente</span>
      </div>
    `;
    bindEvents();
  }

  function renderLogin() {
    app.innerHTML = `
      <main class="login-page">
        <section class="login-card">
          <div class="brand login-brand">
            <img class="brand-logo" src="${brandAssets.logo}" alt="Verde Bella" />
            <div>
              <img class="brand-wordmark" src="${brandAssets.wordmark}" alt="Verde Bella e italiana" />
              <h1 class="app-title">Registro Uscite</h1>
              <p class="subtitle">Scegli l'operatore e inserisci la password per registrare le uscite.</p>
            </div>
          </div>
          <form id="loginForm" class="form-grid" style="margin-top: 24px;" novalidate>
            <div class="field full">
              <label for="loginUser">Utente</label>
              <select id="loginUser" autocomplete="username">
                <option value="">Seleziona operatore</option>
                ${loginUsers.map((user) => `<option value="${escapeAttr(user)}">${escapeHtml(user)}</option>`).join("")}
              </select>
              <div class="error" id="loginUserError"></div>
            </div>
            <div class="field full">
              <label for="loginPassword">Password</label>
              <input id="loginPassword" type="password" inputmode="numeric" autocomplete="current-password" />
              <div class="error" id="loginPasswordError"></div>
            </div>
            <button class="primary-button" id="loginContinue" type="submit">${icon("check")} Continua</button>
          </form>
        </section>
      </main>
    `;

    const submitLogin = (event) => {
      event.preventDefault();
      const user = document.getElementById("loginUser").value.trim();
      const password = document.getElementById("loginPassword").value.trim();
      const expectedPassword = elevatedPasswordUsers.includes(user) ? adminPassword : sharedPassword;
      document.getElementById("loginUserError").textContent = user ? "" : "Seleziona l'operatore.";
      document.getElementById("loginPasswordError").textContent = password === expectedPassword ? "" : "Password non corretta.";
      if (!user || password !== expectedPassword) return;
      const [nome, ...surnameParts] = user.split(" ");
      const cognome = surnameParts.join(" ");
      state.operator = { nome, cognome };
      state.form = defaultForm(state.operator);
      storage.setOperator(state.operator);
      state.accessLogs = storage.addAccessLog({
        id: window.crypto && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : String(Date.now()),
        utente: user,
        operatore: { nome, cognome },
        createdAt: new Date().toISOString(),
      });
      render();
    };

    document.getElementById("loginForm").addEventListener("submit", submitLogin);
    document.getElementById("loginContinue").addEventListener("click", submitLogin);
  }

  function renderHeader() {
    const stats = getTodayStats();
    return `
      <header class="header">
        <div class="header-top">
          <div class="brand">
            <img class="brand-logo" src="${brandAssets.logo}" alt="Verde Bella" />
            <div>
              <img class="brand-wordmark header-wordmark" src="${brandAssets.wordmark}" alt="Verde Bella e italiana" />
              <h1 class="app-title">Registro Uscite</h1>
              <p class="subtitle">Uscite rapide, chiare, senza complessita.</p>
            </div>
          </div>
          <div class="operator-pill">
            ${icon("user", "mini-icon")}
            <strong>${escapeHtml(state.operator.nome)} ${escapeHtml(state.operator.cognome)}</strong>
            <button class="link-button" data-action="change-operator" type="button">Cambia operatore</button>
          </div>
        </div>
        <div class="welcome-strip">
          <h2>${getGreeting()}, ${escapeHtml(state.operator.nome)}!</h2>
          <p>Registra qui le piante di oggi!</p>
        </div>
        ${
          canViewStats()
            ? `<section class="stats-grid" aria-label="Statistiche di oggi">
                ${statCard("Uscite oggi", stats.count)}
                ${statCard("Quantita totale oggi", stats.quantity)}
                ${statCard("Vendite oggi", stats.sales)}
                ${statCard("Maceri oggi", stats.waste)}
              </section>`
            : ""
        }
      </header>
    `;
  }

  function statCard(label, value) {
    return `<article class="stat-card"><div class="stat-label">${label}</div><div class="stat-value">${value}</div></article>`;
  }

  function renderTabs() {
    const tab = (view, label, iconName) => `
      <button class="tab-button ${state.view === view ? "active" : ""}" data-view="${view}" type="button" title="${label}">
        ${icon(iconName)} <span>${label}</span>
      </button>`;
    const visibleTabs = [
      tab("new", "Nuova uscita", "plus"),
      canViewHistory() ? tab("history", "Cronologia", "history") : "",
      canViewStats() ? tab("stats", "Statistiche", "chart") : "",
      isAdmin() ? tab("export", "Esporta", "download") : "",
      isAdmin() ? tab("access", "Accessi", "lock") : "",
    ].filter(Boolean);
    if (visibleTabs.length <= 1) return "";
    const countClass = `tabs-${visibleTabs.length}`;
    return `
      <div class="mobile-menu-shell">
        <button class="mobile-menu-button" data-action="toggle-mobile-menu" type="button" aria-expanded="${state.mobileMenuOpen ? "true" : "false"}">
          <span class="hamburger-lines"><i></i><i></i><i></i></span>
          <strong>Menu</strong>
        </button>
        <nav class="nav-tabs ${countClass} ${state.mobileMenuOpen ? "open" : ""}">${visibleTabs.join("")}</nav>
      </div>
    `;
  }

  function renderNewRecord() {
    const form = state.form;
    const summary = getFormSummary();
    return `
      <section class="panel entry-panel">
        <div class="panel-heading">
          <div>
            <h2 class="panel-title">Nuova uscita</h2>
            <p class="hint">Inserisci una o piu piante, poi salva tutto insieme.</p>
          </div>
          <div class="entry-summary-pill">
            <strong>${summary.itemCount}</strong>
            <span>${summary.itemCount === 1 ? "riga" : "righe"} - ${summary.quantity} pz</span>
          </div>
        </div>
        <form id="recordForm" class="form-grid" novalidate>
          <div class="smart-section full">
            <div class="smart-section-title">
              <span>1</span>
              <div>
                <h3>Impostazioni uscita</h3>
                <p>Data e tipo valgono per tutti gli articoli sotto.</p>
              </div>
            </div>
            <div class="smart-grid">
              ${field("Data", "data", `<input id="data" name="data" type="date" value="${escapeAttr(form.data)}" />`)}
              <div class="field type-field">
                <label>Tipo uscita</label>
                <div class="segmented" role="group" aria-label="Tipo uscita">
                  <button class="segment ${form.tipoUscita === "Vendita" ? "active" : ""}" data-type="Vendita" type="button" ${canSell() ? "" : "disabled"}>${icon("cart")} Vendita</button>
                  <button class="segment ${form.tipoUscita === "Macero" ? "active" : ""}" data-type="Macero" type="button">${icon("recycle")} Macero</button>
                </div>
                ${canSell() ? "" : `<p class="field-note">Questo operatore puo registrare solo maceri.</p>`}
                <div class="error">${state.errors.tipoUscita || ""}</div>
              </div>
            </div>
          </div>
          <datalist id="articlesList">${state.articles.map((article) => `<option value="${escapeAttr(article)}"></option>`).join("")}</datalist>
          <div class="smart-section full items-field">
            <div class="items-heading">
              <div class="smart-section-title">
                <span>2</span>
                <div>
                  <h3>Articoli in uscita</h3>
                  <p>Ogni riga diventa una registrazione in cronologia.</p>
                </div>
              </div>
              <button class="secondary-button compact-button" data-action="add-item" type="button">${icon("plus")} Aggiungi articolo</button>
            </div>
            <div class="items-list">
              ${form.items.map((item, index) => renderItemRow(item, index)).join("")}
            </div>
            <div class="error">${state.errors.itemsError || ""}</div>
          </div>
          <div class="smart-section full">
            <div class="smart-section-title">
              <span>3</span>
              <div>
                <h3>Dettagli finali</h3>
                <p>Cliente solo per vendite, note facoltative.</p>
              </div>
            </div>
            <div class="smart-grid">
              <div class="field full ${form.tipoUscita === "Vendita" ? "" : "hidden"}" id="customerBlock">
                <label for="cliente">Cliente</label>
                <input id="cliente" name="cliente" list="customersList" placeholder="Cerca o scrivi cliente" value="${escapeAttr(form.cliente)}" autocomplete="off" />
                <datalist id="customersList">${initialCustomers.map((customer) => `<option value="${escapeAttr(customer)}"></option>`).join("")}</datalist>
                <div class="error">${state.errors.cliente || ""}</div>
              </div>
              ${field("Note", "note", `<textarea id="note" name="note" placeholder="Facoltativo">${escapeHtml(form.note)}</textarea>`, true)}
            </div>
          </div>
          <div class="save-bar full">
            <div>
              <strong>${summary.itemCount} ${summary.itemCount === 1 ? "articolo" : "articoli"}</strong>
              <span>Totale quantita: ${summary.quantity}</span>
            </div>
            <button class="primary-button" type="submit">${icon("check")} SALVA USCITA</button>
          </div>
        </form>
      </section>
    `;
  }

  function field(label, name, control, full = false) {
    return `
      <div class="field ${full ? "full" : ""}">
        <label for="${name}">${label}</label>
        ${control}
        <div class="error">${state.errors[name] || ""}</div>
      </div>`;
  }

  function renderItemRow(item, index) {
    const itemErrors = state.errors.items?.[index] || {};
    return `
      <div class="item-row" data-item-row data-id="${escapeAttr(item.id)}">
        <div class="item-row-title">
          <strong>${item.articolo ? escapeHtml(item.articolo) : `Articolo ${index + 1}`}</strong>
          ${state.form.items.length > 1 ? `<button class="table-action danger-action" data-action="remove-item" data-id="${escapeAttr(item.id)}" type="button">Rimuovi</button>` : ""}
        </div>
        <div class="item-fields">
          <div class="field">
            <label>Articolo</label>
            <input name="itemArticolo" list="articlesList" placeholder="Cerca o scrivi articolo" value="${escapeAttr(item.articolo)}" autocomplete="off" />
            <div class="error">${itemErrors.articolo || ""}</div>
          </div>
          <div class="field">
            <label>Lotto</label>
            <div class="prefix-field"><span>L</span><input name="itemLotto" placeholder="Numero lotto" value="${escapeAttr(stripLotPrefix(item.lotto))}" /></div>
            <div class="error">${itemErrors.lotto || ""}</div>
          </div>
          <div class="field">
            <label>Quantita</label>
            <input class="quantity-input" name="itemQuantita" type="number" min="1" step="1" inputmode="numeric" placeholder="0" value="${escapeAttr(item.quantita)}" />
            <div class="error">${itemErrors.quantita || ""}</div>
          </div>
        </div>
      </div>
    `;
  }

  function getFormSummary() {
    const itemCount = state.form.items.length;
    const quantity = state.form.items.reduce((sum, item) => sum + Number(item.quantita || 0), 0);
    return { itemCount, quantity };
  }

  function renderHistory() {
    const records = filteredRecords();
    return `
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2 class="panel-title">Cronologia uscite</h2>
            <p class="hint">${records.length} registrazioni visualizzate</p>
          </div>
        </div>
        <div class="filters">
          <div class="filters-row">
            <input data-filter="articolo" placeholder="Cerca articolo" value="${escapeAttr(state.filters.articolo)}" />
            <input data-filter="lotto" placeholder="Cerca lotto" value="${escapeAttr(state.filters.lotto)}" />
            <input data-filter="cliente" placeholder="Cerca cliente" value="${escapeAttr(state.filters.cliente)}" />
            <input data-filter="date" type="date" value="${escapeAttr(state.filters.date)}" />
            <select data-filter="type">
              <option value="">Tutte</option>
              <option value="Vendita" ${state.filters.type === "Vendita" ? "selected" : ""}>Vendite</option>
              <option value="Macero" ${state.filters.type === "Macero" ? "selected" : ""}>Maceri</option>
            </select>
            <select data-filter="sort">
              <option value="recent" ${state.filters.sort === "recent" ? "selected" : ""}>Recenti prima</option>
              <option value="oldest" ${state.filters.sort === "oldest" ? "selected" : ""}>Meno recenti</option>
            </select>
            <button class="secondary-button" data-action="export-filtered" type="button">${icon("download")} CSV</button>
          </div>
        </div>
        <div class="table-card">
          ${records.length ? renderTable(records) : `<div class="empty-state">Nessuna uscita trovata.</div>`}
        </div>
      </section>
    `;
  }

  function renderTable(records) {
    return `
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Data</th><th>Articolo</th><th>Lotto</th><th>Quantita</th><th>Tipo uscita</th><th>Cliente</th><th>Note</th><th>Operatore</th><th>Data e ora inserimento</th><th>Azioni</th>
            </tr>
          </thead>
          <tbody>
            ${records
              .map(
                (record) => `
                <tr>
                  <td data-label="Data">${formatDate(record.data)}</td>
                  <td data-label="Articolo"><strong>${escapeHtml(record.articolo)}</strong></td>
                  <td data-label="Lotto">${escapeHtml(record.lotto)}</td>
                  <td data-label="Quantita"><strong>${escapeHtml(record.quantita)}</strong></td>
                  <td data-label="Tipo uscita"><span class="badge ${record.tipoUscita === "Vendita" ? "sale" : "waste"}">${escapeHtml(record.tipoUscita)}</span></td>
                  <td data-label="Cliente">${escapeHtml(record.cliente || "-")}</td>
                  <td data-label="Note">${escapeHtml(record.note || "-")}</td>
                  <td data-label="Operatore">${escapeHtml(record.operatore?.nome || "")} ${escapeHtml(record.operatore?.cognome || "")}</td>
                  <td data-label="Inserimento">${new Date(record.createdAt).toLocaleString("it-IT")}</td>
                  <td data-label="Azioni">
                    <button class="table-action danger-action" data-action="delete-record" data-id="${escapeAttr(record.id)}" type="button" title="Elimina uscita">
                      Elimina
                    </button>
                  </td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderExport() {
    const records = filteredRecords();
    return `
      <section class="export-panel">
        <div>
          <h2 class="panel-title">Esporta</h2>
          <p class="subtitle">Scarica tutte le uscite o il risultato dei filtri della cronologia.</p>
        </div>
        <div class="export-actions">
          <button class="secondary-button" data-action="export-csv" type="button">${icon("download")} Esporta CSV</button>
          <button class="secondary-button" data-action="export-excel" type="button">${icon("file")} Esporta Excel</button>
          <button class="secondary-button danger-button" data-action="clear-records" type="button">Svuota registro</button>
        </div>
        <p class="hint">Registrazioni disponibili: ${state.records.length}. Registrazioni filtrate: ${records.length}.</p>
      </section>
      <section class="export-panel">
        <div>
          <h2 class="panel-title">Importa articoli</h2>
          <p class="subtitle">Carica un file Excel o CSV con una colonna Articolo, Prodotto, Descrizione o Nome.</p>
        </div>
        <label class="file-drop" for="articleImport">
          ${icon("file")}
          <span><strong>Scegli file Excel/CSV</strong><small>.xlsx, .xls, .csv</small></span>
        </label>
        <input class="hidden-file" id="articleImport" type="file" accept=".xlsx,.xls,.csv,.txt" />
        <div class="import-status ${state.importStatus.includes("Errore") ? "is-error" : ""}">
          ${escapeHtml(state.importStatus || `${state.articles.length} articoli disponibili nell'elenco.`)}
        </div>
        <div class="export-actions two-actions">
          <button class="secondary-button" data-action="show-articles" type="button">Mostra elenco</button>
          <button class="secondary-button danger-button" data-action="clear-articles" type="button">Svuota articoli importati</button>
        </div>
        <div class="article-preview hidden" id="articlePreview">
          ${state.articles.slice(0, 80).map((article) => `<span>${escapeHtml(article)}</span>`).join("")}
        </div>
      </section>
    `;
  }

  function renderStats() {
    const stats = getAdvancedStats();
    return `
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2 class="panel-title">Statistiche</h2>
            <p class="hint">Riepilogo rapido delle uscite registrate su questo dispositivo.</p>
          </div>
        </div>
        <div class="stats-grid stats-grid-wide">
          ${statCard("Uscite totali", stats.totalRecords)}
          ${statCard("Quantita totale", stats.totalQuantity)}
          ${statCard("Vendite totali", stats.totalSales)}
          ${statCard("Maceri totali", stats.totalWaste)}
        </div>
      </section>
      <section class="stats-layout">
        ${renderTrendCard(stats.last7Days)}
        ${renderRankingCard("Articoli piu movimentati", stats.topArticles, "articoli")}
        ${renderRankingCard("Clienti principali", stats.topCustomers, "clienti")}
        ${renderRecentCard(stats.recentRecords)}
      </section>
    `;
  }

  function renderTrendCard(days) {
    const max = Math.max(...days.map((day) => day.quantity), 1);
    return `
      <article class="panel stats-panel">
        <h3 class="panel-title">Ultimi 7 giorni</h3>
        <div class="trend-list">
          ${days
            .map(
              (day) => `
                <div class="trend-row">
                  <span>${escapeHtml(day.label)}</span>
                  <div class="trend-bar"><i style="width: ${(day.quantity / max) * 100}%"></i></div>
                  <strong>${day.quantity}</strong>
                </div>`
            )
            .join("")}
        </div>
      </article>
    `;
  }

  function renderRankingCard(title, rows, emptyLabel) {
    const max = Math.max(...rows.map((row) => row.quantity), 1);
    return `
      <article class="panel stats-panel">
        <h3 class="panel-title">${title}</h3>
        ${
          rows.length
            ? `<div class="ranking-list">
                ${rows
                  .map(
                    (row) => `
                      <div class="ranking-row">
                        <div>
                          <strong>${escapeHtml(row.label)}</strong>
                          <span>${row.count} uscite</span>
                        </div>
                        <div class="trend-bar"><i style="width: ${(row.quantity / max) * 100}%"></i></div>
                        <strong>${row.quantity}</strong>
                      </div>`
                  )
                  .join("")}
              </div>`
            : `<div class="empty-state">Nessun dato ${emptyLabel}.</div>`
        }
      </article>
    `;
  }

  function renderRecentCard(records) {
    return `
      <article class="panel stats-panel">
        <h3 class="panel-title">Ultime uscite</h3>
        ${
          records.length
            ? `<div class="recent-list">
                ${records
                  .map(
                    (record) => `
                      <div class="recent-item">
                        <div>
                          <strong>${escapeHtml(record.articolo)}</strong>
                          <span>${formatDate(record.data)} - ${escapeHtml(record.lotto)}</span>
                        </div>
                        <span class="badge ${record.tipoUscita === "Vendita" ? "sale" : "waste"}">${escapeHtml(record.tipoUscita)}</span>
                        <strong>${escapeHtml(record.quantita)}</strong>
                      </div>`
                  )
                  .join("")}
              </div>`
            : `<div class="empty-state">Nessuna uscita registrata.</div>`
        }
      </article>
    `;
  }

  function renderAccessLogs() {
    return `
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2 class="panel-title">Cronologia accessi</h2>
            <p class="hint">${state.accessLogs.length} accessi registrati su questo dispositivo.</p>
          </div>
          <button class="secondary-button danger-button compact-button" data-action="clear-access-logs" type="button">Svuota accessi</button>
        </div>
        <div class="table-card">
          ${
            state.accessLogs.length
              ? `<div class="table-scroll">
                  <table class="access-table">
                    <thead>
                      <tr><th>Utente</th><th>Nome</th><th>Cognome</th><th>Data e ora accesso</th></tr>
                    </thead>
                    <tbody>
                      ${state.accessLogs
                        .map(
                          (access) => `
                            <tr>
                              <td data-label="Utente"><strong>${escapeHtml(access.utente || `${access.operatore?.nome || ""} ${access.operatore?.cognome || ""}`)}</strong></td>
                              <td data-label="Nome">${escapeHtml(access.operatore?.nome || "-")}</td>
                              <td data-label="Cognome">${escapeHtml(access.operatore?.cognome || "-")}</td>
                              <td data-label="Accesso">${new Date(access.createdAt).toLocaleString("it-IT")}</td>
                            </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>`
              : `<div class="empty-state">Nessun accesso registrato.</div>`
          }
        </div>
      </section>
    `;
  }

  function bindEvents() {
    document.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => {
        state.view = button.dataset.view;
        state.mobileMenuOpen = false;
        render();
      });
    });
    document.querySelector("[data-action='toggle-mobile-menu']")?.addEventListener("click", () => {
      state.mobileMenuOpen = !state.mobileMenuOpen;
      render();
    });

    document.querySelector("[data-action='change-operator']")?.addEventListener("click", () => {
      storage.clearOperator();
      state.operator = null;
      render();
    });

    document.querySelectorAll("[data-type]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.type === "Vendita" && !canSell()) return;
        updateFormFromDom();
        state.form.tipoUscita = button.dataset.type;
        if (state.form.tipoUscita === "Macero") {
          state.form.cliente = "";
          state.form.clienteAltro = "";
        } else if (!state.form.cliente) {
          state.form.cliente = "PAGANOPIANTE";
        }
        state.errors = {};
        render();
      });
    });

    document.getElementById("recordForm")?.addEventListener("submit", saveRecord);
    document.querySelector("[data-action='add-item']")?.addEventListener("click", () => {
      updateFormFromDom();
      state.form.items.push(blankItem());
      render();
    });
    document.querySelectorAll("[data-action='remove-item']").forEach((button) => {
      button.addEventListener("click", () => {
        updateFormFromDom();
        state.form.items = state.form.items.filter((item) => item.id !== button.dataset.id);
        if (!state.form.items.length) state.form.items = [blankItem()];
        render();
      });
    });
    document.querySelectorAll("#recordForm input, #recordForm textarea, #recordForm select").forEach((input) => {
      input.addEventListener("input", () => {
        updateFormFromDom();
        if (input.id === "cliente") render();
      });
      input.addEventListener("change", () => {
        updateFormFromDom();
        if (input.id === "cliente") render();
      });
    });

    document.querySelectorAll("[data-filter]").forEach((input) => {
      input.addEventListener("input", () => {
        state.filters[input.dataset.filter] = input.value;
        render();
      });
      input.addEventListener("change", () => {
        state.filters[input.dataset.filter] = input.value;
        render();
      });
    });

    document.querySelector("[data-action='export-csv']")?.addEventListener("click", () => exporter.toCsv(state.records));
    document.querySelector("[data-action='export-excel']")?.addEventListener("click", () => exporter.toExcel(state.records));
    document.querySelector("[data-action='export-filtered']")?.addEventListener("click", () => exporter.toCsv(filteredRecords()));
    document.querySelectorAll("[data-action='delete-record']").forEach((button) => {
      button.addEventListener("click", () => deleteRecord(button.dataset.id));
    });
    document.getElementById("articleImport")?.addEventListener("change", importArticles);
    document.querySelector("[data-action='show-articles']")?.addEventListener("click", () => {
      document.getElementById("articlePreview")?.classList.toggle("hidden");
    });
    document.querySelector("[data-action='clear-articles']")?.addEventListener("click", () => {
      storage.clearArticles();
      state.articles = mergeArticles();
      state.importStatus = "Articoli importati rimossi. Restano gli esempi iniziali.";
      render();
    });
    document.querySelector("[data-action='clear-records']")?.addEventListener("click", () => {
      if (!confirm("Vuoi svuotare il registro salvato su questo dispositivo?")) return;
      storage.clearRecords();
      state.records = [];
      render();
    });
    document.querySelector("[data-action='clear-access-logs']")?.addEventListener("click", () => {
      if (!isAdmin()) return;
      if (!confirm("Vuoi svuotare la cronologia accessi salvata su questo dispositivo?")) return;
      storage.clearAccessLogs();
      state.accessLogs = [];
      render();
    });
  }

  function isAdmin() {
    return state.operator?.nome === "Gabriele" && state.operator?.cognome === "Pagano";
  }

  function canSell() {
    return canOperatorSell(state.operator);
  }

  function canOperatorSell(operator) {
    const operatorName = `${operator?.nome || ""} ${operator?.cognome || ""}`.trim();
    return saleEnabledUsers.includes(operatorName);
  }

  function canViewStats() {
    const operatorName = `${state.operator?.nome || ""} ${state.operator?.cognome || ""}`.trim();
    return statsEnabledUsers.includes(operatorName);
  }

  function canViewHistory() {
    const operatorName = `${state.operator?.nome || ""} ${state.operator?.cognome || ""}`.trim();
    return historyEnabledUsers.includes(operatorName);
  }

  function ensureAllowedView() {
    const allowed =
      state.view === "new" ||
      (state.view === "history" && canViewHistory()) ||
      (state.view === "stats" && canViewStats()) ||
      (state.view === "export" && isAdmin()) ||
      (state.view === "access" && isAdmin());
    if (!allowed) state.view = "new";
  }

  function deleteRecord(id) {
    const record = state.records.find((item) => item.id === id);
    if (!record) return;
    const label = `${record.articolo} - lotto ${record.lotto}`;
    if (!confirm(`Vuoi eliminare questa uscita?\n\n${label}`)) return;
    state.records = state.records.filter((item) => item.id !== id);
    storage.saveRecords(state.records);
    render();
  }

  async function importArticles(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    state.importStatus = "Importazione in corso...";
    render();
    try {
      const imported = await articleImporter.fromFile(file);
      const savedArticles = mergeArticles(imported);
      storage.saveArticles(savedArticles.filter((article) => !initialArticles.includes(article)));
      state.articles = savedArticles;
      state.importStatus = `${imported.length} articoli importati da ${file.name}.`;
      render();
    } catch (error) {
      state.importStatus = `Errore: ${error.message}`;
      render();
    }
  }

  function updateFormFromDom() {
    const form = document.getElementById("recordForm");
    if (!form) return;
    const elements = form.elements;
    const items = Array.from(form.querySelectorAll("[data-item-row]")).map((row) => ({
      id: row.dataset.id || `${Date.now()}-${Math.random()}`,
      articolo: row.querySelector("[name='itemArticolo']")?.value.trim() || "",
      lotto: normalizeLot(row.querySelector("[name='itemLotto']")?.value || ""),
      quantita: row.querySelector("[name='itemQuantita']")?.value || "",
    }));
    state.form = {
      ...state.form,
      data: elements.data?.value || today(),
      items: items.length ? items : [blankItem()],
      cliente: elements.cliente?.value || state.form.cliente,
      note: elements.note?.value.trim() || "",
    };
  }

  function validateForm() {
    const errors = { items: [] };
    state.form.items.forEach((item, index) => {
      const itemErrors = {};
      if (!item.articolo) itemErrors.articolo = "Inserisci l'articolo.";
      if (!item.lotto) itemErrors.lotto = "Inserisci il lotto.";
      if (!item.quantita || Number(item.quantita) <= 0) itemErrors.quantita = "Inserisci una quantita valida.";
      errors.items[index] = itemErrors;
    });
    if (!state.form.items.length || errors.items.some((itemErrors) => Object.keys(itemErrors).length > 0)) {
      errors.itemsError = "Controlla gli articoli inseriti.";
    }
    if (!state.form.tipoUscita) errors.tipoUscita = "Seleziona il tipo uscita.";
    if (state.form.tipoUscita === "Vendita") {
      if (!state.form.cliente) errors.cliente = "Seleziona il cliente.";
    }
    state.errors = errors;
    return !errors.itemsError && !errors.tipoUscita && !errors.cliente && !errors.clienteAltro;
  }

  function saveRecord(event) {
    event.preventDefault();
    updateFormFromDom();
    if (!validateForm()) {
      render();
      return;
    }

    const createdAt = new Date().toISOString();
    const newRecords = state.form.items.map((item, index) => ({
      id: window.crypto && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${index}`,
      data: state.form.data || today(),
      articolo: item.articolo,
      lotto: item.lotto,
      quantita: Number(item.quantita),
      tipoUscita: state.form.tipoUscita,
      cliente: state.form.tipoUscita === "Vendita" ? state.form.cliente : "",
      note: state.form.note,
      operatore: state.operator,
      createdAt,
    }));

    state.records = [...newRecords, ...storage.getRecords()];
    storage.saveRecords(state.records);
    rememberTypedArticles(newRecords.map((record) => record.articolo));
    state.form = defaultForm(state.operator);
    state.errors = {};
    render();
    showToast();
  }

  function rememberTypedArticles(articles) {
    const merged = mergeArticles([...state.articles, ...articles]);
    state.articles = merged;
    storage.saveArticles(merged);
  }

  function showToast() {
    const toast = document.getElementById("successToast");
    if (!toast) return;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function getTodayStats() {
    const current = today();
    const todayRecords = state.records.filter((record) => record.data === current);
    return {
      count: todayRecords.length,
      quantity: todayRecords.reduce((sum, record) => sum + Number(record.quantita || 0), 0),
      sales: todayRecords.filter((record) => record.tipoUscita === "Vendita").length,
      waste: todayRecords.filter((record) => record.tipoUscita === "Macero").length,
    };
  }

  function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Buongiorno";
    if (hour < 18) return "Buon pomeriggio";
    return "Buonasera";
  }

  function getAdvancedStats() {
    const totalQuantity = state.records.reduce((sum, record) => sum + Number(record.quantita || 0), 0);
    return {
      totalRecords: state.records.length,
      totalQuantity,
      totalSales: state.records.filter((record) => record.tipoUscita === "Vendita").length,
      totalWaste: state.records.filter((record) => record.tipoUscita === "Macero").length,
      last7Days: getLast7Days(),
      topArticles: groupRecordsBy("articolo").slice(0, 5),
      topCustomers: groupRecordsBy("cliente", (record) => record.tipoUscita === "Vendita" && record.cliente).slice(0, 5),
      recentRecords: [...state.records]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 6),
    };
  }

  function getLast7Days() {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");
      const records = state.records.filter((record) => record.data === key);
      return {
        key,
        label: date.toLocaleDateString("it-IT", { weekday: "short", day: "2-digit" }),
        quantity: records.reduce((sum, record) => sum + Number(record.quantita || 0), 0),
        count: records.length,
      };
    });
  }

  function groupRecordsBy(field, predicate = () => true) {
    const groups = new Map();
    state.records.filter(predicate).forEach((record) => {
      const label = String(record[field] || "").trim();
      if (!label) return;
      const current = groups.get(label) || { label, quantity: 0, count: 0 };
      current.quantity += Number(record.quantita || 0);
      current.count += 1;
      groups.set(label, current);
    });
    return [...groups.values()].sort((a, b) => b.quantity - a.quantity || b.count - a.count);
  }

  function filteredRecords() {
    const articolo = state.filters.articolo.toLowerCase().trim();
    const lotto = state.filters.lotto.toLowerCase().trim();
    const cliente = state.filters.cliente.toLowerCase().trim();
    const records = state.records.filter((record) => {
      const matchesArticle = !articolo || String(record.articolo || "").toLowerCase().includes(articolo);
      const matchesLot = !lotto || String(record.lotto || "").toLowerCase().includes(lotto);
      const matchesCustomer = !cliente || String(record.cliente || "").toLowerCase().includes(cliente);
      const matchesDate = !state.filters.date || record.data === state.filters.date;
      const matchesType = !state.filters.type || record.tipoUscita === state.filters.type;
      return matchesArticle && matchesLot && matchesCustomer && matchesDate && matchesType;
    });
    return records.sort((a, b) => {
      const diff = new Date(a.createdAt) - new Date(b.createdAt);
      return state.filters.sort === "oldest" ? diff : -diff;
    });
  }

  function formatDate(value) {
    if (!value) return "-";
    return new Date(`${value}T00:00:00`).toLocaleDateString("it-IT");
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }

  function normalizeLot(value) {
    const clean = String(value || "").trim().replace(/^l/i, "").trim();
    return clean ? `L${clean}` : "";
  }

  function stripLotPrefix(value) {
    return String(value || "").replace(/^l/i, "");
  }

  render();
})();
