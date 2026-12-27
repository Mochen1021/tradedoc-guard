(function (window, document) {
  'use strict';

  var RING_CIRCUMFERENCE = 226.2;

  var DOC_SHORT_NAMES = {
    ci: '商业发票 CI',
    pl: '装箱单 PL',
    bl: '提单 B/L',
    customs: '海关报关草单',
    vatInvoice: '进项数电发票',
    settlement: '收结汇/L/C/平台流'
  };

  var SEV_LABELS = {
    high: '高危',
    medium: '中危',
    low: '提示',
    pass: '通过'
  };

  var state = {
    activeCaseId: null,
    activeTab: 'editor',
    filterMode: 'issues',
    selectedFindingId: null,
    bundle: null,
    auditResult: null
  };

  var el = {};
  var toastTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj || {}));
  }

  function fmtRmb(v) {
    var n = Number(v);
    if (!isFinite(n)) return '--';
    return '¥' + n.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  function showToast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.add('hidden');
    }, 2800);
  }

  function getAllCases() {
    var C = window.TradeDocGuard.Cases;
    var list = (C.CASES || []).slice();
    if (C.CLEAN_BASELINE_CASE) {
      list.push(C.CLEAN_BASELINE_CASE);
    }
    return list;
  }

  function cacheDom() {
    el = {
      fileImportInput: $('fileImportInput'),
      btnDownloadSample: $('btnDownloadSample'),
      btnExportExcel: $('btnExportExcel'),
      btnOpenReport: $('btnOpenReport'),
      btnOpenReport2: $('btnOpenReport2'),
      caseCards: $('caseCards'),
      caseHintText: $('caseHintText'),

      scoreBanner: $('scoreBanner'),
      scoreRingFill: $('scoreRingFill'),
      scoreNumber: $('scoreNumber'),
      statusStamp: $('statusStamp'),
      tradeModeBadge: $('tradeModeBadge'),
      verdictHeadline: $('verdictHeadline'),
      btnAutoFix: $('btnAutoFix'),
      btnResetCase: $('btnResetCase'),
      kpiHighCount: $('kpiHighCount'),
      kpiMedCount: $('kpiMedCount'),
      kpiRebateRmb: $('kpiRebateRmb'),
      kpiExCost: $('kpiExCost'),
      verdictBullets: $('verdictBullets'),
      verdictAction: $('verdictAction'),

      findingsCountHint: $('findingsCountHint'),
      severityFilters: $('severityFilters'),
      findingsList: $('findingsList'),

      diffSpotlight: $('diffSpotlight'),
      diffSpotBadge: $('diffSpotBadge'),
      diffSpotTitle: $('diffSpotTitle'),
      diffSpotImpact: $('diffSpotImpact'),
      diffSpotDesc: $('diffSpotDesc'),
      diffCardsRow: $('diffCardsRow'),
      diffSpotFix: $('diffSpotFix'),
      btnCloseSpotlight: $('btnCloseSpotlight'),

      matrixTableBody: $('matrixTableBody'),
      emailCardsContainer: $('emailCardsContainer'),
      policyTableBody: $('policyTableBody'),

      glossaryPopover: $('glossaryPopover'),
      glossaryPopTitle: $('glossaryPopTitle'),
      glossaryPopBody: $('glossaryPopBody'),

      reportModal: $('reportModal'),
      reportContent: $('reportContent'),
      btnPrintReport: $('btnPrintReport'),
      toast: $('toast')
    };
  }

  function renderCaseCards() {
    var cases = getAllCases();
    el.caseCards.innerHTML = cases.map(function (c) {
      var id = c.meta && c.meta.id;
      var activeCls = id === state.activeCaseId ? ' active' : '';
      var tag = (c.meta && (c.meta.storyTag || c.meta.scenario || c.meta.reviewFocus)) || '';
      return (
        '<button type="button" class="preset-card' + activeCls + '" data-case-id="' + escapeHtml(id) + '">' +
          '<div class="preset-card-title">' + escapeHtml(c.meta.title) + '</div>' +
          '<div class="preset-card-tag">' + escapeHtml(tag) + '</div>' +
        '</button>'
      );
    }).join('');
  }

  function loadCase(caseId) {
    var cases = getAllCases();
    var found = cases.find(function (c) { return c.meta && c.meta.id === caseId; }) || cases[0];
    state.activeCaseId = found.meta.id;
    state.bundle = deepClone(found);
    state.selectedFindingId = null;

    if (el.caseHintText) {
      el.caseHintText.textContent = '💡 ' + (found.meta.highlightNote || found.meta.reviewFocus || '');
    }

    syncFormFromBundle();
    renderCaseCards();
    runAuditAndRender(true);
  }

  function syncFormFromBundle() {
    var b = state.bundle;
    document.querySelectorAll('[data-doc][data-field]').forEach(function (inp) {
      var doc = inp.getAttribute('data-doc');
      var field = inp.getAttribute('data-field');
      var val = b[doc] ? b[doc][field] : '';
      if (val === undefined || val === null) val = '';
      inp.value = String(val);
    });
  }

  function applyFieldAlerts(fieldAlerts) {
    document.querySelectorAll('.dfield[data-field-key]').forEach(function (wrap) {
      var key = wrap.getAttribute('data-field-key');
      wrap.classList.remove('alert-high', 'alert-medium', 'alert-low', 'spotlight-focus');
      var sev = fieldAlerts[key];
      if (sev) {
        wrap.classList.add('alert-' + sev);
      }
    });
  }

  function renderScoreAndVerdict(res) {
    var status = res.status;
    el.scoreBanner.className = 'score-banner status-' + status;
    el.scoreNumber.textContent = String(res.score);

    var offset = RING_CIRCUMFERENCE * (1 - res.score / 100);
    el.scoreRingFill.style.strokeDashoffset = offset.toFixed(1);
    el.scoreRingFill.style.stroke =
      status === 'pass' ? '#059669' : (status === 'warning' ? '#d97706' : '#dc2626');

    el.statusStamp.className = 'status-stamp ' + status;
    el.statusStamp.textContent =
      status === 'pass' ? '建议放行' : (status === 'warning' ? '限期改单' : '高危拦截');

    var modeCode = (state.bundle.customs && state.bundle.customs.customsCode) || '0110';
    var modeName = modeCode === '9710' ? '9710 跨境B2B' : (modeCode === '9810' ? '9810 海外仓' : '0110 L/C一般贸易');
    el.tradeModeBadge.textContent = modeName;

    el.verdictHeadline.textContent = res.verdict.headline;
    el.kpiHighCount.textContent = String(res.summary.highCount);
    el.kpiMedCount.textContent = String(res.summary.mediumCount);
    el.kpiRebateRmb.textContent = fmtRmb(res.summary.estimatedRebateRmb);
    el.kpiExCost.textContent = res.summary.exchangeCostRmbPerFx > 0
      ? res.summary.exchangeCostRmbPerFx.toFixed(2)
      : '--';

    el.verdictBullets.innerHTML = (res.verdict.bullets || []).map(function (line) {
      return '<li>' + escapeHtml(line) + '</li>';
    }).join('');
    el.verdictAction.textContent = '👉 处置建议：' + (res.verdict.actionTip || '');
  }

  function renderFindingsList(res) {
    var list = res.findings || [];
    var filtered = list.filter(function (f) {
      if (state.filterMode === 'high') return f.severity === 'high';
      if (state.filterMode === 'issues') return f.severity !== 'pass';
      return true;
    });

    var issueCount = list.filter(function (f) { return f.severity !== 'pass'; }).length;
    el.findingsCountHint.textContent = issueCount + ' 项待处理';

    if (filtered.length === 0) {
      el.findingsList.innerHTML =
        '<div style="padding:28px 14px;text-align:center;color:#059669;font-weight:600;background:#ecfdf5;border-radius:10px;">' +
          '✅ 当前筛选条件下无风险异常，单证勾稽全部通过！' +
        '</div>';
      return;
    }

    el.findingsList.innerHTML = filtered.map(function (f) {
      var selCls = f.id === state.selectedFindingId ? ' selected' : '';
      return (
        '<div class="finding-card sev-' + f.severity + selCls + '" data-finding-id="' + escapeHtml(f.id) + '">' +
          '<div class="finding-top">' +
            '<span class="finding-title">' + escapeHtml(f.title) + '</span>' +
            '<span class="sev-badge sev-' + f.severity + '">' + escapeHtml(SEV_LABELS[f.severity] || f.severity) + '</span>' +
          '</div>' +
          '<p class="finding-desc">' + escapeHtml(f.description) + '</p>' +
          '<div class="finding-foot">' +
            '<span>' + escapeHtml(f.category) + ' · ' + escapeHtml(f.impact) + '</span>' +
            '<span style="color:#4f46e5;font-weight:600;">定位字段 →</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function selectFinding(findingId, shouldScroll) {
    var f = (state.auditResult && state.auditResult.findings || []).find(function (it) {
      return it.id === findingId;
    });
    if (!f) {
      state.selectedFindingId = null;
      el.diffSpotlight.classList.add('hidden');
      return;
    }

    state.selectedFindingId = f.id;
    el.diffSpotlight.classList.remove('hidden');
    el.diffSpotBadge.className = 'sev-badge sev-' + f.severity;
    el.diffSpotBadge.textContent = SEV_LABELS[f.severity] || f.severity;
    el.diffSpotTitle.textContent = f.title;
    el.diffSpotImpact.textContent = f.severity === 'pass' ? '已合规通过' : ('风险后果：' + f.impact);
    el.diffSpotImpact.style.display = f.severity === 'pass' ? 'none' : '';
    el.diffSpotDesc.textContent = f.description;
    el.diffSpotFix.textContent = '🔧 整改动作：' + f.fixAction;

    el.diffCardsRow.innerHTML = (f.diffFields || []).map(function (df) {
      var docLabel = DOC_SHORT_NAMES[df.doc] || df.doc;
      return (
        '<div class="diff-chip-card sev-' + f.severity + '" data-jump-key="' + escapeHtml(df.doc + '.' + df.field) + '">' +
          '<div class="diff-chip-doc">' + escapeHtml(docLabel) + ' · ' + escapeHtml(df.label) + '</div>' +
          '<div class="diff-chip-val">' + escapeHtml(df.value === '' ? '（空）' : df.value) + '</div>' +
        '</div>'
      );
    }).join('');

    // Highlight active finding card & matching inputs
    document.querySelectorAll('.finding-card').forEach(function (c) {
      c.classList.toggle('selected', c.getAttribute('data-finding-id') === f.id);
    });
    document.querySelectorAll('.dfield.spotlight-focus').forEach(function (d) {
      d.classList.remove('spotlight-focus');
    });
    var firstInput = null;
    (f.diffFields || []).forEach(function (df) {
      var wrap = document.querySelector('.dfield[data-field-key="' + df.doc + '.' + df.field + '"]');
      if (wrap) {
        wrap.classList.add('spotlight-focus');
        if (!firstInput) firstInput = wrap.querySelector('input, select');
      }
    });

    if (shouldScroll && state.activeTab !== 'editor') {
      switchTab('editor');
    }
    if (shouldScroll && firstInput) {
      firstInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function renderMatrixTable(res) {
    el.matrixTableBody.innerHTML = (res.findings || []).map(function (f) {
      return (
        '<tr class="clickable-row" data-finding-id="' + escapeHtml(f.id) + '">' +
          '<td><code>' + escapeHtml(f.id.split('_')[0]) + '</code></td>' +
          '<td>' + escapeHtml(f.category) + '</td>' +
          '<td><span class="sev-badge sev-' + f.severity + '">' + escapeHtml(SEV_LABELS[f.severity]) + '</span></td>' +
          '<td><strong>' + escapeHtml(f.title) + '</strong><br/><span style="color:#64748b;">' + escapeHtml(f.description) + '</span></td>' +
          '<td>' + escapeHtml(f.impact) + '</td>' +
          '<td>' + escapeHtml(f.fixAction) + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  function renderEmails(res) {
    var emailsObj = window.TradeDocGuard.ExportTools.generateAmendmentEmails(state.bundle, res);
    var keys = ['forwarderAmend', 'supplierVatFix', 'buyerLcOrPayFix'];
    var fallbackTitles = {
      forwarderAmend: '1. 致货代/船代：提单改单申请（英文）',
      supplierVatFix: '2. 致国内工厂/财务：数电票重开协作函',
      buyerLcOrPayFix: '3. 致海外买方：L/C 修改或代付说明（英文）'
    };

    el.emailCardsContainer.innerHTML = keys.map(function (k) {
      var item = emailsObj[k] || {};
      var fullText = 'Subject: ' + (item.subject || '') + '\n\n' + (item.body || '');
      var zhNote = item.summaryZh || item.summary || '';
      return (
        '<div class="email-card">' +
          '<div class="email-card-head">' +
            '<span class="email-card-title">' + escapeHtml(item.title || fallbackTitles[k]) + '</span>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-copy-email="' + k + '">📋 复制</button>' +
          '</div>' +
          (zhNote ? '<div class="email-zh-note">💬 用途说明：' + escapeHtml(zhNote) + '</div>' : '') +
          '<pre class="email-pre" id="emailPre_' + k + '">' + escapeHtml(fullText) + '</pre>' +
        '</div>'
      );
    }).join('');
  }

  function renderPolicyTable() {
    var list = window.TradeDocGuard.Cases.HS_POLICY_WATCHLIST || [];
    el.policyTableBody.innerHTML = list.map(function (p) {
      return (
        '<tr>' +
          '<td><strong><code>' + escapeHtml(p.prefix) + '</code></strong></td>' +
          '<td><strong>' + escapeHtml(p.name) + '</strong></td>' +
          '<td class="num"><strong>' + (Number(p.maxRebateRate2026) * 100).toFixed(0) + '%</strong></td>' +
          '<td class="num"><strong class="text-rose">' + (Number(p.maxRebateRate2027) * 100).toFixed(0) + '%</strong></td>' +
          '<td>' + escapeHtml(p.policyNote) + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  function runAuditAndRender(autoPickFirstIssue) {
    var res = window.TradeDocGuard.RuleEngine.audit(state.bundle);
    state.auditResult = res;

    renderScoreAndVerdict(res);
    renderFindingsList(res);
    applyFieldAlerts(res.fieldAlerts || {});
    renderMatrixTable(res);
    renderEmails(res);

    if (autoPickFirstIssue) {
      var firstErr = res.findings.find(function (f) { return f.severity !== 'pass'; });
      if (firstErr) {
        selectFinding(firstErr.id, false);
      } else {
        state.selectedFindingId = null;
        el.diffSpotlight.classList.add('hidden');
      }
    } else if (state.selectedFindingId) {
      selectFinding(state.selectedFindingId, false);
    }
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.tab-pane').forEach(function (p) {
      p.classList.toggle('active', p.id === 'tab-' + tab);
    });
  }

  function bindGlossaryTooltips() {
    var glossary = window.TradeDocGuard.Cases.GLOSSARY || {};

    function showPop(btn) {
      var key = btn.getAttribute('data-glossary');
      if (!key || !glossary[key]) return;
      el.glossaryPopTitle.textContent = '业务术语解释 · ' + key;
      el.glossaryPopBody.textContent = glossary[key];
      el.glossaryPopover.classList.remove('hidden');

      var rect = btn.getBoundingClientRect();
      var left = Math.min(window.innerWidth - 314, Math.max(12, rect.left - 20));
      var top = rect.bottom + 8;
      if (top + 110 > window.innerHeight) {
        top = Math.max(12, rect.top - 96);
      }
      el.glossaryPopover.style.left = left + 'px';
      el.glossaryPopover.style.top = top + 'px';
    }

    function hidePop() {
      el.glossaryPopover.classList.add('hidden');
    }

    document.addEventListener('mouseover', function (e) {
      var btn = e.target.closest('.help-dot');
      if (btn) showPop(btn);
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest('.help-dot')) hidePop();
    });
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.help-dot');
      if (btn) {
        e.preventDefault();
        showPop(btn);
      } else {
        hidePop();
      }
    });
  }

  function bindEvents() {
    // Case switching
    el.caseCards.addEventListener('click', function (e) {
      var card = e.target.closest('[data-case-id]');
      if (!card) return;
      loadCase(card.getAttribute('data-case-id'));
      showToast('已切换预审单据包并完成 16 项规则实时核验');
    });

    // Auto-fix & reset
    el.btnAutoFix.addEventListener('click', function () {
      state.bundle = window.TradeDocGuard.RuleEngine.autoFixBundle(state.bundle);
      syncFormFromBundle();
      runAuditAndRender(true);
      showToast('✨ 已按规则自动完成模拟整改，请查看最新合规得分');
    });

    el.btnResetCase.addEventListener('click', function () {
      loadCase(state.activeCaseId);
      showToast('已恢复原始埋雷单据状态');
    });

    // Severity filters
    el.severityFilters.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-filter]');
      if (!btn) return;
      state.filterMode = btn.getAttribute('data-filter');
      el.severityFilters.querySelectorAll('.filter-btn').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      renderFindingsList(state.auditResult);
    });

    // Clicking a finding card or matrix row
    el.findingsList.addEventListener('click', function (e) {
      var card = e.target.closest('[data-finding-id]');
      if (!card) return;
      selectFinding(card.getAttribute('data-finding-id'), true);
    });

    el.matrixTableBody.addEventListener('click', function (e) {
      var row = e.target.closest('[data-finding-id]');
      if (!row) return;
      selectFinding(row.getAttribute('data-finding-id'), true);
    });

    el.diffCardsRow.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-jump-key]');
      if (!chip) return;
      var key = chip.getAttribute('data-jump-key');
      if (state.activeTab !== 'editor') switchTab('editor');
      var wrap = document.querySelector('.dfield[data-field-key="' + key + '"]');
      if (wrap) {
        var inp = wrap.querySelector('input, select');
        if (inp) {
          inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
          inp.focus();
        }
      }
    });

    el.btnCloseSpotlight.addEventListener('click', function () {
      state.selectedFindingId = null;
      el.diffSpotlight.classList.add('hidden');
      document.querySelectorAll('.dfield.spotlight-focus').forEach(function (d) {
        d.classList.remove('spotlight-focus');
      });
    });

    // Live editing on any of the 6 documents
    var editorPane = $('tab-editor');
    function handleFieldEdit(e) {
      var inp = e.target.closest('[data-doc][data-field]');
      if (!inp) return;
      var doc = inp.getAttribute('data-doc');
      var field = inp.getAttribute('data-field');
      state.bundle[doc] = state.bundle[doc] || {};
      var val = inp.type === 'number' ? parseFloat(inp.value) : inp.value;
      if (inp.type === 'number' && !isFinite(val)) val = 0;
      state.bundle[doc][field] = val;

      // Keep tradeMode synced if user changes customsCode
      if (doc === 'customs' && field === 'customsCode') {
        state.bundle.meta = state.bundle.meta || {};
        state.bundle.meta.tradeMode = val === '9710' ? '9710_B2B' : (val === '9810' ? '9810_OVERSEAS' : 'LC_GENERAL');
      }
      runAuditAndRender(false);
    }
    editorPane.addEventListener('input', handleFieldEdit);
    editorPane.addEventListener('change', handleFieldEdit);

    // Tabs switching
    document.querySelector('.tabs-bar').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tab]');
      if (!btn) return;
      switchTab(btn.getAttribute('data-tab'));
    });

    // Copy email buttons
    el.emailCardsContainer.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-copy-email]');
      if (!btn) return;
      var key = btn.getAttribute('data-copy-email');
      var pre = $('emailPre_' + key);
      if (!pre) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(pre.textContent).then(function () {
          showToast('沟通邮件已复制到剪贴板');
        }).catch(function () {
          showToast('请手动选中文本框复制');
        });
      }
    });

    // Import JSON / CSV locally
    el.fileImportInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed = window.TradeDocGuard.ExportTools.parseImportedFileText(String(reader.result || ''), file.name);
        if (!parsed || !parsed.ok) {
          showToast('导入失败：' + ((parsed && parsed.error) || '文件格式不受支持'));
          return;
        }
        state.activeCaseId = null;
        state.bundle = parsed.bundle;
        renderCaseCards();
        syncFormFromBundle();
        runAuditAndRender(true);
        showToast('✅ 已本地导入 ' + file.name + ' 并完成 16 项校验');
      };
      reader.readAsText(file, 'utf-8');
      e.target.value = '';
    });

    // Export actions
    el.btnDownloadSample.addEventListener('click', function () {
      window.TradeDocGuard.ExportTools.exportSampleJson(state.bundle);
      showToast('已下载当前单据 JSON 模板');
    });

    el.btnExportExcel.addEventListener('click', function () {
      window.TradeDocGuard.ExportTools.exportAuditExcel(state.bundle, state.auditResult);
      showToast('已导出单证预审问题清单');
    });

    function openReportModal() {
      el.reportContent.innerHTML = window.TradeDocGuard.ExportTools.buildAuditReportHtml(state.bundle, state.auditResult);
      el.reportModal.classList.remove('hidden');
    }

    el.btnOpenReport.addEventListener('click', openReportModal);
    el.btnOpenReport2.addEventListener('click', openReportModal);
    el.btnPrintReport.addEventListener('click', function () {
      window.print();
    });

    document.addEventListener('click', function (e) {
      var closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        var m = $(closeBtn.getAttribute('data-close-modal'));
        if (m) m.classList.add('hidden');
      }
      if (e.target.classList.contains('modal-backdrop')) {
        e.target.classList.add('hidden');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        el.reportModal.classList.add('hidden');
      }
    });
  }

  function init() {
    cacheDom();
    renderPolicyTable();
    bindGlossaryTooltips();
    bindEvents();
    loadCase(getAllCases()[0].meta.id);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
