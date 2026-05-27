(function () {
  const keys = {
    operator: "verdeBella.operator",
    records: "verdeBella.records",
    articles: "verdeBella.articles",
    accessLogs: "verdeBella.accessLogs",
  };

  const readJson = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  };

  window.VerdeBellaStorage = {
    getOperator() {
      return readJson(keys.operator, null);
    },
    setOperator(operator) {
      localStorage.setItem(keys.operator, JSON.stringify(operator));
    },
    clearOperator() {
      localStorage.removeItem(keys.operator);
    },
    getRecords() {
      return readJson(keys.records, []);
    },
    saveRecords(records) {
      localStorage.setItem(keys.records, JSON.stringify(records));
    },
    addRecord(record) {
      const records = this.getRecords();
      records.unshift(record);
      this.saveRecords(records);
      return records;
    },
    clearRecords() {
      localStorage.removeItem(keys.records);
    },
    getArticles() {
      return readJson(keys.articles, []);
    },
    saveArticles(articles) {
      localStorage.setItem(keys.articles, JSON.stringify(articles));
    },
    clearArticles() {
      localStorage.removeItem(keys.articles);
    },
    getAccessLogs() {
      return readJson(keys.accessLogs, []);
    },
    saveAccessLogs(accessLogs) {
      localStorage.setItem(keys.accessLogs, JSON.stringify(accessLogs));
    },
    addAccessLog(accessLog) {
      const accessLogs = this.getAccessLogs();
      accessLogs.unshift(accessLog);
      this.saveAccessLogs(accessLogs);
      return accessLogs;
    },
    clearAccessLogs() {
      localStorage.removeItem(keys.accessLogs);
    },
  };
})();
