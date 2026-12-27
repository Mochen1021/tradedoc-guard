(function (root, factory) {
  'use strict';

  var api = factory(root);

  if (root) {
    root.TradeDocGuard = root.TradeDocGuard || {};
    root.TradeDocGuard.ExportTools = api;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(
  typeof window !== 'undefined'
    ? window
    : typeof globalThis !== 'undefined'
      ? globalThis
      : this,
  function (root) {
    'use strict';

    var MAX_IMPORT_LENGTH = 10 * 1024 * 1024;
    var MAX_CSV_ROWS = 50000;
    var MAX_NESTING_DEPTH = 40;
    var MAX_OBJECT_NODES = 200000;

    var DOCUMENTS = [
      {
        key: 'ci',
        label: '商业发票（CI）',
        aliases: ['ci', 'invoice', 'commercialInvoice', 'commercial_invoice', '商业发票']
      },
      {
        key: 'pl',
        label: '装箱单（PL）',
        aliases: ['pl', 'packingList', 'packing_list', '装箱单']
      },
      {
        key: 'bl',
        label: '提单（B/L）',
        aliases: ['bl', 'b/l', 'billOfLading', 'bill_of_lading', '提单', '海运提单']
      },
      {
        key: 'customs',
        label: '出口报关单',
        aliases: [
          'customs', 'custom', 'declaration', 'customsDeclaration',
          'customs_declaration', 'exportDeclaration', 'cd', '报关单', '出口报关单'
        ]
      },
      {
        key: 'vat',
        label: '增值税进项发票',
        aliases: [
          'vat', 'vatInvoice', 'vat_invoice', 'inputVat', 'inputInvoice',
          'taxInvoice', '增值税发票', '进项发票', '进项数电票', '数电票'
        ]
      },
      {
        key: 'settlement',
        label: '收汇与结算',
        aliases: [
          'settlement', 'payment', 'collection', 'receipt', 'fxSettlement',
          'bankReceipt', '收汇', '结算', '收汇与结算', '收汇水单'
        ]
      }
    ];

    var FIELD_LABELS = {
      invoiceNo: '发票号码',
      invoiceNumber: '发票号码',
      invoiceDate: '发票日期',
      contractNo: '合同编号',
      orderNo: '订单编号',
      poNo: '采购订单号',
      seller: '卖方',
      sellerName: '卖方名称',
      exporter: '出口商',
      exporterName: '出口商名称',
      buyer: '买方',
      buyerName: '买方名称',
      importer: '进口商',
      supplier: '供应商',
      supplierName: '供应商名称',
      manufacturer: '生产企业',
      shipper: '托运人',
      consignee: '收货人',
      notifyParty: '通知方',
      payer: '付款人',
      payerName: '付款人名称',
      beneficiary: '受益人',
      beneficiaryName: '受益人名称',
      productName: '商品名称',
      goodsName: '货物名称',
      description: '货物描述',
      goodsDescription: '货物描述',
      specification: '规格型号',
      model: '型号',
      hsCode: '海关商品编码',
      quantity: '数量',
      qty: '数量',
      unit: '计量单位',
      unitPrice: '单价',
      amount: '金额',
      totalAmount: '总金额',
      currency: '币种',
      incoterm: '贸易术语',
      incoterms: '贸易术语',
      tradeTerm: '贸易术语',
      tradeMode: '贸易方式',
      paymentTerm: '付款条件',
      paymentTerms: '付款条件',
      paymentMethod: '结算方式',
      freightTerm: '运费条款',
      freightTerms: '运费条款',
      freight: '运费',
      insurance: '保险费',
      packages: '包装件数',
      packageCount: '包装件数',
      packageType: '包装类型',
      cartons: '箱数',
      grossWeight: '毛重',
      grossWeightKg: '毛重（kg）',
      netWeight: '净重',
      netWeightKg: '净重（kg）',
      weightUnit: '重量单位',
      volume: '体积',
      cbm: '体积（m³）',
      marks: '唛头',
      shippingMarks: '唛头',
      blNo: '提单号',
      billOfLadingNo: '提单号',
      vessel: '船名',
      voyage: '航次',
      containerNo: '集装箱号',
      sealNo: '封志号',
      portOfLoading: '装运港',
      loadingPort: '装运港',
      pol: '装运港',
      portOfDischarge: '卸货港',
      dischargePort: '卸货港',
      pod: '卸货港',
      destination: '目的地',
      destinationCountry: '目的国',
      countryOfOrigin: '原产国',
      shipmentDate: '装运日期',
      onBoardDate: '装船日期',
      declarationNo: '报关单号',
      declarationDate: '申报日期',
      exportDate: '出口日期',
      fobAmount: 'FOB 金额',
      taxRate: '税率',
      taxAmount: '税额',
      amountExTax: '不含税金额',
      amountInclTax: '含税金额',
      totalWithTax: '价税合计',
      refundRate: '退税率',
      rebateRate: '退税率',
      exchangeRate: '汇率',
      receivedAmount: '实收金额',
      expectedAmount: '应收金额',
      settlementAmount: '结算金额',
      receivedDate: '收汇日期',
      paymentDate: '付款日期',
      bankFee: '银行手续费',
      bankName: '银行名称',
      lcNo: '信用证号码',
      lcNumber: '信用证号码',
      lcExpiryDate: '信用证有效期',
      thirdPartyPayment: '第三方代付',
      thirdPartyAgreement: '第三方代付协议',
      remarks: '备注'
    };

    var AUDIT_HEADERS = [
      '规则编号（Rule ID）',
      '问题类别（Category）',
      '风险等级（Severity）',
      '问题标题（Title）',
      '问题描述（Issue Description）',
      '潜在影响（Impact）',
      '整改建议（Fix Action）',
      '涉及字段（Involved Fields）'
    ];

    var hasOwn = Object.prototype.hasOwnProperty;

    function own(obj, key) {
      return obj != null && hasOwn.call(obj, key);
    }

    function isObject(value) {
      return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    function isPlainObject(value) {
      if (!isObject(value)) {
        return false;
      }
      var proto = Object.getPrototypeOf(value);
      return proto === null ||
        proto === Object.prototype ||
        (proto.constructor && proto.constructor.name === 'Object');
    }

    function isUnsafeKey(key) {
      return /^(?:__proto__|prototype|constructor)$/i.test(String(key));
    }

    function isPresent(value) {
      return value !== undefined &&
        value !== null &&
        !(typeof value === 'string' && value.trim() === '');
    }

    function first(obj, keys, fallback) {
      if (obj != null) {
        for (var i = 0; i < keys.length; i += 1) {
          if (own(obj, keys[i]) && isPresent(obj[keys[i]])) {
            return obj[keys[i]];
          }
        }
      }
      return fallback;
    }

    function firstAcross(objects, keys, fallback) {
      for (var i = 0; i < objects.length; i += 1) {
        var value = first(objects[i], keys, undefined);
        if (isPresent(value)) {
          return value;
        }
      }
      return fallback;
    }

    function text(value, fallback) {
      if (!isPresent(value)) {
        return fallback === undefined ? '' : fallback;
      }
      if (Array.isArray(value)) {
        return value.map(function (item) {
          return text(item);
        }).filter(Boolean).join('；');
      }
      if (isObject(value)) {
        try {
          return JSON.stringify(value);
        } catch (error) {
          return fallback === undefined ? '' : fallback;
        }
      }
      return String(value);
    }

    function oneLine(value) {
      return text(value)
        .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function escapeHtml(value) {
      return text(value).replace(/[&<>"']/g, function (ch) {
        return {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[ch];
      });
    }

    function normalizeName(value) {
      return String(value || '')
        .trim()
        .toLowerCase()
        .replace(/[\s_\-./（）()]/g, '');
    }

    function documentKey(value) {
      var name = normalizeName(value);
      for (var i = 0; i < DOCUMENTS.length; i += 1) {
        var aliases = DOCUMENTS[i].aliases;
        for (var j = 0; j < aliases.length; j += 1) {
          if (normalizeName(aliases[j]) === name) {
            return DOCUMENTS[i].key;
          }
        }
      }
      if (/^(meta|metadata|基本信息|基础信息)$/.test(name)) {
        return 'meta';
      }
      if (/^(settings|config|参数设置)$/.test(name)) {
        return 'settings';
      }
      return '';
    }

    function cloneValidated(value, depth, state) {
      if (depth > MAX_NESTING_DEPTH) {
        throw new Error('数据嵌套层级过深，请检查文件结构。');
      }

      state.nodes += 1;
      if (state.nodes > MAX_OBJECT_NODES) {
        throw new Error('数据字段过多，请拆分文件后再导入。');
      }

      if (value === null || typeof value === 'string' || typeof value === 'boolean') {
        return value;
      }

      if (typeof value === 'number') {
        if (!Number.isFinite(value)) {
          throw new Error('数据中存在无效数值。');
        }
        return value;
      }

      if (Array.isArray(value)) {
        return value.map(function (item) {
          return cloneValidated(item, depth + 1, state);
        });
      }

      if (!isPlainObject(value)) {
        throw new Error('仅支持标准 JSON 数据结构。');
      }

      var result = {};
      Object.keys(value).forEach(function (key) {
        if (!key.trim() || isUnsafeKey(key) || /[\u0000-\u001f]/.test(key)) {
          throw new Error('数据中存在无效或不安全的字段名称。');
        }
        result[key] = cloneValidated(value[key], depth + 1, state);
      });
      return result;
    }

    function normalizeBundle(input) {
      if (!isPlainObject(input)) {
        throw new Error('单证数据必须是 JSON 对象。');
      }

      var source = cloneValidated(input, 0, { nodes: 0 });

      if (own(source, 'docBundle') || own(source, 'bundle')) {
        var wrapped = own(source, 'docBundle') ? source.docBundle : source.bundle;
        if (!isPlainObject(wrapped)) {
          throw new Error('单证包结构无效，请检查 docBundle 或 bundle 字段。');
        }
        source = wrapped;
      }

      var result = {};
      var recognized = 0;
      var seen = Object.create(null);

      function readSection(key, value, nested) {
        var canonical = documentKey(key);

        if (!canonical) {
          if (!nested) {
            result[key] = value;
          }
          return;
        }

        if (seen[canonical]) {
          throw new Error('单证分区重复：' + key + '。请合并后重试。');
        }
        seen[canonical] = true;

        if (value !== null && !isPlainObject(value)) {
          throw new Error('单证分区“' + key + '”必须是对象。');
        }

        result[canonical] = value || {};
        if (canonical !== 'meta' && canonical !== 'settings') {
          recognized += 1;
        }
      }

      Object.keys(source).forEach(function (key) {
        if (key === 'documents' || key === 'docs') {
          if (!isPlainObject(source[key])) {
            throw new Error('documents / docs 必须是单证对象。');
          }
          var extra = {};
          Object.keys(source[key]).forEach(function (nestedKey) {
            if (documentKey(nestedKey)) {
              readSection(nestedKey, source[key][nestedKey], true);
            } else {
              extra[nestedKey] = source[key][nestedKey];
            }
          });
          if (Object.keys(extra).length) {
            result[key] = extra;
          }
        } else {
          readSection(key, source[key], false);
        }
      });

      if (!recognized) {
        throw new Error('未识别到有效单证，请至少提供 ci、pl、bl、customs、vat、settlement 中的一项。');
      }

      DOCUMENTS.forEach(function (doc) {
        if (!own(result, doc.key)) {
          result[doc.key] = {};
        }
      });

      if (!own(result, 'meta')) {
        result.meta = {};
      }

      return result;
    }

    function parseCsvRows(source, delimiter) {
      var rows = [];
      var row = [];
      var field = '';
      var quoted = false;
      var closedQuote = false;
      var line = 1;
      var rowLine = 1;

      function finishField() {
        row.push(field);
        field = '';
        closedQuote = false;
        if (row.length > 1000) {
          throw new Error('CSV 第 ' + rowLine + ' 行列数过多。');
        }
      }

      function finishRow() {
        finishField();
        if (row.some(function (item) { return item.trim() !== ''; })) {
          rows.push({ cells: row, line: rowLine });
          if (rows.length > MAX_CSV_ROWS) {
            throw new Error('CSV 行数超过限制，请拆分文件后重试。');
          }
        }
        row = [];
      }

      for (var i = 0; i < source.length; i += 1) {
        var ch = source[i];

        if (quoted) {
          if (ch === '"') {
            if (source[i + 1] === '"') {
              field += '"';
              i += 1;
            } else {
              quoted = false;
              closedQuote = true;
            }
          } else {
            if (ch === '\r' || ch === '\n') {
              if (ch === '\r' && source[i + 1] === '\n') {
                i += 1;
              }
              field += '\n';
              line += 1;
            } else {
              field += ch;
            }
          }
          continue;
        }

        if (ch === delimiter) {
          finishField();
        } else if (ch === '\r' || ch === '\n') {
          finishRow();
          if (ch === '\r' && source[i + 1] === '\n') {
            i += 1;
          }
          line += 1;
          rowLine = line;
        } else if (ch === '"') {
          if (field.trim() !== '' || closedQuote) {
            throw new Error('CSV 第 ' + line + ' 行的引号格式不正确。');
          }
          field = '';
          quoted = true;
        } else if (closedQuote) {
          if (!/\s/.test(ch)) {
            throw new Error('CSV 第 ' + line + ' 行的引号后存在无效字符。');
          }
        } else {
          field += ch;
        }
      }

      if (quoted) {
        throw new Error('CSV 第 ' + rowLine + ' 行存在未闭合的引号。');
      }

      if (field.length || row.length || closedQuote) {
        finishRow();
      }

      return rows;
    }

    function csvValue(fieldName, raw) {
      var value = raw.trim();
      var key = normalizeName(fieldName);

      if (!value) {
        return '';
      }

      if (/^(thirdpartypayment|isthirdparty|hasagreement|thirdpartyagreement|islc|isprepaid)$/.test(key)) {
        if (/^(true|yes|是)$/i.test(value)) {
          return true;
        }
        if (/^(false|no|否)$/i.test(value)) {
          return false;
        }
      }

      if (/^(quantity|qty|unitprice|price|amount|totalamount|packages|packagecount|cartons|grossweight|grossweightkg|netweight|netweightkg|volume|cbm|freight|insurance|fobamount|taxrate|taxamount|amountextax|amountincltax|totalwithtax|refundrate|rebaterate|exchangerate|receivedamount|expectedamount|settlementamount|bankfee|invoiceamount|declaredamount|purchaseamount|purchasecost|cost|weight|netamount|grossamount|vatamount|vatrate|totalquantity|totalpackages|totalgrossweight|totalnetweight)$/.test(key)) {
        var numeric = value;
        if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(value)) {
          numeric = value.replace(/,/g, '');
        }

        if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(numeric)) {
          var number = Number(numeric);
          if (Number.isFinite(number) && Math.abs(number) <= Number.MAX_SAFE_INTEGER) {
            return number;
          }
        }
      }

      return value;
    }

    function csvHeaderType(value) {
      var key = normalizeName(value);
      if (/^(doc|document|doctype|单证|单据|单证类型|单据类型)$/.test(key)) {
        return 'doc';
      }
      if (/^(field|fieldname|字段|字段名)$/.test(key)) {
        return 'field';
      }
      if (/^(key|path|键|键名|字段路径)$/.test(key)) {
        return 'key';
      }
      if (/^(value|val|值|字段值)$/.test(key)) {
        return 'value';
      }
      return '';
    }

    function parseCsvBundle(source) {
      var firstLine = source.split(/\r\n|\r|\n/, 1)[0];
      var delimiter = ',';
      if (firstLine.indexOf(',') === -1) {
        if (firstLine.indexOf('\t') !== -1) {
          delimiter = '\t';
        } else if (firstLine.indexOf(';') !== -1) {
          delimiter = ';';
        }
      }

      var rows = parseCsvRows(source, delimiter);
      if (!rows.length) {
        throw new Error('CSV 文件中没有有效数据。');
      }

      var header = rows[0].cells.map(csvHeaderType);
      var docIndex = header.indexOf('doc');
      var fieldIndex = header.indexOf('field');
      var valueIndex = header.indexOf('value');
      var keyIndex = header.indexOf('key');
      var mode;
      var start = 0;

      if (docIndex >= 0 && valueIndex >= 0 && (fieldIndex >= 0 || keyIndex >= 0)) {
        mode = 'rows';
        fieldIndex = fieldIndex >= 0 ? fieldIndex : keyIndex;
        start = 1;
      } else if (docIndex < 0 && valueIndex >= 0 && (keyIndex >= 0 || fieldIndex >= 0)) {
        mode = 'pairs';
        keyIndex = keyIndex >= 0 ? keyIndex : fieldIndex;
        start = 1;
      } else if (docIndex >= 0) {
        mode = 'table';
        start = 1;
      } else if (rows[0].cells.length === 3) {
        mode = 'rows';
        docIndex = 0;
        fieldIndex = 1;
        valueIndex = 2;
      } else if (rows[0].cells.length === 2) {
        mode = 'pairs';
        keyIndex = 0;
        valueIndex = 1;
      } else {
        throw new Error('CSV 请使用 doc,field,value 或 key,value（如 ci.quantity,1200）格式。');
      }

      if (start && mode !== 'table' && rows[0].cells.length !== (mode === 'rows' ? 3 : 2)) {
        throw new Error('CSV 表头包含多余或重复的列。');
      }

      var bundle = {};
      var fieldCount = 0;

      function assign(doc, field, value, line) {
        var canonical = documentKey(doc);
        if (!canonical) {
          throw new Error('CSV 第 ' + line + ' 行包含未知单证类型：' + oneLine(doc) + '。');
        }

        var name = field.trim();
        if (!name || name.length > 200 || /[\u0000-\u001f]/.test(name)) {
          throw new Error('CSV 第 ' + line + ' 行字段名无效。');
        }

        var parts = name.split('.');
        if (parts.length > MAX_NESTING_DEPTH ||
          parts.some(function (part) {
            return !part.trim() || isUnsafeKey(part.trim());
          })) {
          throw new Error('CSV 第 ' + line + ' 行字段路径无效。');
        }

        if (!own(bundle, canonical)) {
          bundle[canonical] = {};
        }

        var target = bundle[canonical];

        for (var p = 0; p < parts.length - 1; p += 1) {
          var part = parts[p].trim();
          if (!own(target, part)) {
            target[part] = {};
          } else if (!isPlainObject(target[part])) {
            throw new Error('CSV 第 ' + line + ' 行字段路径与已有值冲突。');
          }
          target = target[part];
        }

        var last = parts[parts.length - 1].trim();
        if (own(target, last)) {
          throw new Error('CSV 第 ' + line + ' 行存在重复字段：' + canonical + '.' + name + '。');
        }

        target[last] = csvValue(last, value);
        fieldCount += 1;
      }

      for (var i = start; i < rows.length; i += 1) {
        var cells = rows[i].cells;
        var line = rows[i].line;
        var expectedColumns = mode === 'table'
          ? rows[0].cells.length
          : mode === 'rows' ? 3 : 2;

        if (cells.length !== expectedColumns) {
          throw new Error('CSV 第 ' + line + ' 行列数不正确，包含逗号的值请使用双引号包裹。');
        }

        if (mode === 'rows') {
          assign(cells[docIndex], cells[fieldIndex], cells[valueIndex], line);
        } else if (mode === 'pairs') {
          var path = cells[keyIndex].trim();
          var separator = path.indexOf('.');
          if (separator <= 0 || separator === path.length - 1) {
            throw new Error('CSV 第 ' + line + ' 行请使用“单证.字段”形式，例如 ci.quantity。');
          }
          assign(path.slice(0, separator), path.slice(separator + 1), cells[valueIndex], line);
        } else {
          for (var c = 0; c < cells.length; c += 1) {
            if (c !== docIndex && cells[c].trim() !== '') {
              assign(cells[docIndex], rows[0].cells[c], cells[c], line);
            }
          }
        }
      }

      if (!fieldCount) {
        throw new Error('CSV 文件仅包含表头或空数据。');
      }

      return normalizeBundle(bundle);
    }

    function parseImportedFileText(fileText, filename) {
      try {
        if (typeof fileText !== 'string') {
          throw new Error('未读取到有效的文本文件。');
        }

        if (fileText.length > MAX_IMPORT_LENGTH) {
          throw new Error('导入文件过大，请将文本大小控制在 10 MB 以内。');
        }

        var source = fileText.replace(/^\uFEFF/, '');
        if (!source.trim()) {
          throw new Error('导入文件为空。');
        }

        var name = typeof filename === 'string' ? filename.trim() : '';
        var extension = name.match(/\.([^.\\/]+)$/);
        var type = extension ? extension[1].toLowerCase() : '';

        if (!type && !name) {
          type = /^[\s]*[\[{]/.test(source) ? 'json' : 'csv';
        }

        var bundle;
        if (type === 'json') {
          var parsed;
          try {
            parsed = JSON.parse(source);
          } catch (error) {
            throw new Error('JSON 格式错误，请检查引号、逗号及括号是否完整。');
          }
          bundle = normalizeBundle(parsed);
        } else if (type === 'csv') {
          bundle = parseCsvBundle(source);
        } else {
          throw new Error('不支持该文件格式，请选择 .json 或 .csv 文件。');
        }

        return { ok: true, bundle: bundle };
      } catch (error) {
        return {
          ok: false,
          error: error && error.message ? error.message : '导入失败，请检查文件内容。'
        };
      }
    }

    function downloadText(content, filename, mimeType) {
      var doc = root && root.document;
      var urlApi = root && (root.URL || root.webkitURL);
      var BlobClass = root && root.Blob;

      if (!doc || typeof doc.createElement !== 'function' ||
        !urlApi || typeof urlApi.createObjectURL !== 'function' ||
        typeof BlobClass !== 'function') {
        return {
          downloaded: false,
          filename: filename,
          mimeType: mimeType,
          content: content
        };
      }

      var blob = new BlobClass([content], { type: mimeType });
      var url = urlApi.createObjectURL(blob);
      var link = doc.createElement('a');

      try {
        link.href = url;
        link.download = filename;
        link.style.display = 'none';
        link.rel = 'noopener';
        var parent = doc.body || doc.documentElement;
        parent.appendChild(link);
        link.click();
      } finally {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }

        if (typeof urlApi.revokeObjectURL === 'function') {
          var release = function () {
            urlApi.revokeObjectURL(url);
          };
          if (typeof root.setTimeout === 'function') {
            root.setTimeout(release, 1000);
          } else {
            release();
          }
        }
      }

      return { downloaded: true, filename: filename, mimeType: mimeType };
    }

    function exportSampleJson(docBundle) {
      var clean = normalizeBundle(docBundle);
      var content = JSON.stringify(clean, null, 2) + '\n';
      return downloadText(content, 'TradeDoc_Bundle.json', 'application/json;charset=utf-8');
    }

    function getSection(bundle, key) {
      if (!isObject(bundle)) {
        return {};
      }
      var sources = [bundle, bundle.documents, bundle.docs];

      for (var i = 0; i < sources.length; i += 1) {
        var source = sources[i];
        if (!isObject(source)) {
          continue;
        }
        if (isObject(source[key])) {
          return source[key];
        }
        var keys = Object.keys(source);
        for (var j = 0; j < keys.length; j += 1) {
          if (documentKey(keys[j]) === key && isObject(source[keys[j]])) {
            return source[keys[j]];
          }
        }
      }
      return {};
    }

    function normalizeSeverity(value) {
      var raw = oneLine(value);
      var level = raw.toLowerCase().replace(/[\s_-]/g, '');

      if (/^(critical|high|highrisk|error|danger|fatal|block|blocked|red|严重|高危|高风险|致命|拦截|高|3)$/.test(level)) {
        return 'high';
      }
      if (/^(medium|mid|moderate|warning|warn|mediumrisk|orange|yellow|中危|中风险|中等|警告|中|2)$/.test(level)) {
        return 'medium';
      }
      if (/^(low|lowrisk|minor|info|notice|blue|低危|低风险|提示|低|1)$/.test(level)) {
        return 'low';
      }
      return 'unknown';
    }

    function severityLabel(level, original) {
      return {
        high: '高危',
        medium: '中危',
        low: '低危',
        unknown: oneLine(original) || '待核定'
      }[level] || '待核定';
    }

    function isPassFinding(item) {
      if (!isObject(item)) {
        return false;
      }

      var status = first(item, ['status', 'result', 'outcome', 'state'], '');
      var normalized = oneLine(status).toLowerCase().replace(/[\s_-]/g, '');

      if (item.pass === false || item.passed === false ||
        item.ok === false || status === false || item.isPass === false) {
        return false;
      }

      if (/^(fail|failed|failure|warning|warn|error|risk|nonpass|notpassed|不通过|未通过|异常|不一致|待整改)$/.test(normalized)) {
        return false;
      }

      if (item.pass === true || item.passed === true ||
        item.ok === true || item.isPass === true || status === true) {
        return true;
      }

      if (/^(pass|passed|success|ok|compliant|normal|valid|skip|skipped|na|notapplicable|通过|已通过|合规|正常|一致|跳过|不适用|无需检查)$/.test(normalized)) {
        return true;
      }

      var severity = oneLine(first(item, ['severity', 'level', 'riskLevel'], '')).toLowerCase();
      return /^(pass|passed|success|ok|none|通过|正常|无风险)$/.test(severity);
    }

    function formatFields(value) {
      if (Array.isArray(value)) {
        return value.map(formatFields).filter(Boolean).join('；');
      }

      if (isObject(value)) {
        var path = first(value, ['path', 'fieldPath', 'key'], '');
        var field = first(value, ['field', 'fieldName', 'name'], '');
        var doc = first(value, ['doc', 'document', 'docType'], '');
        var label = first(value, ['label', 'title'], '');
        var base = path || (doc && field ? text(doc) + '.' + text(field) : field || label);

        if (base) {
          var actual = first(value, ['value', 'actual', 'actualValue'], undefined);
          return text(base) + (isPresent(actual) ? ' = ' + text(actual) : '');
        }

        return Object.keys(value).map(function (key) {
          return key + ': ' + text(value[key]);
        }).join('；');
      }

      return text(value);
    }

    function getFindingList(auditResult) {
      if (Array.isArray(auditResult)) {
        return auditResult;
      }

      var audit = isObject(auditResult) ? auditResult : {};
      var keys = ['findings', 'issues', 'results', 'ruleResults', 'problems', 'checks', 'details', 'risks'];

      for (var i = 0; i < keys.length; i += 1) {
        if (Array.isArray(audit[keys[i]])) {
          return audit[keys[i]];
        }
      }
      return [];
    }

    function normalizeFindings(auditResult) {
      return getFindingList(auditResult)
        .filter(function (item) {
          return isPresent(item) && !isPassFinding(item);
        })
        .map(function (item, index) {
          var raw = isObject(item) ? item : { description: item };
          var rule = isObject(raw.rule) ? raw.rule : {};
          var sources = [raw, rule];
          var originalSeverity = firstAcross(
            sources,
            ['severity', 'level', 'riskLevel', 'risk', 'priority'],
            ''
          );
          var level = normalizeSeverity(originalSeverity);
          var description = text(firstAcross(
            sources,
            ['description', 'message', 'issueDescription', 'detail', 'details', 'issue', 'reason', 'evidence'],
            ''
          ));

          var actual = first(raw, ['actual', 'actualValue'], undefined);
          var expected = first(raw, ['expected', 'expectedValue'], undefined);
          var values = [];

          if (isPresent(actual)) {
            values.push('实际值：' + text(actual));
          }
          if (isPresent(expected)) {
            values.push('预期值：' + text(expected));
          }
          if (values.length) {
            description += (description ? '\n' : '') + values.join('；');
          }

          var fields = firstAcross(
            sources,
            ['diffFields', 'fields', 'involvedFields', 'relatedFields', 'affectedFields', 'fieldPaths', 'field', 'paths'],
            []
          );
          if (Array.isArray(fields)) {
            fields = fields.map(function (f) {
              if (f && typeof f === 'object') {
                return (f.label || (f.doc + '.' + f.field)) + (f.value !== undefined && f.value !== '' ? '(' + f.value + ')' : '');
              }
              return f;
            });
          }

          return {
            id: text(firstAcross(sources, ['ruleId', 'id', 'ruleCode', 'code', 'ruleNo'], 'ISSUE-' + (index + 1))),
            category: text(firstAcross(sources, ['category', 'group', 'module', 'type', 'domain'], '综合校验')),
            severity: level,
            severityText: severityLabel(level, originalSeverity),
            title: text(firstAcross(sources, ['title', 'name', 'ruleName', 'issueTitle'], '待核查事项')),
            description: description,
            impact: text(firstAcross(sources, ['impact', 'consequence', 'riskImpact', 'effect', 'riskDescription'], '')),
            fix: text(firstAcross(
              sources,
              ['fixAction', 'fix', 'suggestion', 'recommendation', 'action', 'solution', 'advice', 'remedy'],
              ''
            )),
            fields: formatFields(fields),
            docs: text(firstAcross(sources, ['docs', 'documents', 'involvedDocs', 'doc', 'docType'], '')),
            raw: raw
          };
        });
    }

    function auditRows(findings) {
      return [AUDIT_HEADERS.slice()].concat(findings.map(function (finding) {
        return [
          finding.id,
          finding.category,
          finding.severityText,
          finding.title,
          finding.description,
          finding.impact,
          finding.fix,
          finding.fields
        ];
      }));
    }

    function snapshotRows(bundle) {
      var rows = [['单证类型', '字段路径', '字段名称', '字段值']];

      DOCUMENTS.forEach(function (doc) {
        var section = getSection(bundle, doc.key);
        var start = rows.length;
        var visited = [];

        function visit(value, path, fieldName, depth) {
          if (depth > MAX_NESTING_DEPTH) {
            throw new Error('单证字段嵌套过深，无法生成快照。');
          }

          if (isObject(value) || Array.isArray(value)) {
            if (visited.indexOf(value) !== -1) {
              throw new Error('单证数据中存在循环引用。');
            }
            visited.push(value);

            var keys = Object.keys(value);
            if (!keys.length && path !== doc.key) {
              rows.push([
                doc.label,
                path,
                own(FIELD_LABELS, fieldName) ? FIELD_LABELS[fieldName] : fieldName,
                Array.isArray(value) ? '[]' : '{}'
              ]);
            }

            keys.forEach(function (key) {
              var childPath = Array.isArray(value)
                ? path + '[' + key + ']'
                : path + '.' + key;
              visit(value[key], childPath, Array.isArray(value) ? fieldName : key, depth + 1);
            });

            visited.pop();
            return;
          }

          var cellValue = value === null || value === undefined ? '' : value;
          if (typeof cellValue !== 'number' && typeof cellValue !== 'boolean') {
            cellValue = text(cellValue);
          }

          rows.push([
            doc.label,
            path,
            own(FIELD_LABELS, fieldName) ? FIELD_LABELS[fieldName] : fieldName,
            cellValue
          ]);
        }

        visit(section, doc.key, doc.key, 0);

        if (rows.length === start) {
          rows.push([doc.label, doc.key, '未提供字段', '']);
        }
      });

      return rows;
    }

    function csvCell(value) {
      var str = text(value).replace(/\u0000/g, '');
      if (/^[\s\uFEFF]*[=+\-@]/.test(str) || /^[\t\r\n]/.test(str)) {
        str = "'" + str;
      }
      return '"' + str.replace(/"/g, '""') + '"';
    }

    function downloadAuditCsv(rows) {
      var csv = '\uFEFF' + rows.map(function (row) {
        return row.map(csvCell).join(',');
      }).join('\r\n') + '\r\n';

      return downloadText(csv, 'TradeDoc_Audit_Report.csv', 'text/csv;charset=utf-8');
    }

    function createSheet(xlsx, rows, widths) {
      var sheet = xlsx.utils.aoa_to_sheet(rows);

      sheet['!cols'] = widths.map(function (width) {
        return { wch: width };
      });

      if (sheet['!ref']) {
        sheet['!autofilter'] = { ref: sheet['!ref'] };
      }

      return sheet;
    }

    function exportAuditExcel(docBundle, auditResult) {
      var findings = normalizeFindings(auditResult);
      var rows = auditRows(findings);
      var xlsx = root && root.XLSX;

      if (!xlsx || !xlsx.utils ||
        typeof xlsx.utils.book_new !== 'function' ||
        typeof xlsx.utils.aoa_to_sheet !== 'function' ||
        typeof xlsx.utils.book_append_sheet !== 'function' ||
        typeof xlsx.writeFile !== 'function') {
        return downloadAuditCsv(rows);
      }

      var workbook = xlsx.utils.book_new();
      var issuesSheet = createSheet(xlsx, rows, [20, 24, 18, 36, 68, 48, 68, 50]);
      var snapshotSheet = createSheet(xlsx, snapshotRows(docBundle), [28, 44, 28, 58]);

      xlsx.utils.book_append_sheet(workbook, issuesSheet, '单证预审问题清单');
      xlsx.utils.book_append_sheet(workbook, snapshotSheet, '单证核心字段快照');

      var filename = 'TradeDoc_Audit_Report.xlsx';
      xlsx.writeFile(workbook, filename, { bookType: 'xlsx', compression: true });

      return { downloaded: true, filename: filename };
    }

    function asNumber(value) {
      if (typeof value === 'number') {
        return Number.isFinite(value) ? value : null;
      }
      if (typeof value !== 'string' || !value.trim()) {
        return null;
      }
      var normalized = value.trim().replace(/,/g, '').replace(/[%％]$/, '');
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalized)) {
        return null;
      }
      var number = Number(normalized);
      return Number.isFinite(number) ? number : null;
    }

    function unwrapMetric(value) {
      if (isObject(value)) {
        return first(value, ['displayValue', 'formatted', 'value', 'amount', 'rate'], undefined);
      }
      return value;
    }

    function formatNumber(value, decimals) {
      return value.toLocaleString('zh-CN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    }

    function metricDisplay(value, type) {
      value = unwrapMetric(value);
      if (!isPresent(value)) {
        return '—';
      }

      var number = asNumber(value);
      if (number === null) {
        return text(value, '—');
      }

      if (type === 'percent') {
        var explicitPercent = typeof value === 'string' && /[%％]\s*$/.test(value);
        var rate = !explicitPercent && Math.abs(number) <= 1 ? number * 100 : number;
        return formatNumber(rate, 2) + '%';
      }

      if (type === 'money') {
        return '¥' + formatNumber(number, 2);
      }

      if (type === 'cost') {
        return formatNumber(number, 4);
      }

      return formatNumber(number, 2);
    }

    function getAuditData(bundle, auditResult, findings) {
      var audit = isObject(auditResult) ? auditResult : {};
      var summary = isObject(audit.summary) ? audit.summary : {};
      var metrics = [
        audit.kpis, audit.kpi, audit.metrics, audit.calculations,
        audit.financials, audit.financialMetrics, audit.indicators,
        summary.kpis, summary.metrics, summary, audit
      ].filter(isObject);

      var counts = { high: 0, medium: 0, low: 0, unknown: 0 };

      findings.forEach(function (finding) {
        counts[finding.severity] += 1;
      });

      if (!findings.length && !getFindingList(auditResult).length) {
        var countSources = [
          audit.counts, audit.severityCounts, audit.riskCounts,
          summary.counts, summary.severityCounts, summary.riskCounts, summary, audit
        ];

        ['high', 'medium', 'low'].forEach(function (key) {
          var keys = [key, key + 'Count', key + 'Risk', key + 'RiskCount'];
          if (key === 'medium') {
            keys.push('mid', 'midCount');
          }
          var value = asNumber(firstAcross(countSources, keys, undefined));
          if (value !== null && value >= 0) {
            counts[key] = Math.floor(value);
          }
        });
      }

      var scoreNumber = asNumber(unwrapMetric(firstAcross(
        [summary, audit].concat(metrics),
        ['score', 'complianceScore', 'auditScore', 'totalScore'],
        undefined
      )));

      if (scoreNumber !== null) {
        scoreNumber = Math.max(0, Math.min(100, scoreNumber));
      }

      var statusRaw = oneLine(firstAcross(
        [summary, audit],
        ['recommendation', 'conclusion', 'status', 'decision', 'verdict', 'statusText', 'result'],
        ''
      )).toLowerCase();

      var status;
      if (counts.high > 0 ||
        /拦截|禁止放行|拒绝放行|暂缓放行|block|reject|critical|stop/.test(statusRaw)) {
        status = 'block';
      } else if (/限期改单|整改|修改|待复核|不通过|未通过|amend|review|warning|revise|fail/.test(statusRaw)) {
        status = 'amend';
      } else if (counts.medium > 0 || counts.unknown > 0) {
        status = 'amend';
      } else if (/放行建议|建议放行|通过|release|approve|pass/.test(statusRaw)) {
        status = 'release';
      } else if (scoreNumber !== null && scoreNumber < 60) {
        status = 'block';
      } else if (counts.low > 0 || (scoreNumber !== null && scoreNumber < 90)) {
        status = 'amend';
      } else if (scoreNumber !== null || getFindingList(auditResult).length > 0) {
        status = 'release';
      } else {
        status = 'amend';
      }

      var meta = getSection(bundle, 'meta');
      var ci = getSection(bundle, 'ci');
      var customs = getSection(bundle, 'customs');
      var settlement = getSection(bundle, 'settlement');

      var tradeMode = firstAcross(
        [audit, summary, meta, bundle, customs, ci, settlement],
        ['tradeMode', 'tradeType', 'businessMode', 'mode', 'tradeMethod'],
        '未指定贸易方式'
      );

      var modeMap = {
        general: '一般贸易',
        generaltrade: '一般贸易',
        processing: '加工贸易',
        processingtrade: '加工贸易',
        crossborder: '跨境电商',
        lc: '信用证结算',
        tt: '电汇结算'
      };
      var modeKey = normalizeName(tradeMode);

      var difference = firstAcross(metrics, [
        'settlementDiffRate', 'paymentDiffRate', 'receiptDiffRate',
        'collectionDiffRate', 'fxDiffRate', 'settlementGapRate',
        'receivedDiffRate', 'remittanceDiffRate', 'paymentGapRate',
        'settlementDifferenceRate', 'receiptDifferenceRate', 'diffRate',
        'collectionGapRate', 'fxGapRate', 'fundGapRate'
      ], undefined);

      var explicitPercent = firstAcross(metrics, [
        'settlementDiffPct', 'paymentDiffPct', 'receiptDiffPct',
        'settlementDiffPercent', 'collectionDiffPercent'
      ], undefined);

      if (!isPresent(difference) && isPresent(explicitPercent)) {
        var percentValue = unwrapMetric(explicitPercent);
        difference = asNumber(percentValue) === null
          ? percentValue
          : String(asNumber(percentValue)) + '%';
      }

      return {
        counts: counts,
        status: status,
        statusText: {
          release: '放行建议',
          amend: '限期改单',
          block: '拦截整改'
        }[status],
        score: scoreNumber === null
          ? '—'
          : String(Math.round(scoreNumber * 10) / 10),
        tradeMode: own(modeMap, modeKey) ? modeMap[modeKey] : text(tradeMode),
        exchangeCost: metricDisplay(firstAcross(metrics, [
          'exchangeCost', 'fxCost', 'costOfExchange', 'exchangeRateCost',
          'exportExchangeCost', 'foreignExchangeCost', 'costPerUsd',
          'fxCostPerUsd', 'exchangeCostRmbPerUsd', 'exchangeCostRmbPerFx'
        ], undefined), 'cost'),
        taxRefund: metricDisplay(firstAcross(metrics, [
          'estimatedTaxRefund', 'expectedTaxRefund', 'estimatedRefund',
          'taxRefund', 'refundAmount', 'exportTaxRefund',
          'estimatedRebate', 'expectedRefund', 'estimatedTaxRebate',
          'taxRebate', 'rebateAmount', 'estimatedRefundAmount',
          'estimatedTaxRefundCny', 'expectedTaxRebate', 'estimatedRebateRmb'
        ], undefined), 'money'),
        differenceRate: metricDisplay(difference, 'percent'),
        invoiceNo: text(firstAcross([ci, meta, bundle], ['invoiceNo', 'invoiceNumber', 'ciNo'], '—')),
        contractNo: text(firstAcross([ci, meta, bundle], ['contractNo', 'contractNumber', 'orderNo'], '—')),
        exporter: text(firstAcross([ci, customs, meta], ['seller', 'sellerName', 'exporter', 'exporterName', 'companyName'], '—')),
        buyer: text(firstAcross([ci, customs, meta], ['buyer', 'buyerName', 'importer', 'importerName'], '—'))
      };
    }

    function pad(value) {
      return String(value).padStart(2, '0');
    }

    function dateParts(date) {
      return {
        date: date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()),
        time: pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
      };
    }

    function reportIdentity(auditResult, bundle) {
      var audit = isObject(auditResult) ? auditResult : {};
      var meta = getSection(bundle, 'meta');

      var timestamp = firstAcross(
        [audit, audit.summary],
        ['timestamp', 'generatedAt', 'auditedAt', 'auditTime', 'createdAt'],
        undefined
      );

      var date;
      if (typeof timestamp === 'number' && Math.abs(timestamp) < 100000000000) {
        date = new Date(timestamp * 1000);
      } else if (isPresent(timestamp)) {
        date = new Date(timestamp);
      } else {
        date = new Date();
      }

      if (!Number.isFinite(date.getTime())) {
        date = new Date();
      }

      var parts = dateParts(date);
      var fallback = 'TDG-' + parts.date.replace(/-/g, '') + '-' +
        parts.time.replace(/:/g, '') + '-' + String(date.getMilliseconds()).padStart(3, '0');

      return {
        number: text(firstAcross([audit, audit.summary, meta], ['reportNo', 'reportNumber', 'auditNo', 'reportId'], fallback)),
        timestamp: parts.date + ' ' + parts.time
      };
    }

    function reportStyles() {
      return [
        '<style>',
        '.tdg-audit-report{--tdg-ink:#172b40;--tdg-muted:#52677b;--tdg-line:#d7e0e8;',
        'box-sizing:border-box;background:#fff;color:var(--tdg-ink);max-width:1120px;margin:0 auto;',
        'padding:36px 40px;font:14px/1.65 "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",Arial,sans-serif;',
        'overflow-wrap:anywhere;word-break:normal;text-align:left;}',
        '.tdg-audit-report *{box-sizing:border-box;}',
        '.tdg-audit-report h1,.tdg-audit-report h2,.tdg-audit-report p{margin:0;}',
        '.tdg-audit-report .tdg-head{border-top:5px solid #183b59;border-bottom:1px solid var(--tdg-line);padding:18px 0;}',
        '.tdg-audit-report .tdg-brand{font:700 11px/1.5 Arial,sans-serif;letter-spacing:2px;color:#49667e;}',
        '.tdg-audit-report h1{font-size:25px;line-height:1.5;text-align:center;letter-spacing:1px;margin:12px 0 18px;}',
        '.tdg-audit-report .tdg-meta{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 16px;font-size:12px;color:var(--tdg-muted);}',
        '.tdg-audit-report .tdg-mode{border:1px solid #a5bdce;border-radius:4px;background:#edf4f8;padding:3px 10px;color:#174a6a;font-weight:700;}',
        '.tdg-audit-report .tdg-overview{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:20px 0;border-bottom:1px solid var(--tdg-line);}',
        '.tdg-audit-report .tdg-score{min-width:110px;}',
        '.tdg-audit-report .tdg-score strong{display:inline-block;font:700 38px/1.15 Arial,sans-serif;color:#163b58;}',
        '.tdg-audit-report .tdg-score small{font-size:13px;color:var(--tdg-muted);}',
        '.tdg-audit-report .tdg-label{display:block;font-size:12px;color:var(--tdg-muted);margin-bottom:5px;}',
        '.tdg-audit-report .tdg-parties{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;font-size:12px;}',
        '.tdg-audit-report .tdg-parties b{font-weight:600;color:#354d62;}',
        '.tdg-audit-report .tdg-stamp{display:inline-block;flex-shrink:0;border:3px double currentColor;border-radius:5px;padding:8px 13px;font-size:20px;font-weight:800;letter-spacing:2px;white-space:nowrap;}',
        '.tdg-audit-report .tdg-release{color:#176b4b;}',
        '.tdg-audit-report .tdg-amend{color:#996005;}',
        '.tdg-audit-report .tdg-block{color:#b22c35;}',
        '.tdg-audit-report h2{font-size:16px;font-weight:700;border-left:4px solid #2d5976;padding-left:10px;margin:22px 0 12px;line-height:1.4;}',
        '.tdg-audit-report .tdg-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;}',
        '.tdg-audit-report .tdg-kpi{border:1px solid var(--tdg-line);border-radius:4px;padding:12px 14px;background:#f8fafc;min-width:0;}',
        '.tdg-audit-report .tdg-kpi strong{display:block;font-size:21px;line-height:1.4;font-variant-numeric:tabular-nums;}',
        '.tdg-audit-report .tdg-high{color:#af2733;}',
        '.tdg-audit-report .tdg-medium{color:#945d06;}',
        '.tdg-audit-report .tdg-low{color:#245c91;}',
        '.tdg-audit-report .tdg-unknown{color:#566477;}',
        '.tdg-audit-report .tdg-note{font-size:12px;color:var(--tdg-muted);margin:9px 0;}',
        '.tdg-audit-report table{width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0;font-size:12px;line-height:1.55;color:var(--tdg-ink);}',
        '.tdg-audit-report th,.tdg-audit-report td{border:1px solid #cbd6df;padding:8px 7px;text-align:left;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere;}',
        '.tdg-audit-report th{background:#eaf0f5;color:#193a51;font-weight:700;vertical-align:middle;}',
        '.tdg-audit-report tbody tr:nth-child(even){background:#f8fafc;}',
        '.tdg-audit-report .tdg-rule{font-family:Consolas,monospace;font-size:11px;font-weight:700;}',
        '.tdg-audit-report .tdg-detail{display:block;margin-top:5px;color:#52677b;font-size:11px;}',
        '.tdg-audit-report .tdg-level{font-weight:700;}',
        '.tdg-audit-report .tdg-empty{text-align:center;padding:22px 8px;color:#52677b;}',
        '.tdg-audit-report .tdg-conclusion{border:1px solid var(--tdg-line);padding:13px 15px;margin-top:18px;background:#f8fafc;font-size:13px;}',
        '.tdg-audit-report .tdg-signatures{display:flex;justify-content:space-between;flex-wrap:wrap;gap:20px;margin:28px 0 18px;font-size:13px;}',
        '.tdg-audit-report footer{border-top:1px solid #b7c6d4;padding-top:12px;font-size:11px;color:#52677b;}',
        '.tdg-audit-report footer p+p{margin-top:4px;}',
        '@media screen and (max-width:720px){',
        '.tdg-audit-report{padding:20px 14px;}',
        '.tdg-audit-report h1{font-size:21px;}',
        '.tdg-audit-report .tdg-overview{flex-wrap:wrap;}',
        '.tdg-audit-report .tdg-parties{order:3;flex-basis:100%;grid-template-columns:1fr;}',
        '.tdg-audit-report .tdg-kpis{grid-template-columns:repeat(2,minmax(0,1fr));}',
        '.tdg-audit-report .tdg-table-wrap{overflow-x:auto;}',
        '.tdg-audit-report table{min-width:760px;}',
        '}',
        '@media print{',
        '@page{size:A4 portrait;margin:14mm 12mm;}',
        '.tdg-audit-report{max-width:none;width:100%;padding:0;margin:0;font-size:10pt;overflow:visible;',
        '-webkit-print-color-adjust:exact;print-color-adjust:exact;}',
        '.tdg-audit-report h1{font-size:18pt;}',
        '.tdg-audit-report h2{font-size:12pt;break-after:avoid;page-break-after:avoid;}',
        '.tdg-audit-report .tdg-head,.tdg-audit-report .tdg-overview,.tdg-audit-report .tdg-kpi,',
        '.tdg-audit-report .tdg-conclusion,.tdg-audit-report .tdg-signatures,.tdg-audit-report footer{break-inside:avoid;page-break-inside:avoid;}',
        '.tdg-audit-report .tdg-table-wrap{overflow:visible;}',
        '.tdg-audit-report table{font-size:8pt;min-width:0;}',
        '.tdg-audit-report th,.tdg-audit-report td{padding:5px 4px;}',
        '.tdg-audit-report thead{display:table-header-group;}',
        '.tdg-audit-report tr{break-inside:avoid;page-break-inside:avoid;}',
        '.tdg-audit-report .tdg-rule,.tdg-audit-report .tdg-detail{font-size:7.5pt;}',
        '.tdg-audit-report .tdg-score strong{font-size:28pt;}',
        '.tdg-audit-report .tdg-kpi strong{font-size:15pt;}',
        '.tdg-audit-report .tdg-stamp{font-size:15pt;}',
        '.tdg-audit-report .tdg-parties,.tdg-audit-report .tdg-meta{font-size:8.5pt;}',
        '}',
        '</style>'
      ].join('');
    }

    function buildAuditReportHtml(docBundle, auditResult) {
      var bundle = isObject(docBundle) ? docBundle : {};
      var findings = normalizeFindings(auditResult);
      var data = getAuditData(bundle, auditResult, findings);
      var identity = reportIdentity(auditResult, bundle);
      var e = escapeHtml;

      var conclusions = {
        release: '现有预审结果未显示需要拦截的重大异常。建议在复核正本单据、交易真实性及最新监管要求后，按内部授权流程办理放行。',
        amend: '建议在提交、交单或结算前完成相关字段核实及必要的单证更正，并对更正后的全套资料重新进行一致性复核。',
        block: '建议暂停相关单证提交、交单或结算流程。请优先核实高风险事项，取得有效更正文件及必要证明，经复审确认后再行办理。'
      };

      function kpi(label, value, className) {
        return '<div class="tdg-kpi"><span class="tdg-label">' + e(label) +
          '</span><strong class="' + e(className || '') + '">' + e(value) + '</strong></div>';
      }

      function party(label, value) {
        return '<div><b>' + e(label) + '：</b>' + e(value) + '</div>';
      }

      var issueHtml = findings.map(function (finding, index) {
        return [
          '<tr>',
          '<td><span class="tdg-rule">', e(finding.id), '</span>',
          '<span class="tdg-detail">', e(finding.category), '</span></td>',
          '<td><span class="tdg-level tdg-', e(finding.severity), '">',
          e(finding.severityText), '</span></td>',
          '<td><strong>', e((index + 1) + '. ' + finding.title), '</strong>',
          finding.description ? '<span class="tdg-detail">' + e(finding.description) + '</span>' : '',
          '</td>',
          '<td>', e(finding.impact || '—'), '</td>',
          '<td>', e(finding.fix || '请核实原始单据及相关业务记录后确认整改措施。'), '</td>',
          '<td>', e(finding.fields || '—'), '</td>',
          '</tr>'
        ].join('');
      }).join('');

      if (!issueHtml) {
        var hasCounts = data.counts.high + data.counts.medium + data.counts.low > 0;
        var emptyText = hasCounts
          ? '已提供风险汇总，但未提供逐项问题明细，请补充完整预审结果。'
          : getFindingList(auditResult).length || data.score !== '—'
            ? '本次预审结果中未列出未通过事项。'
            : '尚未取得有效的预审明细，请完成规则校验后再出具正式意见。';
        issueHtml = '<tr><td colspan="6" class="tdg-empty">' + e(emptyText) + '</td></tr>';
      }

      return [
        '<article class="tdg-audit-report" lang="zh-CN" aria-label="外贸单证与三流合一预审意见书">',
        reportStyles(),
        '<header class="tdg-head">',
        '<div class="tdg-brand">TRADE DOCUMENT GUARD · PRE-AUDIT REPORT</div>',
        '<h1>外贸单证与三流合一预审意见书</h1>',
        '<div class="tdg-meta">',
        '<span>报告编号：', e(identity.number), '</span>',
        '<span>生成时间：', e(identity.timestamp), '（本地时间）</span>',
        '<span class="tdg-mode">', e(data.tradeMode), '</span>',
        '</div></header>',
        '<section class="tdg-overview" aria-label="预审结论">',
        '<div class="tdg-score"><span class="tdg-label">综合合规评分</span>',
        '<strong>', e(data.score), '</strong><small> / 100</small></div>',
        '<div class="tdg-parties">',
        party('出口方', data.exporter),
        party('境外买方', data.buyer),
        party('商业发票号', data.invoiceNo),
        party('合同编号', data.contractNo),
        '</div>',
        '<div class="tdg-stamp tdg-', e(data.status), '">', e(data.statusText), '</div>',
        '</section>',
        '<section><h2>一、核心风险与财务指标</h2>',
        '<div class="tdg-kpis">',
        kpi('高危事项', data.counts.high + ' 项', 'tdg-high'),
        kpi('中危事项', data.counts.medium + ' 项', 'tdg-medium'),
        kpi('低危事项', data.counts.low + ' 项', 'tdg-low'),
        kpi('换汇成本（人民币元 / 美元）', data.exchangeCost),
        kpi('预计出口退税额（人民币）', data.taxRefund),
        kpi('收汇差额率', data.differenceRate),
        '</div>',
        data.counts.unknown
          ? '<p class="tdg-note">另有 ' + e(data.counts.unknown) + ' 项风险等级待核定。</p>'
          : '',
        '<p class="tdg-note">“—”表示未提供或暂无法核算。财务指标沿用本次预审结果，实际金额以业务凭证及主管部门核定为准。</p>',
        '</section>',
        '<section><h2>二、单证一致性及三流合一问题清单（', e(findings.length), ' 项）</h2>',
        '<p class="tdg-note">复核范围：商业发票、装箱单、提单、出口报关单、增值税进项发票及收汇结算资料；结合货物流、票据流与资金流进行交叉核对。</p>',
        '<div class="tdg-table-wrap"><table>',
        '<colgroup><col style="width:14%"><col style="width:8%">',
        '<col style="width:24%"><col style="width:16%">',
        '<col style="width:23%"><col style="width:15%"></colgroup>',
        '<thead><tr><th scope="col">规则编号 / 类别</th>',
        '<th scope="col">等级</th><th scope="col">问题及核查依据</th>',
        '<th scope="col">潜在影响</th><th scope="col">整改建议</th>',
        '<th scope="col">涉及字段</th></tr></thead>',
        '<tbody>', issueHtml, '</tbody></table></div></section>',
        '<section><h2>三、预审处理意见</h2>',
        '<div class="tdg-conclusion"><strong>', e(data.statusText), '：</strong>',
        e(conclusions[data.status]), '</div>',
        '<div class="tdg-signatures"><span>经办人：________________</span>',
        '<span>复核人：________________</span><span>日期：________________</span></div>',
        '</section>',
        '<footer><p>免责声明：纯浏览器本地预审生成，公开口径模拟参数仅作合规参考。</p>',
        '<p>本意见书依据录入资料及既定校验规则生成，不构成海关、税务、外汇管理部门或银行的正式审核结论，亦不替代专业法律、税务及贸易合规意见。</p>',
        '</footer></article>'
      ].join('');
    }

    function includesPattern(value, pattern) {
      return pattern.test(text(value));
    }

    function findingTopics(finding) {
      var raw = finding.raw;
      var combined = [
        finding.id, finding.category, finding.title, finding.description,
        finding.fields, finding.docs,
        first(raw, ['topic', 'tags', 'target', 'recipient'], '')
      ].join(' ');

      var normalized = combined
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_-]/g, ' ');

      var freight = includesPattern(normalized,
        /提单|装箱|货代|船代|船公司|装运港|起运港|装货港|卸货港|目的港|港口|运费|毛重|净重|重量|件数|箱数|包装|唛头|柜号|集装箱|封志|船名|航次|装船日期|托运人|收货人|通知方|海运单|(?:^|[^a-z])(?:b\s*\/?\s*l|pl|pol|pod)(?:[^a-z]|$)|bill\s*of\s*lading|packing\s*list|freight|gross\s*weight|net\s*weight|weight|package|carton|shipping\s*marks?|port\s*of|loading\s*port|discharge\s*port|destination\s*port|container|seal\s*no|vessel|voyage|shipper|consignee|notify\s*party|forwarder|on\s*board/i);

      var vat = includesPattern(normalized,
        /进项|增值税|数电票|专票|税额|开票|发票税率|价税|不含税|含税金额|购货发票|供应商发票|工厂发票|红冲|红字发票|(?:^|[^a-z])vat(?:[^a-z]|$)|input\s*(?:tax|invoice)|tax\s*(?:invoice|amount|rate)|supplier\s*invoice|purchase\s*invoice|invoice\s*reissu|e\s*invoice/i);

      var lc = includesPattern(normalized,
        /信用证|开证行|议付行|开证申请人|最迟装运|交单期|不符点|(?:^|[^a-z])l\s*\/?\s*c(?:[^a-z]|$)|letter\s*of\s*credit|documentary\s*credit|issuing\s*bank|credit\s*amendment|latest\s*shipment|presentation\s*period/i);

      var payment = includesPattern(normalized,
        /收汇|结汇|结算|汇款|付款|实收|应收|到账|短款|少收|多收|代付|第三方|资金流|水单|银行手续费|付汇|收款|汇差|收款人|付款人|(?:^|[^a-z])(?:tt|t\/t)(?:[^a-z]|$)|settlement|remittance|payment|payer|payor|beneficiary|bank\s*(?:fee|charge|receipt)|received\s*amount|expected\s*amount|collection\s*(?:gap|diff)|third\s*party|shortfall|underpayment|overpayment|receipt\s*(?:amount|diff)|fx\s*(?:gap|diff)/i);

      var thirdParty = includesPattern(normalized,
        /第三方|代付|付款人不一致|付款方不一致|汇款人不一致|third\s*party|payer\s*(?:mismatch|diff)|different\s*payer/i);

      return {
        forwarder: freight,
        vat: vat,
        lc: lc,
        payment: payment || thirdParty,
        thirdParty: thirdParty
      };
    }

    function extractFieldValues(bundle, finding) {
      var paths = finding.fields.match(
        /(?:commercialInvoice|packingList|billOfLading|customsDeclaration|vatInvoice|settlement|customs|payment|invoice|ci|pl|bl|vat)\.[A-Za-z0-9_\u3400-\u9fff.[\]-]+/gi
      ) || [];

      var seen = Object.create(null);
      var output = [];

      paths.forEach(function (path) {
        path = path.replace(/[.]+$/, '');
        if (seen[path]) {
          return;
        }
        seen[path] = true;

        var parts = path.replace(/\[(\d+)\]/g, '.$1').split('.');
        var key = documentKey(parts.shift());
        if (!key) {
          return;
        }

        var value = getSection(bundle, key);

        for (var i = 0; i < parts.length; i += 1) {
          if (isUnsafeKey(parts[i]) || !own(value, parts[i])) {
            return;
          }
          value = value[parts[i]];
        }

        if (isPresent(value) && typeof value !== 'object') {
          output.push(path + ' = ' + oneLine(value));
        }
      });

      return output;
    }

    function emailReference(bundle) {
      var ci = getSection(bundle, 'ci');
      var bl = getSection(bundle, 'bl');
      var vat = getSection(bundle, 'vat');
      var settlement = getSection(bundle, 'settlement');
      var meta = getSection(bundle, 'meta');

      return {
        invoice: oneLine(firstAcross([ci, meta, bundle], ['invoiceNo', 'invoiceNumber', 'ciNo'], '')),
        contract: oneLine(firstAcross([ci, meta, bundle], ['contractNo', 'contractNumber', 'orderNo', 'poNo'], '')),
        bl: oneLine(first(bl, ['blNo', 'billOfLadingNo', 'blNumber', 'number'], '')),
        vat: oneLine(first(vat, ['invoiceNo', 'invoiceNumber', 'vatInvoiceNo', 'invoiceCode'], '')),
        lc: oneLine(firstAcross([settlement, ci, meta, bundle], ['lcNo', 'lcNumber', 'creditNo', 'letterOfCreditNo'], '')),
        sender: oneLine(firstAcross([ci, meta], ['sellerName', 'seller', 'exporterName', 'exporter', 'companyName'], ''))
      };
    }

    function referenceLines(ref, type) {
      var lines = [];
      if (ref.invoice) {
        lines.push('Commercial invoice: ' + ref.invoice);
      }
      if (ref.contract) {
        lines.push('Contract / order: ' + ref.contract);
      }
      if (type === 'forwarder' && ref.bl) {
        lines.push('Bill of lading: ' + ref.bl);
      }
      if (type === 'vat' && ref.vat) {
        lines.push('VAT invoice: ' + ref.vat);
      }
      if (type === 'buyer' && ref.lc) {
        lines.push('Letter of credit: ' + ref.lc);
      }
      return lines.length ? lines.join('\n') + '\n\n' : '';
    }

    function emailIssueLines(findings, bundle) {
      return findings.map(function (finding, index) {
        var raw = finding.raw;
        var title = oneLine(first(raw, ['titleEn', 'englishTitle'], finding.title));
        var detail = oneLine(first(raw, [
          'descriptionEn', 'messageEn', 'detailEn', 'englishDescription'
        ], finding.description));
        var fix = oneLine(first(raw, [
          'fixActionEn', 'fixEn', 'suggestionEn', 'recommendationEn'
        ], finding.fix));

        var lines = [
          (index + 1) + '. [' + oneLine(finding.id) + '] ' + title
        ];

        if (detail && detail !== title) {
          lines.push('   Review note: ' + detail);
        }

        if (finding.fields) {
          lines.push('   Fields: ' + oneLine(finding.fields));
        }

        var values = extractFieldValues(bundle, finding);
        if (values.length) {
          lines.push('   Recorded values: ' + values.join('; '));
        }

        if (fix) {
          lines.push('   Requested action: ' + fix);
        }

        return lines.join('\n');
      }).join('\n\n');
    }

    function chineseIssueLines(findings) {
      return findings.map(function (finding, index) {
        var lines = [
          (index + 1) + '. 【' + oneLine(finding.id) + '】' + oneLine(finding.title)
        ];

        if (finding.description) {
          lines.push('   核查情况：' + oneLine(finding.description));
        }
        if (finding.fields) {
          lines.push('   涉及字段：' + oneLine(finding.fields));
        }
        if (finding.fix) {
          lines.push('   整改建议：' + oneLine(finding.fix));
        }
        return lines.join('\n');
      }).join('\n\n');
    }

    function summaryZh(prefix, findings, action) {
      if (!findings.length) {
        return prefix + '：本次预审未发现对应的未通过事项，暂不建议发送催改邮件。';
      }

      var titles = findings.map(function (finding) {
        return '【' + oneLine(finding.id) + '】' + oneLine(finding.title);
      });

      return prefix + '：共 ' + findings.length + ' 项待核查问题，涉及' +
        titles.join('、') + '。' + action;
    }

    function subjectReference(value) {
      return value ? ' – ' + oneLine(value) : '';
    }

    function closing(ref) {
      return 'Kind regards,\n' + (ref.sender || 'Trade Documentation Team');
    }

    function emailResult(subject, body, summary, findings) {
      return {
        subject: oneLine(subject),
        body: body.trim(),
        summaryZh: summary,
        hasIssues: findings.length > 0,
        issueCount: findings.length,
        ruleIds: findings.map(function (finding) {
          return finding.id;
        })
      };
    }

    function generateAmendmentEmails(docBundle, auditResult) {
      var bundle = isObject(docBundle) ? docBundle : {};
      var findings = normalizeFindings(auditResult);
      var ref = emailReference(bundle);

      var forwarderIssues = [];
      var vatIssues = [];
      var buyerIssues = [];
      var hasLc = false;
      var hasPayment = false;
      var hasThirdParty = false;

      findings.forEach(function (finding) {
        var topics = findingTopics(finding);

        if (topics.forwarder) {
          forwarderIssues.push(finding);
        }
        if (topics.vat) {
          vatIssues.push(finding);
        }
        if (topics.lc || topics.payment) {
          buyerIssues.push(finding);
          hasLc = hasLc || topics.lc;
          hasPayment = hasPayment || topics.payment;
          hasThirdParty = hasThirdParty || topics.thirdParty;
        }
      });

      var forwarderSubject = forwarderIssues.length
        ? 'Request for B/L and Shipping Document Review / Amendment'
        : 'Shipping Document Review – No Amendment Requested';
      forwarderSubject += subjectReference(ref.bl || ref.invoice || ref.contract);

      var forwarderBody = [
        'Dear Shipping Team,',
        '',
        referenceLines(ref, 'forwarder') +
          (forwarderIssues.length
            ? 'During our pre-shipment document review, we identified the following items that require verification against the shipping instructions, packing list and carrier records.'
            : 'Our current document review has not identified any shipping-document discrepancy requiring an amendment. No action is requested at this time.'),
        ''
      ];

      if (forwarderIssues.length) {
        forwarderBody.push(
          'Please review the following findings. The original review notes are included for traceability:',
          '',
          emailIssueLines(forwarderIssues, bundle),
          '',
          'Please verify the correct particulars against the underlying shipment records and send us a revised draft B/L or corrected shipping document, as applicable, for our written approval.',
          '',
          'If any discrepancy originates from our shipping instructions or packing data, please let us know what supporting information you require. Please do not issue a revised original B/L or incur amendment charges without our prior confirmation.',
          '',
          'Kindly confirm the amendment deadline, any applicable charges and the expected turnaround time at your earliest convenience.',
          '',
          'Thank you for your assistance.',
          ''
        );
      }

      forwarderBody.push(closing(ref));

      var supplierSubject = vatIssues.length
        ? 'Action Required: Input VAT E-Invoice Verification and Correction'
        : 'Input VAT E-Invoice Review – No Correction Requested';
      supplierSubject += subjectReference(ref.vat || ref.invoice || ref.contract);

      var supplierBody = [
        'Dear Supplier and Finance Teams,',
        '',
        referenceLines(ref, 'vat') +
          (vatIssues.length
            ? 'Our reconciliation of the input VAT e-invoice against the underlying purchase and export documentation has identified the following items requiring verification.'
            : 'Our current review has identified no input VAT invoice discrepancy requiring correction. No action is requested at this time.'),
        ''
      ];

      if (vatIssues.length) {
        supplierBody.push(
          'Please review the discrepancies below against the contract, delivery records and original accounting documents:',
          '',
          emailIssueLines(vatIssues, bundle),
          '',
          'Please confirm the correct goods description, specifications, quantity, taxable amount, VAT rate and VAT amount wherever relevant to the findings above.',
          '',
          'If an invoice error is confirmed, please follow the applicable invoicing and tax procedures for cancellation, credit adjustment or reissuance, as appropriate. Please provide the corrected electronic invoice and any required supporting records, together with the expected completion date.',
          '',
          'If the original invoice is correct, please send the relevant supporting documentation so that we can reconcile our records. Any correction must reflect the actual transaction.',
          '',
          'Thank you for coordinating with us.',
          ''
        );
      }

      supplierBody.push(
        closing(ref),
        '',
        '────────────────────────',
        '中文协作说明',
        '',
        '各位供应商及财务同事：',
        ''
      );

      if (ref.vat) {
        supplierBody.push('进项发票号码：' + ref.vat);
      }
      if (ref.invoice) {
        supplierBody.push('对应商业发票号码：' + ref.invoice);
      }
      if (ref.contract) {
        supplierBody.push('合同 / 订单编号：' + ref.contract);
      }
      if (ref.vat || ref.invoice || ref.contract) {
        supplierBody.push('');
      }

      if (vatIssues.length) {
        supplierBody.push(
          '本次进项数电票与采购、出口资料交叉核对发现以下事项，请依据真实交易及原始凭证逐项核实：',
          '',
          chineseIssueLines(vatIssues),
          '',
          '请重点核实上述问题涉及的品名、规格、数量、不含税金额、税率及税额。如确认开票有误，请按适用规定办理作废、红字调整或重新开具，并反馈更正后的电子发票、必要证明材料及预计完成时间。',
          '',
          '如原发票信息准确，请提供合同、送货记录等对应依据，以便内部核对。所有更正均须符合真实交易情况及现行开票规定。',
          '',
          '感谢配合。'
        );
      } else {
        supplierBody.push('本次预审未发现需要更正的进项发票问题，暂无需办理重开或调整。');
      }

      var buyerSubject;
      if (hasLc && hasPayment) {
        buyerSubject = 'Request for L/C Amendment and Payment Reconciliation';
      } else if (hasLc) {
        buyerSubject = 'Request for Amendment to the Letter of Credit';
      } else if (hasThirdParty) {
        buyerSubject = 'Request for Payment Reconciliation and Third-Party Payment Documentation';
      } else if (hasPayment) {
        buyerSubject = 'Request for Payment Reconciliation and Supporting Documents';
      } else {
        buyerSubject = 'Trade Settlement Review – No Action Requested';
      }

      buyerSubject += subjectReference(
        (hasLc && ref.lc) || ref.invoice || ref.contract || ref.lc
      );

      var buyerBody = [
        'Dear Accounts Payable and Trade Finance Team,',
        '',
        referenceLines(ref, 'buyer') +
          (buyerIssues.length
            ? 'As part of our routine trade documentation and settlement review, we identified the following items that require your assistance.'
            : 'Our current review has identified no letter-of-credit or payment discrepancy requiring your intervention. No action is requested at this time.'),
        ''
      ];

      if (buyerIssues.length) {
        buyerBody.push(
          'For ease of reference, the relevant review findings are listed below:',
          '',
          emailIssueLines(buyerIssues, bundle),
          ''
        );

        if (hasLc) {
          buyerBody.push(
            'Letter of credit amendment',
            '',
            'Please review the relevant credit terms against our agreed sales contract and advise whether you can arrange the necessary amendment through the issuing bank. Where an amendment is required, please share the proposed wording with us for review before issuance.',
            '',
            'Please also confirm the expected issuance date and arrange for the authenticated amendment to be transmitted through the appropriate banking channels. Any revised shipment or presentation deadline should allow sufficient time for document preparation and presentation.',
            ''
          );
        }

        if (hasPayment) {
          buyerBody.push(
            'Payment reconciliation',
            '',
            'Please reconcile the remittance against the relevant commercial invoice and agreed payment terms. Kindly provide the bank transfer advice, payment reference, remitted amount and currency, together with a breakdown of any bank charges, deductions or agreed adjustments.',
            '',
            'If an outstanding balance is confirmed, please advise when it will be settled. If the difference arises from an agreed adjustment, please provide the supporting documentation for our records.',
            ''
          );
        }

        if (hasThirdParty) {
          buyerBody.push(
            'Third-party payment documentation',
            '',
            'Where payment has been or will be made by an entity other than the contractual buyer, please confirm the payer’s full legal name, its relationship to your company and the commercial reason for the arrangement.',
            '',
            'Please provide a duly authorized third-party payment agreement or confirmation identifying the parties, the underlying contract and invoices, the payment amount and currency, and how the payment discharges the buyer’s obligation. The arrangement remains subject to our compliance review and any applicable banking requirements.',
            ''
          );
        }

        buyerBody.push(
          'Please confirm receipt of this request and let us know the expected timeline for resolution. We appreciate your prompt assistance in keeping the documentation and settlement process on schedule.',
          ''
        );
      }

      buyerBody.push(closing(ref));

      var buyerAction = [];
      if (hasLc) {
        buyerAction.push('请买方协调开证行核实并办理必要的信用证修改');
      }
      if (hasPayment) {
        buyerAction.push('核对实际汇款、扣费及应收差额，并提供银行凭证');
      }
      if (hasThirdParty) {
        buyerAction.push('补充付款主体关系说明及有效的第三方代付协议');
      }

      return {
        forwarderAmend: emailResult(
          forwarderSubject,
          forwarderBody.join('\n'),
          summaryZh(
            '致货代 / 船代',
            forwarderIssues,
            '请核对提单、装箱资料及实际运输记录，确认正确数据，提供修订稿、改单截止时间及费用说明。'
          ),
          forwarderIssues
        ),
        supplierVatFix: emailResult(
          supplierSubject,
          supplierBody.join('\n'),
          summaryZh(
            '致国内工厂 / 财务',
            vatIssues,
            '请依据真实采购及交付凭证核实进项发票，确有错误时依规办理更正或重开，并反馈电子票据及完成时间。'
          ),
          vatIssues
        ),
        buyerLcOrPayFix: emailResult(
          buyerSubject,
          buyerBody.join('\n'),
          summaryZh(
            '致海外买方',
            buyerIssues,
            buyerAction.join('；') + (buyerAction.length ? '。' : '')
          ),
          buyerIssues
        )
      };
    }

    return {
      parseImportedFileText: parseImportedFileText,
      exportSampleJson: exportSampleJson,
      exportAuditExcel: exportAuditExcel,
      buildAuditReportHtml: buildAuditReportHtml,
      generateAmendmentEmails: generateAmendmentEmails
    };
  }
);