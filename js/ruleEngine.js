(function (root, factory) {
  'use strict';

  var engine = factory(root);

  if (root) {
    root.TradeDocGuard = root.TradeDocGuard || {};
    root.TradeDocGuard.RuleEngine = engine;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = engine;
  }
}(
  typeof window !== 'undefined'
    ? window
    : (typeof globalThis !== 'undefined' ? globalThis : this),
  function (root) {
    'use strict';

    var FALLBACK_POLICY_WATCHLIST = [
      {
        prefix: '8507',
        name: '锂离子电池 / 储能电池模组',
        maxRebateRate2026: 0.06,
        maxRebateRate2027: 0.0,
        policyNote: '电池类产品 2026 年 4–12 月出口退税率上限下调至 6%，2027 年 1 月 1 日起全面取消（0%）。'
      },
      {
        prefix: '8541',
        name: '光伏电池及组件',
        maxRebateRate2026: 0.0,
        maxRebateRate2027: 0.0,
        policyNote: '光伏等产品自 2026 年 4 月 1 日起取消增值税出口退税（0%）。'
      },
      {
        prefix: '7604',
        name: '铝条、杆、型材及异型材',
        maxRebateRate2026: 0.0,
        maxRebateRate2027: 0.0,
        policyNote: '铝材制品已取消出口退税（0%），申报退税将触发退回。'
      },
      {
        prefix: '7606',
        name: '铝板、片及带',
        maxRebateRate2026: 0.0,
        maxRebateRate2027: 0.0,
        policyNote: '铝板带制品已取消出口退税（0%），须按 0% 测算采购成本。'
      },
      {
        prefix: '7409',
        name: '铜板、片及带',
        maxRebateRate2026: 0.0,
        maxRebateRate2027: 0.0,
        policyNote: '铜材制品已取消出口退税（0%），切勿按历史退税率申报。'
      },
      {
        prefix: '8703',
        name: '新能源汽车整车',
        maxRebateRate2026: 0.13,
        maxRebateRate2027: 0.09,
        policyNote: '新能源汽车整车自 2027 年 4 月 1 日起出口退税率由 13% 下调至 9%。'
      }
    ];

    var SEVERITY_RANK = { high: 3, medium: 2, low: 1, pass: 0 };

    function num(v, fallback) {
      var n = Number(v);
      return isFinite(n) ? n : (fallback || 0);
    }

    function str(v) {
      return v == null ? '' : String(v).trim();
    }

    function normText(v) {
      return str(v).replace(/\s+/g, ' ').toUpperCase();
    }

    function normCn(v) {
      return str(v).replace(/\s+/g, '');
    }

    function fmtNum(v, digits) {
      var n = num(v, 0);
      return n.toLocaleString('en-US', {
        minimumFractionDigits: digits === undefined ? 2 : digits,
        maximumFractionDigits: digits === undefined ? 2 : digits
      });
    }

    function fmtPct(r) {
      return (num(r, 0) * 100).toFixed(1) + '%';
    }

    function deepClone(obj) {
      return JSON.parse(JSON.stringify(obj || {}));
    }

    function getPolicyWatchlist(customList) {
      if (Array.isArray(customList) && customList.length) {
        return customList;
      }
      if (root && root.TradeDocGuard && root.TradeDocGuard.Cases && Array.isArray(root.TradeDocGuard.Cases.HS_POLICY_WATCHLIST)) {
        return root.TradeDocGuard.Cases.HS_POLICY_WATCHLIST;
      }
      return FALLBACK_POLICY_WATCHLIST;
    }

    function normalizeBundle(raw) {
      var b = deepClone(raw);
      b.meta = b.meta || {};
      b.ci = b.ci || {};
      b.pl = b.pl || {};
      b.bl = b.bl || {};
      b.customs = b.customs || {};
      b.vatInvoice = b.vatInvoice || {};
      b.settlement = b.settlement || {};

      // Alias harmonization (without breaking caller fields)
      if (!b.pl.invoiceNo && b.pl.invoiceNoRef) b.pl.invoiceNo = b.pl.invoiceNoRef;
      if (b.settlement.fxRate && !b.settlement.exchangeRate) b.settlement.exchangeRate = b.settlement.fxRate;
      if (!b.settlement.exchangeRate) b.settlement.exchangeRate = num(b.customs.exchangeRate, num(b.meta.exchangeRate, 7.2));
      if (!b.settlement.platformOrderNo && b.settlement.platformOrderId) b.settlement.platformOrderNo = b.settlement.platformOrderId;

      if (!b.meta.tradeMode) {
        var code = str(b.customs.customsCode);
        b.meta.tradeMode = code === '9710' ? '9710_B2B' : (code === '9810' ? '9810_OVERSEAS' : 'LC_GENERAL');
      }
      return b;
    }

    function makeField(doc, field, label, value) {
      return { doc: doc, field: field, label: label, value: value };
    }

    function audit(rawBundle, options) {
      var b = normalizeBundle(rawBundle);
      var ci = b.ci;
      var pl = b.pl;
      var bl = b.bl;
      var cu = b.customs;
      var vat = b.vatInvoice;
      var st = b.settlement;
      var tradeMode = str(b.meta.tradeMode) || 'LC_GENERAL';
      var currency = str(ci.currency) || str(cu.currency) || 'USD';
      var watchlist = getPolicyWatchlist(options && options.policyWatchlist);

      var findings = [];

      function pushFinding(f) {
        findings.push(f);
      }

      // R01: CI Arithmetic
      var ciQty = num(ci.quantity, 0);
      var ciPrice = num(ci.unitPrice, 0);
      var ciTotal = num(ci.totalAmount, 0);
      var expectedCiTotal = ciQty * ciPrice;
      var r01Diff = Math.abs(expectedCiTotal - ciTotal);
      pushFinding({
        id: 'R01_CI_ARITHMETIC',
        category: '单单勾稽',
        severity: r01Diff > 0.02 ? 'high' : 'pass',
        title: '商业发票（CI）算术勾稽',
        description: r01Diff > 0.02
          ? '发票数量 (' + ciQty + ') × 单价 (' + fmtNum(ciPrice) + ') = ' + fmtNum(expectedCiTotal) + ' ' + currency + '，但票面总金额填写为 ' + fmtNum(ciTotal) + ' ' + currency + '（差额 ' + fmtNum(ciTotal - expectedCiTotal) + '）。'
          : '商业发票数量 × 单价与票面总金额（' + fmtNum(ciTotal) + ' ' + currency + '）完全一致。',
        fixAction: r01Diff > 0.02
          ? '将商业发票总金额修正为 ' + fmtNum(expectedCiTotal) + ' ' + currency + '，并同步核对报关单与收汇金额。'
          : '无需调整。',
        impact: r01Diff > 0.02 ? '银行 L/C 审单拒付 / 海关退单' : '无风险',
        diffFields: [
          makeField('ci', 'quantity', 'CI 数量', ciQty),
          makeField('ci', 'unitPrice', 'CI 单价', ciPrice),
          makeField('ci', 'totalAmount', 'CI 票面总金额', ciTotal)
        ]
      });

      // R02: Quantity Cross-Document Consistency
      var plQty = num(pl.quantity, 0);
      var cuQty = num(cu.quantity, 0);
      var vatQty = num(vat.quantity, 0);
      var qtyMismatch = !(ciQty === plQty && ciQty === cuQty && ciQty === vatQty);
      pushFinding({
        id: 'R02_QTY_CONSISTENCY',
        category: '单单勾稽',
        severity: qtyMismatch ? 'high' : 'pass',
        title: '四单商品数量一致性（CI / PL / 报关单 / 数电票）',
        description: qtyMismatch
          ? '跨单数量不一致：商业发票 ' + ciQty + '、装箱单 ' + plQty + '、报关草单 ' + cuQty + '、进项数电票 ' + vatQty + '，存在数量钩稽断裂。'
          : '四份核心单据商品数量均为 ' + ciQty + '，完全一致。',
        fixAction: qtyMismatch
          ? '核实实际出货件数，统一修正商业发票、装箱单、报关草单与进项数电票数量。'
          : '无需调整。',
        impact: qtyMismatch ? '海关查验扣货 / 出口退税配单失败' : '无风险',
        diffFields: [
          makeField('ci', 'quantity', 'CI 数量', ciQty),
          makeField('pl', 'quantity', 'PL 装箱数量', plQty),
          makeField('customs', 'quantity', '报关申报数量', cuQty),
          makeField('vatInvoice', 'quantity', '数电票开票数量', vatQty)
        ]
      });

      // R03: Physical Weight Logic & Cross-Doc Match
      var plGross = num(pl.grossWeightKg, 0);
      var plNet = num(pl.netWeightKg, 0);
      var blGross = num(bl.grossWeightKg, 0);
      var cuGross = num(cu.grossWeightKg, 0);
      var cuNet = num(cu.netWeightKg, 0);
      var weightIssues = [];
      if (plGross <= plNet) weightIssues.push('装箱单毛重 (' + plGross + 'kg) 未大于净重 (' + plNet + 'kg)，物理逻辑倒挂');
      if (cuGross <= cuNet) weightIssues.push('报关草单毛重 (' + cuGross + 'kg) 未大于净重 (' + cuNet + 'kg)');
      if (Math.abs(plGross - blGross) > 0.5) weightIssues.push('箱单毛重 (' + plGross + 'kg) 与提单毛重 (' + blGross + 'kg) 不符');
      if (Math.abs(plGross - cuGross) > 0.5) weightIssues.push('箱单毛重 (' + plGross + 'kg) 与报关毛重 (' + cuGross + 'kg) 不符');
      if (Math.abs(plNet - cuNet) > 0.5) weightIssues.push('箱单净重 (' + plNet + 'kg) 与报关净重 (' + cuNet + 'kg) 不符');
      pushFinding({
        id: 'R03_WEIGHT_LOGIC',
        category: '单单勾稽',
        severity: weightIssues.length ? 'high' : 'pass',
        title: '毛净重物理逻辑与跨单一致性',
        description: weightIssues.length
          ? weightIssues.join('；') + '。'
          : '装箱单、提单与报关单毛重（' + plGross + 'kg）及净重（' + plNet + 'kg）逻辑严密且跨单一致。',
        fixAction: weightIssues.length
          ? '以过磅真实数据为准，确保毛重 > 净重，并同步对齐 PL、B/L 与报关草单毛净重。'
          : '无需调整。',
        impact: weightIssues.length ? '海关布控查验 / 提单改单费' : '无风险',
        diffFields: [
          makeField('pl', 'grossWeightKg', 'PL 总毛重(kg)', plGross),
          makeField('pl', 'netWeightKg', 'PL 总净重(kg)', plNet),
          makeField('bl', 'grossWeightKg', 'B/L 提单毛重(kg)', blGross),
          makeField('customs', 'grossWeightKg', '报关毛重(kg)', cuGross),
          makeField('customs', 'netWeightKg', '报关净重(kg)', cuNet)
        ]
      });

      // R04: Packages & Volume Consistency
      var plPkg = num(pl.packages, 0);
      var blPkg = num(bl.packages, 0);
      var cuPkg = num(cu.packages, 0);
      var plCbm = num(pl.volumeCbm, 0);
      var blCbm = num(bl.volumeCbm, 0);
      var pkgMismatch = !(plPkg === blPkg && plPkg === cuPkg) || Math.abs(plCbm - blCbm) > 0.1;
      pushFinding({
        id: 'R04_PACKAGES_VOLUME',
        category: '单单勾稽',
        severity: pkgMismatch ? 'medium' : 'pass',
        title: '件数与体积（CBM）跨单核对',
        description: pkgMismatch
          ? '件数或体积不一致：件数（PL ' + plPkg + ' / B/L ' + blPkg + ' / 报关 ' + cuPkg + '），体积（PL ' + plCbm + ' CBM / B/L ' + blCbm + ' CBM）。'
          : '箱单、提单与报关单件数（' + plPkg + ' 件）及体积（' + plCbm + ' CBM）一致。',
        fixAction: pkgMismatch
          ? '核对进仓单实测数据，联系货代统一修正提单或更新箱单/报关草单件数与方数。'
          : '无需调整。',
        impact: pkgMismatch ? '目的港清关延误 / 货代改单费' : '无风险',
        diffFields: [
          makeField('pl', 'packages', 'PL 件数', plPkg),
          makeField('bl', 'packages', 'B/L 件数', blPkg),
          makeField('customs', 'packages', '报关件数', cuPkg),
          makeField('pl', 'volumeCbm', 'PL 体积(CBM)', plCbm),
          makeField('bl', 'volumeCbm', 'B/L 体积(CBM)', blCbm)
        ]
      });

      // R05: Currency & Incoterm Match
      var ciCur = normText(ci.currency);
      var cuCur = normText(cu.currency);
      var ciTerm = normText(ci.incoterm);
      var cuTerm = normText(cu.incoterm);
      var termCurMismatch = ciCur !== cuCur || ciTerm !== cuTerm;
      pushFinding({
        id: 'R05_CURRENCY_INCOTERM',
        category: '关务合规',
        severity: termCurMismatch ? 'high' : 'pass',
        title: '币种与成交方式（Incoterms）一致',
        description: termCurMismatch
          ? '商业发票（' + ciCur + ' / ' + ciTerm + '）与报关草单（' + cuCur + ' / ' + cuTerm + '）币种或成交方式不一致。'
          : '商业发票与报关草单币种（' + ciCur + '）及成交方式（' + ciTerm + '）完全匹配。',
        fixAction: termCurMismatch
          ? '以出口贸易合同为准，将报关草单币种及成交方式与商业发票对齐。'
          : '无需调整。',
        impact: termCurMismatch ? '报关退单 / 结汇汇率口径冲突' : '无风险',
        diffFields: [
          makeField('ci', 'currency', 'CI 币种', ciCur),
          makeField('customs', 'currency', '报关币种', cuCur),
          makeField('ci', 'incoterm', 'CI 贸易术语', ciTerm),
          makeField('customs', 'incoterm', '报关成交方式', cuTerm)
        ]
      });

      // R06: B/L Freight Terms vs Incoterms
      var blFreightTerms = normText(bl.freightTerms);
      var expectedFreightTerms = (ciTerm === 'CIF' || ciTerm === 'DDP') ? 'FREIGHT PREPAID' : 'FREIGHT COLLECT';
      var freightTermsConflict = blFreightTerms !== expectedFreightTerms;
      pushFinding({
        id: 'R06_FREIGHT_TERMS_MATCH',
        category: '关务合规',
        severity: freightTermsConflict ? 'high' : 'pass',
        title: '提单运费条款与贸易术语逻辑匹配',
        description: freightTermsConflict
          ? '当前成交方式为 ' + ciTerm + '，提单应标注 ' + expectedFreightTerms + '，但实际提单显示为 ' + (blFreightTerms || '空') + '。'
          : '贸易术语（' + ciTerm + '）与提单运费条款（' + blFreightTerms + '）逻辑完全匹配。',
        fixAction: freightTermsConflict
          ? '立即联系船代/货代将提单运费条款更正为 ' + expectedFreightTerms + '，避免银行拒付或买方拒收。'
          : '无需调整。',
        impact: freightTermsConflict ? '银行 L/C 不符点拒付 / 运费纠纷' : '无风险',
        diffFields: [
          makeField('ci', 'incoterm', 'CI 贸易术语', ciTerm),
          makeField('bl', 'freightTerms', 'B/L 运费条款', blFreightTerms)
        ]
      });

      // R07: Customs CIF/FOB Price Decomposition
      var cuDeclTotal = num(cu.declaredTotalForeign, 0);
      var cuFob = num(cu.fobAmountForeign, 0);
      var cuFreight = num(cu.freightForeign, 0);
      var cuIns = num(cu.insuranceForeign, 0);
      var decompFail = false;
      var decompMsg = '';
      if (cuTerm === 'CIF' || cuTerm === 'DDP') {
        var sumParts = cuFob + cuFreight + cuIns;
        if (Math.abs(cuDeclTotal - sumParts) > 0.5 || cuFreight <= 0) {
          decompFail = true;
          decompMsg = cuTerm + ' 成交下，申报总价 (' + fmtNum(cuDeclTotal) + ') 应等于 FOB货值 (' + fmtNum(cuFob) + ') + 运费 (' + fmtNum(cuFreight) + ') + 保费 (' + fmtNum(cuIns) + ') = ' + fmtNum(sumParts) + '，且运费须大于 0。';
        }
      } else {
        if (cuFreight > 0.01 || cuIns > 0.01 || Math.abs(cuDeclTotal - cuFob) > 0.5) {
          decompFail = true;
          decompMsg = cuTerm + ' 成交下，报关单运费 (' + fmtNum(cuFreight) + ') 与保费 (' + fmtNum(cuIns) + ') 应为 0，且申报总价 (' + fmtNum(cuDeclTotal) + ') 须等于 FOB 货值 (' + fmtNum(cuFob) + ')。';
        }
      }
      pushFinding({
        id: 'R07_CIF_DECOMPOSITION',
        category: '关务合规',
        severity: decompFail ? 'high' : 'pass',
        title: '报关单运保费与 FOB 价费拆解勾稽',
        description: decompFail ? decompMsg : '报关单成交方式（' + cuTerm + '）下的 FOB 货值与运保费拆解完全平衡。',
        fixAction: decompFail
          ? (cuTerm === 'CIF' || cuTerm === 'DDP'
            ? '核实实际运保费发票，调整 FOB 货值使 FOB + 运费 + 保费 = 申报总价。'
            : '将 FOB/EXW 报关单中的国际运费与保费清零，使折算 FOB 货值等于申报总价。')
          : '无需调整。',
        impact: decompFail ? '退税计税基数异常 / 海关审价质询' : '无风险',
        diffFields: [
          makeField('customs', 'incoterm', '报关成交方式', cuTerm),
          makeField('customs', 'declaredTotalForeign', '报关申报总价', cuDeclTotal),
          makeField('customs', 'fobAmountForeign', '折算 FOB 货值', cuFob),
          makeField('customs', 'freightForeign', '报关运费', cuFreight),
          makeField('customs', 'insuranceForeign', '报关保费', cuIns)
        ]
      });

      // R08: CI Total vs Customs Declared Total
      var totalMismatch = Math.abs(ciTotal - cuDeclTotal) > 0.5;
      pushFinding({
        id: 'R08_DECLARED_TOTAL_MATCH',
        category: '单单勾稽',
        severity: totalMismatch ? 'high' : 'pass',
        title: '商业发票总额与报关单申报总价核对',
        description: totalMismatch
          ? '商业发票总金额 (' + fmtNum(ciTotal) + ' ' + currency + ') 与报关草单申报总价 (' + fmtNum(cuDeclTotal) + ' ' + currency + ') 差额 ' + fmtNum(ciTotal - cuDeclTotal) + '。'
          : '商业发票与报关草单总金额一致（' + fmtNum(cuDeclTotal) + ' ' + currency + '）。',
        fixAction: totalMismatch
          ? '核实正确合同成交总价，将 CI 票面总金额与报关申报总价保持一致。'
          : '无需调整。',
        impact: totalMismatch ? '海关价格稽查 / 退税电子信息比对失败' : '无风险',
        diffFields: [
          makeField('ci', 'totalAmount', 'CI 票面总金额', ciTotal),
          makeField('customs', 'declaredTotalForeign', '报关申报总价', cuDeclTotal)
        ]
      });

      // R09: HS Code Consistency & 2025-2027 Tax Rebate Policy Watch
      var ciHs = str(ci.hsCode);
      var cuHs = str(cu.hsCode);
      var rebateRate = num(vat.rebateRate, 0);
      var hsMismatch = ciHs !== cuHs;
      var matchedPolicy = null;
      var prefix4 = (cuHs || ciHs).slice(0, 4);
      for (var p = 0; p < watchlist.length; p++) {
        if (str(watchlist[p].prefix) === prefix4) {
          matchedPolicy = watchlist[p];
          break;
        }
      }
      var r09Sev = 'pass';
      var r09Desc = 'CI 与报关单 HS 编码一致（' + cuHs + '），拟申报退税率 ' + fmtPct(rebateRate) + ' 符合当前监测口径。';
      var r09Fix = '无需调整。';
      var r09Impact = '无风险';
      if (hsMismatch) {
        r09Sev = 'high';
        r09Desc = '商业发票 HS 编码 (' + ciHs + ') 与报关草单 HS 编码 (' + cuHs + ') 不一致。';
        r09Fix = '以海关归类裁定为准统一 HS 编码，并复核最新退税率与监管条件。';
        r09Impact = '归类申报不实 / 退税驳回';
      } else if (matchedPolicy) {
        var cap2026 = num(matchedPolicy.maxRebateRate2026, 0.13);
        var cap2027 = num(matchedPolicy.maxRebateRate2027, cap2026);
        if (rebateRate > cap2026 + 0.0001) {
          r09Sev = 'high';
          r09Desc = 'HS 前 4 位 ' + prefix4 + '（' + matchedPolicy.name + '）在 2026 政策口径下退税上限为 ' + fmtPct(cap2026) + '（2027 为 ' + fmtPct(cap2027) + '），当前拟申报退税率 ' + fmtPct(rebateRate) + ' 超过上限！';
          r09Fix = '将拟申报退税率下调至 ' + fmtPct(cap2026) + ' 以下（跨 2027 年出运须按 ' + fmtPct(cap2027) + ' 预估）并重算报价利润。';
          r09Impact = '出口退税超率申报驳回 / 税务核减';
        } else if (cap2027 < cap2026 && rebateRate > cap2027 + 0.0001) {
          r09Sev = 'low';
          r09Desc = 'HS ' + prefix4 + '（' + matchedPolicy.name + '）当前退税率 ' + fmtPct(rebateRate) + ' 符合 2026 上限，但 2027 年将进一步退坡至 ' + fmtPct(cap2027) + '，跨年船期须提前锁价预警。';
          r09Fix = '确认实际出口报关离境日期（以报关单出口日期为准），跨年订单请按 ' + fmtPct(cap2027) + ' 核价。';
          r09Impact = '跨年船期退税退坡利润风险';
        }
      }
      pushFinding({
        id: 'R09_HS_CODE_AND_REBATE_POLICY',
        category: '税务退税',
        severity: r09Sev,
        title: 'HS 编码一致性与 2026–2027 退税政策上限预警',
        description: r09Desc,
        fixAction: r09Fix,
        impact: r09Impact,
        diffFields: [
          makeField('ci', 'hsCode', 'CI HS 编码', ciHs),
          makeField('customs', 'hsCode', '报关 HS 编码', cuHs),
          makeField('vatInvoice', 'rebateRate', '拟申报退税率', fmtPct(rebateRate))
        ]
      });

      // R10: Customs Chinese Product Name vs VAT Invoice Name
      var cuNameCn = normCn(cu.productNameCn);
      var vatNameCn = normCn(vat.productNameCn);
      var nameMismatch = !cuNameCn || cuNameCn !== vatNameCn;
      pushFinding({
        id: 'R10_PRODUCT_NAME_VAT_MATCH',
        category: '税务退税',
        severity: nameMismatch ? 'high' : 'pass',
        title: '报关中文品名与进项数电票货物名称一致',
        description: nameMismatch
          ? '报关中文品名（' + (cuNameCn || '空') + '）与进项数电发票品名（' + (vatNameCn || '空') + '）不一致，违背退税“单票对应”要求。'
          : '报关单与进项数电发票中文品名完全一致（' + cuNameCn + '）。',
        fixAction: nameMismatch
          ? '通知国内供应商将进项数电发票红冲重开，确保货物名称与报关单中文品名一字不差。'
          : '无需调整。',
        impact: nameMismatch ? '出口退税系统疑点拦截 / 拒退' : '无风险',
        diffFields: [
          makeField('customs', 'productNameCn', '报关中文品名', cu.productNameCn),
          makeField('vatInvoice', 'productNameCn', '数电票货物名称', vat.productNameCn)
        ]
      });

      // R11: VAT Invoice Internal Arithmetic
      var vatExcl = num(vat.amountExclTaxRmb, 0);
      var vatTaxRate = num(vat.taxRate, 0.13);
      var vatTax = num(vat.taxAmountRmb, 0);
      var vatTotal = num(vat.totalAmountRmb, 0);
      var expectedTax = vatExcl * vatTaxRate;
      var expectedVatTotal = vatExcl + vatTax;
      var vatMathFail = Math.abs(expectedTax - vatTax) > 1.0 || Math.abs(expectedVatTotal - vatTotal) > 1.0;
      pushFinding({
        id: 'R11_VAT_INVOICE_ARITHMETIC',
        category: '税务退税',
        severity: vatMathFail ? 'high' : 'pass',
        title: '进项数电发票税额与价税合计勾稽',
        description: vatMathFail
          ? '数电票勾稽异常：不含税金额 ¥' + fmtNum(vatExcl) + ' × ' + fmtPct(vatTaxRate) + ' 应得税额 ¥' + fmtNum(expectedTax) + '（票面 ¥' + fmtNum(vatTax) + '），价税合计应为 ¥' + fmtNum(vatExcl + expectedTax) + '（票面 ¥' + fmtNum(vatTotal) + '）。'
          : '数电发票不含税金额、税额与价税合计（¥' + fmtNum(vatTotal) + '）精确勾稽。',
        fixAction: vatMathFail
          ? '核验数电票 XML 原件并修正税额及价税合计，异常票据不得勾选认证退税。'
          : '无需调整。',
        impact: vatMathFail ? '进项认证失败 / 财务入账差异' : '无风险',
        diffFields: [
          makeField('vatInvoice', 'amountExclTaxRmb', '不含税金额(¥)', vatExcl),
          makeField('vatInvoice', 'taxAmountRmb', '进项税额(¥)', vatTax),
          makeField('vatInvoice', 'totalAmountRmb', '价税合计(¥)', vatTotal)
        ]
      });

      // R12: Exchange Cost Ratio (换汇成本)
      var fxRate = num(st.exchangeRate, 7.2);
      var exchangeCost = cuFob > 0 ? vatTotal / cuFob : 0;
      var exLow = fxRate * 0.55;
      var exHigh = fxRate * 1.12;
      var exAbnormal = cuFob > 0 && (exchangeCost < exLow || exchangeCost > exHigh);
      pushFinding({
        id: 'R12_EXCHANGE_COST_RATIO',
        category: '税务退税',
        severity: exAbnormal ? 'medium' : 'pass',
        title: '出口换汇成本合理区间监测',
        description: exAbnormal
          ? '当前测算换汇成本为 ' + exchangeCost.toFixed(2) + '（价税合计 ÷ FOB 外币），超出参考汇率 ' + fxRate.toFixed(2) + ' 对应的常规区间（' + exLow.toFixed(2) + '–' + exHigh.toFixed(2) + '），易触发税务退税函调。'
          : '当前换汇成本为 ' + exchangeCost.toFixed(2) + '（参考汇率 ' + fxRate.toFixed(2) + '），处于出口退税常规合理区间。',
        fixAction: exAbnormal
          ? '提前准备采购合同、成本测算表与溢短装/汇率说明备查，核查是否存在漏开票或低报货值。'
          : '无需调整。',
        impact: exAbnormal ? '税务退税疑点函调 / 延迟到账' : '无风险',
        diffFields: [
          makeField('vatInvoice', 'totalAmountRmb', '进项价税合计(¥)', vatTotal),
          makeField('customs', 'fobAmountForeign', '报关 FOB 货值', cuFob),
          makeField('settlement', 'exchangeRate', '结汇汇率', fxRate)
        ]
      });

      // R13: Three-Flow Funds & Payer Matching
      var received = num(st.receivedForeign, 0);
      var fundGap = received - cuDeclTotal;
      var fundGapRate = cuDeclTotal > 0 ? Math.abs(fundGap) / cuDeclTotal : 0;
      var payerNorm = normText(st.payerName);
      var buyerNorm = normText(ci.buyerName);
      var payerMismatch = !!payerNorm && !!buyerNorm && payerNorm !== buyerNorm;
      var fundIssues = [];
      if (fundGapRate > 0.03) {
        fundIssues.push('实际收汇 (' + fmtNum(received) + ') 与报关总价 (' + fmtNum(cuDeclTotal) + ') 差额达 ' + fmtPct(fundGapRate) + '（超过 3% 容忍红线）');
      }
      if (payerMismatch) {
        fundIssues.push('银行水单付款人 (' + st.payerName + ') 与合同买方 (' + ci.buyerName + ') 不一致，疑似第三方代付');
      }
      var r13Sev = fundGapRate > 0.03 ? 'high' : (payerMismatch ? 'medium' : 'pass');
      pushFinding({
        id: 'R13_THREE_FLOW_FUNDS',
        category: '三流合一',
        severity: r13Sev,
        title: '“三流合一”收汇金额与付款人主体核验',
        description: fundIssues.length
          ? fundIssues.join('；') + '。'
          : '银行实际收汇（' + fmtNum(received) + ' ' + currency + '）与报关金额闭环一致，且付款人与合同买方主体匹配。',
        fixAction: fundIssues.length
          ? '核实尾款/银行扣费凭证；若系第三方代付，须补充买方签署的正式《三方代付协议》留档备查。'
          : '无需调整。',
        impact: fundIssues.length ? '外管局收汇核查 / 退税无法收齐外汇' : '无风险',
        diffFields: [
          makeField('settlement', 'receivedForeign', '实际收汇金额', received),
          makeField('customs', 'declaredTotalForeign', '报关申报总价', cuDeclTotal),
          makeField('settlement', 'payerName', '水单付款人', st.payerName),
          makeField('ci', 'buyerName', 'CI 合同买方', ci.buyerName)
        ]
      });

      // R14: L/C Dates, Amount & Ports (active for LC_GENERAL)
      if (tradeMode === 'LC_GENERAL') {
        var onBoard = str(bl.shippedOnBoardDate);
        var latestShip = str(st.lcLatestShipmentDate);
        var invDate = str(ci.invoiceDate);
        var expiry = str(st.lcExpiryDate);
        var lcAmt = num(st.lcAmountForeign, 0);
        var polMatch = normText(ci.portOfLoading) === normText(bl.portOfLoading);
        var podMatch = normText(ci.portOfDischarge) === normText(bl.portOfDischarge);
        var lcErrors = [];
        if (onBoard && latestShip && onBoard > latestShip) {
          lcErrors.push('提单装船日 (' + onBoard + ') 晚于信用证最迟装运期 (' + latestShip + ')，构成迟装');
        }
        if (invDate && expiry && invDate > expiry) {
          lcErrors.push('发票日期 (' + invDate + ') 晚于信用证有效期 (' + expiry + ')');
        }
        if (lcAmt > 0 && ciTotal > lcAmt + 0.01) {
          lcErrors.push('商业发票金额 (' + fmtNum(ciTotal) + ') 超出信用证总金额 (' + fmtNum(lcAmt) + ')');
        }
        if (!polMatch) lcErrors.push('装运港不一致（CI: ' + ci.portOfLoading + ' vs B/L: ' + bl.portOfLoading + '）');
        if (!podMatch) lcErrors.push('目的港不一致（CI: ' + ci.portOfDischarge + ' vs B/L: ' + bl.portOfDischarge + '）');

        pushFinding({
          id: 'R14_LC_DATES_AND_AMOUNT',
          category: '信用证/监管',
          severity: lcErrors.length ? 'high' : 'pass',
          title: 'L/C 信用证装运期、金额上限与港口严格一致',
          description: lcErrors.length
            ? lcErrors.join('；') + '。'
            : '装船日期、交单有效期、发票金额上限及起运/目的港均严格符合信用证条款。',
          fixAction: lcErrors.length
            ? '若已迟装或超额，须在交单前向开证申请人申请 L/C Amendment（信用证修改），并更正港口拼写使单单绝对一致。'
            : '无需调整。',
          impact: lcErrors.length ? '开证行拒付 / 高额不符点扣款' : '无风险',
          diffFields: [
            makeField('bl', 'shippedOnBoardDate', 'B/L 装船日', onBoard),
            makeField('settlement', 'lcLatestShipmentDate', 'L/C 最迟装运期', latestShip),
            makeField('ci', 'totalAmount', 'CI 发票金额', ciTotal),
            makeField('settlement', 'lcAmountForeign', 'L/C 信用证金额', lcAmt),
            makeField('ci', 'portOfDischarge', 'CI 目的港', ci.portOfDischarge),
            makeField('bl', 'portOfDischarge', 'B/L 目的港', bl.portOfDischarge)
          ]
        });
      } else {
        pushFinding({
          id: 'R14_LC_DATES_AND_AMOUNT',
          category: '信用证/监管',
          severity: 'pass',
          title: 'L/C 信用证条款核查（非 L/C 结算免检）',
          description: '当前业务模式为 ' + tradeMode + '（非信用证结算），仅核对起运港与目的港一致性。',
          fixAction: '无需调整。',
          impact: '无风险',
          diffFields: [
            makeField('ci', 'portOfDischarge', 'CI 目的港', ci.portOfDischarge),
            makeField('bl', 'portOfDischarge', 'B/L 目的港', bl.portOfDischarge)
          ]
        });
      }

      // R15: 9810 Overseas Warehouse Compliance
      if (tradeMode === '9810_OVERSEAS') {
        var whCode = str(cu.overseasWarehouseCode);
        var soldQty = num(st.overseasSoldQty, 0);
        var stockQty = num(st.overseasStockQty, 0);
        var accountedQty = soldQty + stockQty;
        var effectiveClosedQty = accountedQty > 0 && stockQty > 0 ? accountedQty : soldQty;
        var gapRatio = cuQty > 0 ? Math.abs(cuQty - effectiveClosedQty) / cuQty : 0;
        var err9810 = [];
        if (str(cu.customsCode) !== '9810') err9810.push('监管方式代码应为 9810（当前 ' + cu.customsCode + '）');
        if (!whCode) err9810.push('缺少 9810 海关海外仓备案编号');
        if (soldQty > cuQty) err9810.push('海外仓核销件数 (' + soldQty + ') 大于报关出口件数 (' + cuQty + ')');
        else if (gapRatio > 0.15) err9810.push('海外仓已核销/闭环件数 (' + effectiveClosedQty + ') 与报关出口件数 (' + cuQty + ') 偏差达 ' + fmtPct(gapRatio) + '（超过 15% 预警线）');

        pushFinding({
          id: 'R15_9810_WAREHOUSE_COMPLIANCE',
          category: '信用证/监管',
          severity: err9810.length ? 'high' : 'pass',
          title: '9810 海外仓备案资质与库存核销闭环',
          description: err9810.length
            ? err9810.join('；') + '。'
            : '9810 监管代码、海外仓备案编号（' + whCode + '）及在库/核销件数闭环合规。',
          fixAction: err9810.length
            ? '补齐海关 9810 海外仓备案编号，并拉取海外仓 WMS 入库/销售流水对齐退税核销账册。'
            : '无需调整。',
          impact: err9810.length ? '9810 预退税资质失效 / 稽查补税' : '无风险',
          diffFields: [
            makeField('customs', 'customsCode', '监管方式代码', cu.customsCode),
            makeField('customs', 'overseasWarehouseCode', '海外仓备案号', whCode || '（缺失）'),
            makeField('customs', 'quantity', '报关出口件数', cuQty),
            makeField('settlement', 'overseasSoldQty', '海外仓核销件数', soldQty)
          ]
        });
      } else {
        pushFinding({
          id: 'R15_9810_WAREHOUSE_COMPLIANCE',
          category: '信用证/监管',
          severity: 'pass',
          title: '9810 海外仓专项核查（非 9810 模式免检）',
          description: '当前监管代码为 ' + (cu.customsCode || '0110') + '，不适用 9810 海外仓备案强制项。',
          fixAction: '无需调整。',
          impact: '无风险',
          diffFields: [makeField('customs', 'customsCode', '监管方式代码', cu.customsCode)]
        });
      }

      // R16: 9710 B2B Electronic Order Loop
      if (tradeMode === '9710_B2B') {
        var orderId = str(st.platformOrderNo);
        var orderAmt = num(st.platformOrderAmountForeign, 0);
        var err9710 = [];
        if (str(cu.customsCode) !== '9710') err9710.push('监管方式代码应为 9710（当前 ' + cu.customsCode + '）');
        if (!orderId) err9710.push('缺少 9710 跨境电商 B2B 平台电子订单号');
        if (Math.abs(orderAmt - cuDeclTotal) > 0.5) {
          err9710.push('平台电子订单金额 (' + fmtNum(orderAmt) + ') 与报关申报总价 (' + fmtNum(cuDeclTotal) + ') 差额 ' + fmtNum(orderAmt - cuDeclTotal));
        }

        pushFinding({
          id: 'R16_9710_CODE_AND_ORDER',
          category: '三流合一',
          severity: err9710.length ? 'high' : 'pass',
          title: '9710 跨境 B2B 电子订单信息流闭环',
          description: err9710.length
            ? err9710.join('；') + '。'
            : '9710 电子订单号（' + orderId + '）齐全，且平台成交金额与报关申报总价（' + fmtNum(cuDeclTotal) + '）完全一致。',
          fixAction: err9710.length
            ? '核对跨境电商平台 B2B 订单凭证，确保订单号已推送单一窗口且订单金额与报关总价一致。'
            : '无需调整。',
          impact: err9710.length ? '9710 信息流断裂 / 海关退单' : '无风险',
          diffFields: [
            makeField('customs', 'customsCode', '监管方式代码', cu.customsCode),
            makeField('settlement', 'platformOrderNo', '平台电子订单号', orderId || '（缺失）'),
            makeField('settlement', 'platformOrderAmountForeign', '平台订单金额', orderAmt),
            makeField('customs', 'declaredTotalForeign', '报关申报总价', cuDeclTotal)
          ]
        });
      } else {
        pushFinding({
          id: 'R16_9710_CODE_AND_ORDER',
          category: '三流合一',
          severity: 'pass',
          title: '9710 平台电子订单核查（非 9710 模式免检）',
          description: '当前监管代码为 ' + (cu.customsCode || '0110') + '，不强制要求 9710 平台 B2B 电子订单编号。',
          fixAction: '无需调整。',
          impact: '无风险',
          diffFields: [makeField('customs', 'customsCode', '监管方式代码', cu.customsCode)]
        });
      }

      // Sort by severity: high -> medium -> low -> pass
      findings.sort(function (a, b) {
        return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
      });

      var highCount = 0;
      var mediumCount = 0;
      var lowCount = 0;
      var passedCount = 0;
      var fieldAlerts = {};

      findings.forEach(function (f) {
        if (f.severity === 'high') highCount++;
        else if (f.severity === 'medium') mediumCount++;
        else if (f.severity === 'low') lowCount++;
        else passedCount++;

        if (f.severity !== 'pass' && Array.isArray(f.diffFields)) {
          f.diffFields.forEach(function (df) {
            var key = df.doc + '.' + df.field;
            if (!fieldAlerts[key] || SEVERITY_RANK[f.severity] > SEVERITY_RANK[fieldAlerts[key]]) {
              fieldAlerts[key] = f.severity;
            }
          });
        }
      });

      var score = Math.max(0, Math.min(100, 100 - highCount * 14 - mediumCount * 7 - lowCount * 3));
      var status = (highCount > 0 || score < 60) ? 'reject' : ((mediumCount > 0 || score < 85) ? 'warning' : 'pass');
      var estimatedRebateRmb = vatExcl * rebateRate;

      var headline;
      var actionTip;
      if (status === 'reject') {
        headline = '检出 ' + highCount + ' 项高危阻断问题，强烈建议拦截改单后再申报/交单';
        actionTip = '优先点击上方红色高危项定位冲突字段，完成改单复检至绿色放行后再向海关/银行提交。';
      } else if (status === 'warning') {
        headline = '无高危阻断，但存在 ' + mediumCount + ' 项中危改单提醒，建议核实补齐凭证';
        actionTip = '核对中危提醒涉及的箱单、换汇成本或付款人协议，避免后续退税函调或目的港清关延误。';
      } else {
        headline = '16 项跨单据与三流合一规则全部通过，单证逻辑严密可放行';
        actionTip = '建议一键导出《审单意见书》PDF 归档留痕，作为报关与出口退税备案底稿。';
      }

      var topIssue = findings.find(function (f) { return f.severity !== 'pass'; });
      var bullets = [
        '共完成 ' + findings.length + ' 项确定性勾稽校验：通过 ' + passedCount + ' 项，高危 ' + highCount + ' 项，中危 ' + mediumCount + ' 项，低危 ' + lowCount + ' 项。',
        topIssue
          ? '首要风险项：「' + topIssue.title + '」—— ' + topIssue.description
          : '商业发票、装箱单、提单、报关草单、进项数电票及银行收汇水单全链路字段完全闭环。',
        '财务测算参考：预计可申报出口退税 ¥' + fmtNum(estimatedRebateRmb) + '，换汇成本 ' + (exchangeCost > 0 ? exchangeCost.toFixed(2) : '--') + '，收汇差额率 ' + fmtPct(fundGapRate) + '。'
      ];

      return {
        score: score,
        status: status,
        summary: {
          totalRules: findings.length,
          passedCount: passedCount,
          highCount: highCount,
          mediumCount: mediumCount,
          lowCount: lowCount,
          exchangeCostRmbPerFx: Number(exchangeCost.toFixed(4)),
          estimatedRebateRmb: Number(estimatedRebateRmb.toFixed(2)),
          fundGapForeign: Number(fundGap.toFixed(2)),
          fundGapRate: Number(fundGapRate.toFixed(4))
        },
        findings: findings,
        fieldAlerts: fieldAlerts,
        verdict: {
          headline: headline,
          bullets: bullets,
          actionTip: actionTip
        }
      };
    }

    function autoFixBundle(rawBundle, options) {
      var b = normalizeBundle(rawBundle);
      var watchlist = getPolicyWatchlist(options && options.policyWatchlist);

      // 1. Align quantity to CI quantity
      var qty = Math.max(1, Math.round(num(b.ci.quantity, 1)));
      b.ci.quantity = qty;
      b.pl.quantity = qty;
      b.customs.quantity = qty;
      b.vatInvoice.quantity = qty;

      // 2. Fix CI arithmetic & L/C amount cap
      var unitPrice = num(b.ci.unitPrice, 10);
      var total = Number((qty * unitPrice).toFixed(2));
      b.ci.totalAmount = total;
      b.customs.declaredTotalForeign = total;

      // 3. Align currency & incoterms & B/L freight terms
      b.customs.currency = b.ci.currency || 'USD';
      b.customs.incoterm = b.ci.incoterm || 'FOB';
      var term = normText(b.ci.incoterm);
      if (term === 'CIF' || term === 'DDP') {
        b.bl.freightTerms = 'FREIGHT PREPAID';
        var fr = num(b.customs.freightForeign, 0) > 0 ? num(b.customs.freightForeign, 0) : Number((total * 0.05).toFixed(2));
        var ins = num(b.customs.insuranceForeign, 0);
        b.customs.freightForeign = fr;
        b.customs.fobAmountForeign = Number(Math.max(1, total - fr - ins).toFixed(2));
      } else {
        b.bl.freightTerms = 'FREIGHT COLLECT';
        b.customs.freightForeign = 0;
        b.customs.insuranceForeign = 0;
        b.customs.fobAmountForeign = total;
      }

      // 4. Fix weight & packages & volume
      var netW = Math.max(1, num(b.customs.netWeightKg, num(b.pl.netWeightKg, 100)));
      var grossW = Math.max(netW + 60, num(b.bl.grossWeightKg, num(b.customs.grossWeightKg, netW + 60)));
      b.pl.netWeightKg = netW;
      b.customs.netWeightKg = netW;
      b.pl.grossWeightKg = grossW;
      b.bl.grossWeightKg = grossW;
      b.customs.grossWeightKg = grossW;

      var pkgs = Math.max(1, Math.round(num(b.pl.packages, 10)));
      b.pl.packages = pkgs;
      b.bl.packages = pkgs;
      b.customs.packages = pkgs;
      b.bl.volumeCbm = num(b.pl.volumeCbm, 1);

      // 5. Fix HS code & 2026/2027 rebate cap & VAT invoice name/math
      b.customs.hsCode = b.ci.hsCode || b.customs.hsCode;
      b.vatInvoice.productNameCn = b.customs.productNameCn;
      var prefix4 = str(b.customs.hsCode).slice(0, 4);
      for (var i = 0; i < watchlist.length; i++) {
        if (str(watchlist[i].prefix) === prefix4) {
          var safeCap = Math.min(num(watchlist[i].maxRebateRate2026, 0.13), num(watchlist[i].maxRebateRate2027, 0.13));
          if (num(b.vatInvoice.rebateRate, 0) > safeCap) {
            b.vatInvoice.rebateRate = safeCap;
          }
          break;
        }
      }
      var vatRate = num(b.vatInvoice.taxRate, 0.13);
      var fxRate = num(b.settlement.exchangeRate, 7.2);
      var vatExcl = num(b.vatInvoice.amountExclTaxRmb, 0);
      var targetTotal = vatExcl * (1 + vatRate);
      // Ensure exchange cost stays inside healthy band
      var fob = num(b.customs.fobAmountForeign, total);
      if (fob > 0 && (targetTotal / fob < fxRate * 0.6 || targetTotal / fob > fxRate * 1.05)) {
        vatExcl = Number(((fob * fxRate * 0.78) / (1 + vatRate)).toFixed(2));
        b.vatInvoice.amountExclTaxRmb = vatExcl;
      }
      b.vatInvoice.taxAmountRmb = Number((b.vatInvoice.amountExclTaxRmb * vatRate).toFixed(2));
      b.vatInvoice.totalAmountRmb = Number((b.vatInvoice.amountExclTaxRmb + b.vatInvoice.taxAmountRmb).toFixed(2));

      // 6. Fix three-flow funds & payer
      b.settlement.receivedForeign = total;
      b.settlement.payerName = b.ci.buyerName;

      // 7. Mode-specific fixes
      var mode = str(b.meta.tradeMode);
      if (mode === 'LC_GENERAL') {
        b.customs.customsCode = '0110';
        b.bl.portOfLoading = b.ci.portOfLoading;
        b.bl.portOfDischarge = b.ci.portOfDischarge;
        if (b.settlement.lcLatestShipmentDate && b.bl.shippedOnBoardDate > b.settlement.lcLatestShipmentDate) {
          b.bl.shippedOnBoardDate = b.settlement.lcLatestShipmentDate;
        }
        if (b.settlement.lcExpiryDate && b.ci.invoiceDate > b.settlement.lcExpiryDate) {
          b.ci.invoiceDate = b.settlement.lcExpiryDate;
        }
        if (num(b.settlement.lcAmountForeign, 0) < total) {
          b.settlement.lcAmountForeign = Number((total + 500).toFixed(2));
        }
      } else if (mode === '9710_B2B') {
        b.customs.customsCode = '9710';
        if (!str(b.settlement.platformOrderNo)) {
          b.settlement.platformOrderNo = 'B2B-9710-2026-FIXED';
        }
        b.settlement.platformOrderAmountForeign = total;
      } else if (mode === '9810_OVERSEAS') {
        b.customs.customsCode = '9810';
        if (!str(b.customs.overseasWarehouseCode)) {
          b.customs.overseasWarehouseCode = 'OW-DE-2026008';
        }
        b.settlement.overseasSoldQty = qty;
        b.settlement.overseasStockQty = 0;
      }

      return b;
    }

    return {
      audit: audit,
      autoFixBundle: autoFixBundle,
      FALLBACK_POLICY_WATCHLIST: FALLBACK_POLICY_WATCHLIST
    };
  }
));
