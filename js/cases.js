(function (root, factory) {
  'use strict';

  var api = factory();

  if (typeof window !== 'undefined') {
    window.TradeDocGuard = window.TradeDocGuard || {};
    window.TradeDocGuard.Cases = api;
  } else if (root) {
    root.TradeDocGuard = root.TradeDocGuard || {};
    root.TradeDocGuard.Cases = api;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(
  typeof globalThis !== 'undefined'
    ? globalThis
    : typeof self !== 'undefined'
      ? self
      : this,
  function () {
    'use strict';

    /*
     * TradeDocGuard | 外贸单证合规案例与政策参考数据
     *
     * 数据性质：公开口径模拟演示数据。
     * 企业名称、交易编号、运输信息及业务金额均为模拟数据。
     *
     * 数据约定：
     * 1. 日期使用 YYYY-MM-DD 格式。
     * 2. 税率、退税率使用小数表示，例如 0.13 表示 13%。
     * 3. Foreign 后缀金额使用对应单证的交易币种。
     * 4. Rmb 后缀金额使用人民币。
     * 5. 重量单位为千克，体积单位为立方米。
     * 6. 不适用的文本字段使用空字符串，数值字段使用 0。
     * 7. 海关监管方式及商品编码均使用字符串，保留前导零。
     * 8. 所有案例保持一致的七段式数据结构，便于编辑、比对与规则计算。
     *
     * 政策参考表采用商品编码前缀进行初筛，不替代具体商品编码、
     * 适用日期、政策附件及主管部门的正式认定。
     */

    var DATA_NOTICE = '公开口径模拟演示数据';

    /*
     * ================================================================
     * 一、风险案例库
     * ================================================================
     */

    var CASES = [
      {
        meta: {
          id: 'lc_autoparts_discrepancy',
          title: '🏦 L/C 信用证一般贸易 · 济南重卡制动阀出口欧洲（多处单证不符点）',
          description: '济南汽车零部件出口企业采用不可撤销即期信用证结算，货物由青岛港海运至欧洲。交单前需核对信用证装运期限、发票金额、运输条款及全套单证的一致性。',
          dataNotice: DATA_NOTICE,
          tradeMode: 'LC_GENERAL',
          scenario: '一般贸易出口 · 信用证审单',
          industry: '汽车零部件',
          difficulty: '高风险',
          businessDate: '2026-11-24',
          currency: 'USD',
          exchangeRate: 7.18,
          exporterName: 'JINAN LUCHENG HEAVY TRUCK COMPONENTS CO., LTD.',
          exporterNameCn: '济南鲁程重型汽车零部件有限公司',
          destinationCountry: '德国',
          tags: [
            '信用证审单',
            '一般贸易',
            '海运出口',
            '单证一致性',
            '金额勾稽'
          ],
          reviewFocus: '核验信用证交单条件、装运日期、运费支付方式、发票金额及货物运输数据。',
          isBaseline: false
        },

        ci: {
          invoiceNo: 'LC-EXP-202611-018',
          invoiceDate: '2026-11-15',
          contractNo: 'LC-DE-2026-0916',
          sellerName: 'JINAN LUCHENG HEAVY TRUCK COMPONENTS CO., LTD.',
          buyerName: 'HANSEATIC TRUCK SYSTEMS GMBH',
          buyerAddress: 'HAFENSTRASSE 126, 20457 HAMBURG, GERMANY',
          productNameEn: 'PNEUMATIC BRAKE VALVES FOR HEAVY DUTY TRUCKS',
          productNameCn: '重卡气压制动阀',
          specification: 'LC-BV24 / 24V / 1.0MPa',
          hsCode: '8481202090',
          quantity: 1200,
          unit: 'PCS',
          unitPrice: 24.50,
          currency: 'USD',

          // 发票列示金额与数量乘单价的计算结果不一致。
          totalAmount: 29800,

          incoterm: 'CIF',
          incotermPlace: 'HAMBURG, GERMANY',
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          countryOfOrigin: 'CHINA',
          paymentTerms: 'IRREVOCABLE L/C AT SIGHT',
          shippingMarks: 'HTS / HAMBURG / C/NO. 1-60 / MADE IN CHINA'
        },

        pl: {
          packingListNo: 'PL-LC-202611-018',
          packingDate: '2026-11-16',
          invoiceNo: 'LC-EXP-202611-018',
          contractNo: 'LC-DE-2026-0916',
          sellerName: 'JINAN LUCHENG HEAVY TRUCK COMPONENTS CO., LTD.',
          buyerName: 'HANSEATIC TRUCK SYSTEMS GMBH',
          productNameEn: 'PNEUMATIC BRAKE VALVES FOR HEAVY DUTY TRUCKS',
          productNameCn: '重卡气压制动阀',
          specification: 'LC-BV24 / 24V / 1.0MPa',
          hsCode: '8481202090',
          quantity: 1200,
          unit: 'PCS',
          packages: 60,
          packageType: 'CARTONS',
          unitsPerPackage: 20,

          // 箱单净重超过毛重，且毛重与运输单据不一致。
          grossWeightKg: 1420,
          netWeightKg: 1460,

          volumeCbm: 8.64,
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          shippingMarks: 'HTS / HAMBURG / C/NO. 1-60 / MADE IN CHINA'
        },

        bl: {
          blNo: 'QDHAM261122086',
          issueDate: '2026-11-22',

          // 信用证最迟装运日为 2026-11-18。
          shippedOnBoardDate: '2026-11-22',

          shipperName: 'JINAN LUCHENG HEAVY TRUCK COMPONENTS CO., LTD.',
          consigneeName: 'TO ORDER OF HANSE MERCHANT BANK AG',
          notifyParty: 'HANSEATIC TRUCK SYSTEMS GMBH',
          carrierName: 'OCEANBRIDGE CONTAINER LINES LTD.',
          vesselName: 'OCEANBRIDGE EUROPE',
          voyageNo: 'OBE2611W',
          containerNo: 'OBLU4261185',
          sealNo: 'QDS26111682',
          portOfLoading: 'QINGDAO, CHINA',

          // 提单卸货港与发票及信用证约定不一致。
          portOfDischarge: 'ROTTERDAM, NETHERLANDS',

          placeOfDelivery: 'ROTTERDAM, NETHERLANDS',

          // CIF 成交条件下，提单却显示运费到付。
          freightTerms: 'FREIGHT COLLECT',

          productNameEn: 'PNEUMATIC BRAKE VALVES FOR HEAVY DUTY TRUCKS',
          packages: 60,
          packageType: 'CARTONS',
          grossWeightKg: 1520,
          volumeCbm: 8.64,
          shippingMarks: 'HTS / HAMBURG / C/NO. 1-60 / MADE IN CHINA',
          originalCopies: 3
        },

        customs: {
          declarationNo: '420020260000118236',
          declarationDate: '2026-11-20',
          exportDate: '2026-11-22',
          customsCode: '0110',
          customsModeName: '一般贸易',
          customsOffice: '青岛海关',
          domesticConsignor: '济南鲁程重型汽车零部件有限公司',
          overseasConsignee: 'HANSEATIC TRUCK SYSTEMS GMBH',
          contractNo: 'LC-DE-2026-0916',
          invoiceNo: 'LC-EXP-202611-018',
          blNo: 'QDHAM261122086',
          productNameCn: '重卡气压制动阀',
          productNameEn: 'PNEUMATIC BRAKE VALVES FOR HEAVY DUTY TRUCKS',
          specification: 'LC-BV24 / 24V / 1.0MPa',
          hsCode: '8481202090',
          quantity: 1200,
          unit: 'PCS',
          unitPriceForeign: 24.50,
          declaredTotalForeign: 29400,
          currency: 'USD',
          incoterm: 'CIF',
          freightForeign: 1250,
          insuranceForeign: 88,
          otherChargesForeign: 0,
          fobAmountForeign: 28062,
          exchangeRate: 7.18,
          packages: 60,
          packageType: 'CARTONS',
          grossWeightKg: 1520,
          netWeightKg: 1460,
          volumeCbm: 8.64,
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          destinationCountry: '德国',
          countryOfOrigin: '中国',
          domesticSource: '山东济南',
          transportMode: '水路运输',
          platformOrderNo: '',
          overseasWarehouseCode: '',
          overseasWarehouseName: '',
          overseasWarehouseCountry: ''
        },

        vatInvoice: {
          invoiceNo: '26370100000001826351',
          invoiceDate: '2026-11-10',
          invoiceType: '数电发票（增值税专用发票）',
          sellerName: '山东恒路气动控制技术有限公司',
          buyerName: '济南鲁程重型汽车零部件有限公司',
          productNameCn: '重卡气压制动阀',
          specification: 'LC-BV24 / 24V / 1.0MPa',
          hsCode: '8481202090',
          quantity: 1200,
          unit: 'PCS',
          amountExclTaxRmb: 145000,
          taxRate: 0.13,
          taxAmountRmb: 18850,
          totalAmountRmb: 163850,
          rebateRate: 0.13,
          invoiceStatus: '正常',
          verificationStatus: '已勾选确认'
        },

        settlement: {
          paymentMethod: 'L/C',
          settlementStatus: '待交单',
          currency: 'USD',
          exchangeRate: 7.18,
          contractAmountForeign: 29400,
          expectedForeign: 29400,
          receivedForeign: 0,
          receiptDate: '',
          payerName: '',
          beneficiaryName: 'JINAN LUCHENG HEAVY TRUCK COMPONENTS CO., LTD.',
          bankReference: '',
          bankFeeForeign: 0,
          lcNo: 'HMB-ILC-260927-0158',
          lcIssueDate: '2026-09-27',
          lcIssuingBank: 'HANSE MERCHANT BANK AG',
          lcApplicantName: 'HANSEATIC TRUCK SYSTEMS GMBH',
          lcBeneficiaryName: 'JINAN LUCHENG HEAVY TRUCK COMPONENTS CO., LTD.',
          lcCurrency: 'USD',
          lcAmountForeign: 29500,
          lcTolerancePct: 0,
          lcLatestShipmentDate: '2026-11-18',
          lcExpiryDate: '2026-12-09',
          lcPresentationDays: 21,
          lcPortOfLoading: 'QINGDAO, CHINA',
          lcPortOfDischarge: 'HAMBURG, GERMANY',
          lcIncoterm: 'CIF',
          lcFreightTerms: 'FREIGHT PREPAID',
          platformName: '',
          platformOrderNo: '',
          platformOrderDate: '',
          platformOrderAmountForeign: 0,
          overseasInboundQty: 0,
          overseasSoldQty: 0,
          overseasStockQty: 0,
          overseasReturnedQty: 0,
          overseasLostQty: 0,
          overseasReconciliationDate: '',
          overseasWarehouseReceiptNo: '',
          remarks: '信用证项下即期付款，当前处于装船后交单审核阶段，尚未办理议付。'
        }
      },

      {
        meta: {
          id: 'b2b_9710_three_flow',
          title: '📦 9710 跨境 B2B 直接出口 · 储能电池模组（退税退坡 + 三流合一异常）',
          description: '济南新能源外贸企业通过跨境电商平台向德国采购商销售储能电池模组，采用 9710 监管方式出口。财务结算后需复核商品退税政策、订单、报关及银行收款信息。',
          dataNotice: DATA_NOTICE,
          tradeMode: '9710_B2B',
          scenario: '跨境电商 B2B 直接出口 · 收汇与退税复核',
          industry: '新能源储能',
          difficulty: '高风险',
          businessDate: '2026-07-28',
          currency: 'USD',
          exchangeRate: 7.16,
          exporterName: 'JINAN NOVAENERGY TECHNOLOGY CO., LTD.',
          exporterNameCn: '济南新曜储能科技有限公司',
          destinationCountry: '德国',
          tags: [
            '9710',
            '跨境电商',
            '储能电池',
            '退税政策',
            '三流合一',
            '第三方付款'
          ],
          reviewFocus: '复核出口日期对应的退税率、购进发票品名、平台订单金额、实际收汇及 FOB 运费申报。',
          isBaseline: false
        },

        ci: {
          invoiceNo: 'NE-EXP-202607-026',
          invoiceDate: '2026-07-08',
          contractNo: 'NE-DE-2026-0618',
          sellerName: 'JINAN NOVAENERGY TECHNOLOGY CO., LTD.',
          buyerName: 'NORDIC ENERGY GMBH',
          buyerAddress: 'INDUSTRIESTRASSE 58, 22113 HAMBURG, GERMANY',
          productNameEn: 'PORTABLE ENERGY STORAGE LITHIUM-ION BATTERY MODULES',
          productNameCn: '便携式储能电池模组',
          specification: 'NE-LFP1280 / 12.8V / 100Ah',
          hsCode: '8507600090',
          quantity: 240,
          unit: 'PCS',
          unitPrice: 140,
          totalAmount: 33600,
          currency: 'USD',
          incoterm: 'FOB',
          incotermPlace: 'QINGDAO, CHINA',
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          countryOfOrigin: 'CHINA',
          paymentTerms: 'T/T 100% WITHIN 10 DAYS AFTER SHIPMENT',
          shippingMarks: 'NEG / HAMBURG / P/NO. 1-12 / MADE IN CHINA'
        },

        pl: {
          packingListNo: 'PL-NE-202607-026',
          packingDate: '2026-07-09',
          invoiceNo: 'NE-EXP-202607-026',
          contractNo: 'NE-DE-2026-0618',
          sellerName: 'JINAN NOVAENERGY TECHNOLOGY CO., LTD.',
          buyerName: 'NORDIC ENERGY GMBH',
          productNameEn: 'PORTABLE ENERGY STORAGE LITHIUM-ION BATTERY MODULES',
          productNameCn: '便携式储能电池模组',
          specification: 'NE-LFP1280 / 12.8V / 100Ah',
          hsCode: '8507600090',
          quantity: 240,
          unit: 'PCS',
          packages: 12,
          packageType: 'PALLETS',
          unitsPerPackage: 20,
          grossWeightKg: 3120,
          netWeightKg: 2880,
          volumeCbm: 15.36,
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          shippingMarks: 'NEG / HAMBURG / P/NO. 1-12 / MADE IN CHINA'
        },

        bl: {
          blNo: 'QDHAM260715329',
          issueDate: '2026-07-15',
          shippedOnBoardDate: '2026-07-15',
          shipperName: 'JINAN NOVAENERGY TECHNOLOGY CO., LTD.',
          consigneeName: 'NORDIC ENERGY GMBH',
          notifyParty: 'NORDIC ENERGY GMBH',
          carrierName: 'BLUEHARBOR SHIPPING LINES LTD.',
          vesselName: 'BLUEHARBOR ATLANTIC',
          voyageNo: 'BHA2607W',
          containerNo: 'BHLU2607154',
          sealNo: 'QDE26071026',
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          placeOfDelivery: 'HAMBURG, GERMANY',
          freightTerms: 'FREIGHT COLLECT',
          productNameEn: 'PORTABLE ENERGY STORAGE LITHIUM-ION BATTERY MODULES',
          packages: 12,
          packageType: 'PALLETS',
          grossWeightKg: 3120,
          volumeCbm: 15.36,
          shippingMarks: 'NEG / HAMBURG / P/NO. 1-12 / MADE IN CHINA',
          originalCopies: 3
        },

        customs: {
          declarationNo: '420020260000071526',
          declarationDate: '2026-07-13',
          exportDate: '2026-07-15',
          customsCode: '9710',
          customsModeName: '跨境电子商务企业对企业直接出口',
          customsOffice: '青岛海关',
          domesticConsignor: '济南新曜储能科技有限公司',
          overseasConsignee: 'NORDIC ENERGY GMBH',
          contractNo: 'NE-DE-2026-0618',
          invoiceNo: 'NE-EXP-202607-026',
          blNo: 'QDHAM260715329',
          productNameCn: '便携式储能电池模组',
          productNameEn: 'PORTABLE ENERGY STORAGE LITHIUM-ION BATTERY MODULES',
          specification: 'NE-LFP1280 / 12.8V / 100Ah',
          hsCode: '8507600090',
          quantity: 240,
          unit: 'PCS',
          unitPriceForeign: 140,
          declaredTotalForeign: 33600,
          currency: 'USD',
          incoterm: 'FOB',

          // FOB 成交条件下误将国际海运费列入报关运费字段。
          freightForeign: 1850,

          insuranceForeign: 0,
          otherChargesForeign: 0,
          fobAmountForeign: 33600,
          exchangeRate: 7.16,
          packages: 12,
          packageType: 'PALLETS',
          grossWeightKg: 3120,
          netWeightKg: 2880,
          volumeCbm: 15.36,
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          destinationCountry: '德国',
          countryOfOrigin: '中国',
          domesticSource: '山东济南',
          transportMode: '水路运输',
          platformOrderNo: 'B2B-NE-20260618-0086',
          overseasWarehouseCode: '',
          overseasWarehouseName: '',
          overseasWarehouseCountry: ''
        },

        vatInvoice: {
          invoiceNo: '26370100000001607268',
          invoiceDate: '2026-07-03',
          invoiceType: '数电发票（增值税专用发票）',
          sellerName: '山东恒芯新能源制造有限公司',
          buyerName: '济南新曜储能科技有限公司',

          // 购进发票与出口报关单的商品名称未统一。
          productNameCn: '锂电池组件（含壳体）',

          specification: 'NE-LFP1280 / 12.8V / 100Ah',
          hsCode: '8507600090',
          quantity: 240,
          unit: 'PCS',
          amountExclTaxRmb: 168000,
          taxRate: 0.13,
          taxAmountRmb: 21840,
          totalAmountRmb: 189840,

          // 仍沿用原退税率，未按出口日期复核适用的退税政策。
          rebateRate: 0.13,

          invoiceStatus: '正常',
          verificationStatus: '已勾选确认'
        },

        settlement: {
          paymentMethod: 'T/T',
          settlementStatus: '已收款待核对',
          currency: 'USD',
          exchangeRate: 7.16,
          contractAmountForeign: 33600,
          expectedForeign: 33600,

          // 实收与报关金额相差 4,100 美元，差额比例约为 12.20%。
          receivedForeign: 29500,

          receiptDate: '2026-07-24',

          // 银行回单付款主体并非商业发票列示的合同买方。
          payerName: 'SHENZHEN FASTPAY AGENT LTD',

          beneficiaryName: 'JINAN NOVAENERGY TECHNOLOGY CO., LTD.',
          bankReference: 'TT-20260724-NE-08236',
          bankFeeForeign: 0,
          lcNo: '',
          lcIssueDate: '',
          lcIssuingBank: '',
          lcApplicantName: '',
          lcBeneficiaryName: '',
          lcCurrency: '',
          lcAmountForeign: 0,
          lcTolerancePct: 0,
          lcLatestShipmentDate: '',
          lcExpiryDate: '',
          lcPresentationDays: 0,
          lcPortOfLoading: '',
          lcPortOfDischarge: '',
          lcIncoterm: '',
          lcFreightTerms: '',
          platformName: 'Global Industrial Trade Hub',
          platformOrderNo: 'B2B-NE-20260618-0086',
          platformOrderDate: '2026-06-18',

          // 平台原始电子订单金额与报关成交总价不一致。
          platformOrderAmountForeign: 31800,

          overseasInboundQty: 0,
          overseasSoldQty: 0,
          overseasStockQty: 0,
          overseasReturnedQty: 0,
          overseasLostQty: 0,
          overseasReconciliationDate: '',
          overseasWarehouseReceiptNo: '',
          remarks: '银行回单已登记，平台订单变更记录、代理付款协议及差额说明尚未归档。'
        }
      },

      {
        meta: {
          id: 'overseas_9810_warehouse',
          title: '🏭 9810 跨境出口海外仓 · 激光设备切割头备货（海外仓备案与核销偏差）',
          description: '济南激光设备配件企业采用 9810 方式向德国海外仓批量备货，由海外仓完成入库、分销和库存管理。月度对账时需核查仓库资料、发运数量、销售库存台账及进项发票。',
          dataNotice: DATA_NOTICE,
          tradeMode: '9810_OVERSEAS',
          scenario: '跨境电商出口海外仓 · 库存与销售对账',
          industry: '激光装备及精密部件',
          difficulty: '高风险',
          businessDate: '2026-10-31',
          currency: 'USD',
          exchangeRate: 7.20,
          exporterName: 'JINAN AXISLASER EQUIPMENT CO., LTD.',
          exporterNameCn: '济南锐轴激光设备有限公司',
          destinationCountry: '德国',
          tags: [
            '9810',
            '海外仓',
            '库存核销',
            '数量勾稽',
            '数电发票'
          ],
          reviewFocus: '核对海外仓识别资料、报关与实际发运数量、库存销售闭环、运输件毛体及进项税额。',
          isBaseline: false
        },

        ci: {
          invoiceNo: 'AX-OW-202608-012',
          invoiceDate: '2026-08-05',
          contractNo: 'AX-DE-WH-2026-0702',
          sellerName: 'JINAN AXISLASER EQUIPMENT CO., LTD.',
          buyerName: 'EUROAXIS FULFILMENT GMBH',
          buyerAddress: 'LOGISTIKRING 32, 47229 DUISBURG, GERMANY',
          productNameEn: 'FIBER LASER CUTTING HEAD ASSEMBLIES',
          productNameCn: '光纤激光切割头',
          specification: 'AX-H15 / 1500W / QBH',
          hsCode: '8466939000',
          quantity: 400,
          unit: 'PCS',
          unitPrice: 110,
          totalAmount: 44000,
          currency: 'USD',
          incoterm: 'CIF',
          incotermPlace: 'HAMBURG, GERMANY',
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          countryOfOrigin: 'CHINA',
          paymentTerms: 'OVERSEAS WAREHOUSE / MONTHLY SALES SETTLEMENT',
          shippingMarks: 'AXIS / DE-WH / C/NO. 1-40 / MADE IN CHINA'
        },

        pl: {
          packingListNo: 'PL-AX-202608-012',
          packingDate: '2026-08-06',
          invoiceNo: 'AX-OW-202608-012',
          contractNo: 'AX-DE-WH-2026-0702',
          sellerName: 'JINAN AXISLASER EQUIPMENT CO., LTD.',
          buyerName: 'EUROAXIS FULFILMENT GMBH',
          productNameEn: 'FIBER LASER CUTTING HEAD ASSEMBLIES',
          productNameCn: '光纤激光切割头',
          specification: 'AX-H15 / 1500W / QBH',
          hsCode: '8466939000',
          quantity: 400,
          unit: 'PCS',
          packages: 40,
          packageType: 'PLYWOOD CASES',
          unitsPerPackage: 10,
          grossWeightKg: 1840,
          netWeightKg: 1600,
          volumeCbm: 12.8,
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          shippingMarks: 'AXIS / DE-WH / C/NO. 1-40 / MADE IN CHINA'
        },

        bl: {
          blNo: 'QDHAM260812697',
          issueDate: '2026-08-12',
          shippedOnBoardDate: '2026-08-12',
          shipperName: 'JINAN AXISLASER EQUIPMENT CO., LTD.',
          consigneeName: 'EUROAXIS FULFILMENT GMBH',
          notifyParty: 'EUROAXIS FULFILMENT GMBH',
          carrierName: 'NORTHSEA CONTAINER TRANSPORT LTD.',
          vesselName: 'NORTHSEA MERCURY',
          voyageNo: 'NSM2608W',
          containerNo: 'NSCU2608126',
          sealNo: 'QDA26080819',
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          placeOfDelivery: 'DUISBURG, GERMANY',
          freightTerms: 'FREIGHT PREPAID',
          productNameEn: 'FIBER LASER CUTTING HEAD ASSEMBLIES',

          // 提单件数及体积与装箱单、报关资料不一致。
          packages: 38,
          packageType: 'PLYWOOD CASES',
          grossWeightKg: 1840,
          volumeCbm: 14.2,

          shippingMarks: 'AXIS / DE-WH / C/NO. 1-40 / MADE IN CHINA',
          originalCopies: 3
        },

        customs: {
          declarationNo: '420020260000081219',
          declarationDate: '2026-08-10',
          exportDate: '2026-08-12',
          customsCode: '9810',
          customsModeName: '跨境电子商务出口海外仓',
          customsOffice: '青岛海关',
          domesticConsignor: '济南锐轴激光设备有限公司',
          overseasConsignee: 'EUROAXIS FULFILMENT GMBH',
          contractNo: 'AX-DE-WH-2026-0702',
          invoiceNo: 'AX-OW-202608-012',
          blNo: 'QDHAM260812697',
          productNameCn: '光纤激光切割头',
          productNameEn: 'FIBER LASER CUTTING HEAD ASSEMBLIES',
          specification: 'AX-H15 / 1500W / QBH',
          hsCode: '8466939000',

          // 报关数量比装箱单及购进发票多 20 件。
          quantity: 420,

          unit: 'PCS',
          unitPriceForeign: 110,
          declaredTotalForeign: 46200,
          currency: 'USD',
          incoterm: 'CIF',
          freightForeign: 1820,
          insuranceForeign: 138.60,
          otherChargesForeign: 0,
          fobAmountForeign: 44241.40,
          exchangeRate: 7.20,
          packages: 40,
          packageType: 'PLYWOOD CASES',
          grossWeightKg: 1840,
          netWeightKg: 1600,
          volumeCbm: 12.8,
          portOfLoading: 'QINGDAO, CHINA',
          portOfDischarge: 'HAMBURG, GERMANY',
          destinationCountry: '德国',
          countryOfOrigin: '中国',
          domesticSource: '山东济南',
          transportMode: '水路运输',
          platformOrderNo: 'OW-AX-DE-20260702-016',

          // 企业海外仓台账与申报资料之间缺少仓库识别编号。
          overseasWarehouseCode: '',

          overseasWarehouseName: 'EUROAXIS DUISBURG FULFILMENT CENTER',
          overseasWarehouseCountry: '德国'
        },

        vatInvoice: {
          invoiceNo: '26370100000001808219',
          invoiceDate: '2026-08-01',
          invoiceType: '数电发票（增值税专用发票）',
          sellerName: '山东精锐光学部件有限公司',
          buyerName: '济南锐轴激光设备有限公司',
          productNameCn: '光纤激光切割头',
          specification: 'AX-H15 / 1500W / QBH',
          hsCode: '8466939000',
          quantity: 400,
          unit: 'PCS',
          amountExclTaxRmb: 210000,
          taxRate: 0.13,

          // 按所列计税基础及税率计算，税额应为 27,300 元。
          taxAmountRmb: 26500,

          totalAmountRmb: 236500,
          rebateRate: 0.13,
          invoiceStatus: '正常',
          verificationStatus: '已勾选确认'
        },

        settlement: {
          paymentMethod: 'T/T',
          settlementStatus: '海外仓月度对账中',
          currency: 'USD',
          exchangeRate: 7.20,
          contractAmountForeign: 44000,
          expectedForeign: 34100,
          receivedForeign: 34100,
          receiptDate: '2026-10-28',
          payerName: 'EUROAXIS FULFILMENT GMBH',
          beneficiaryName: 'JINAN AXISLASER EQUIPMENT CO., LTD.',
          bankReference: 'TT-20261028-AX-06127',
          bankFeeForeign: 0,
          lcNo: '',
          lcIssueDate: '',
          lcIssuingBank: '',
          lcApplicantName: '',
          lcBeneficiaryName: '',
          lcCurrency: '',
          lcAmountForeign: 0,
          lcTolerancePct: 0,
          lcLatestShipmentDate: '',
          lcExpiryDate: '',
          lcPresentationDays: 0,
          lcPortOfLoading: '',
          lcPortOfDischarge: '',
          lcIncoterm: '',
          lcFreightTerms: '',
          platformName: 'EuroAxis Industrial Marketplace',
          platformOrderNo: 'OW-AX-DE-20260702-016',
          platformOrderDate: '2026-07-02',
          platformOrderAmountForeign: 44000,

          // 海外仓入库 400 件，已售与在库合计 380 件。
          // 对比报关数量，尚有 40 件未形成完整的台账闭环。
          overseasInboundQty: 400,
          overseasSoldQty: 310,
          overseasStockQty: 70,
          overseasReturnedQty: 0,
          overseasLostQty: 0,

          overseasReconciliationDate: '2026-10-31',
          overseasWarehouseReceiptNo: 'DE-DUI-IN-20260921-086',
          remarks: '海外仓已提交月度销售及库存报表，入库差异、库存调整凭证和仓库识别资料待补充。'
        }
      }
    ];

    /*
     * ================================================================
     * 二、合规标准对照单
     * ================================================================
     *
     * 对照数据勾稽关系：
     *
     * 商业发票：500 × USD 80.00 = USD 40,000.00
     * 报关金额：USD 40,000.00
     * 平台订单：USD 40,000.00
     * 实际收汇：USD 40,000.00
     * 装箱数量：50 箱 × 10 件 = 500 件
     * 货物重量：净重 1,250 kg，毛重 1,400 kg
     * 计税金额：CNY 224,000.00
     * 进项税额：CNY 224,000.00 × 13% = CNY 29,120.00
     * 价税合计：CNY 253,120.00
     * 模拟退税：CNY 224,000.00 × 13% = CNY 29,120.00
     * 模拟换汇成本：(253,120 - 29,120) / 40,000 = 5.60
     *
     * 采用 FOB 成交方式，国际运费及保险费不计入报关成交金额。
     * 非信用证结算，不启用信用证专属校验。
     * 非海外仓出口，不启用海外仓专属校验。
     */

    var CLEAN_BASELINE_CASE = {
      meta: {
        id: 'clean_compliant_9710',
        title: '✅ 合规标准对照单 · 济南激光设备配件 9710 出口',
        description: '济南激光装备外贸企业通过跨境电商平台向德国工业设备采购商直接出口激光切割设备配件，订单、合同、报关、运输、进项发票及银行收汇记录完整一致。',
        dataNotice: DATA_NOTICE,
        tradeMode: '9710_B2B',
        scenario: '跨境电商 B2B 直接出口 · 合规标准对照',
        industry: '激光装备及精密部件',
        difficulty: '标准对照',
        businessDate: '2026-06-26',
        currency: 'USD',
        exchangeRate: 7.20,
        exporterName: 'JINAN OPTIMAX LASER PARTS CO., LTD.',
        exporterNameCn: '济南优迈激光配件有限公司',
        destinationCountry: '德国',
        tags: [
          '9710',
          '标准对照',
          '单证一致',
          '三流合一',
          '完整收汇'
        ],
        reviewFocus: '验证单证字段一致性、金额勾稽、运输数据、退税测算及订单与收汇闭环。',
        isBaseline: true
      },

      ci: {
        invoiceNo: 'OM-EXP-202606-016',
        invoiceDate: '2026-06-08',
        contractNo: 'OM-DE-2026-0520',
        sellerName: 'JINAN OPTIMAX LASER PARTS CO., LTD.',
        buyerName: 'RHEIN PRECISION SYSTEMS GMBH',
        buyerAddress: 'MASCHINENWEG 28, 22113 HAMBURG, GERMANY',
        productNameEn: 'FIBER LASER CUTTING HEAD ASSEMBLIES',
        productNameCn: '光纤激光切割头',
        specification: 'OM-LH10 / 1000W / QBH',
        hsCode: '8466939000',
        quantity: 500,
        unit: 'PCS',
        unitPrice: 80,
        totalAmount: 40000,
        currency: 'USD',
        incoterm: 'FOB',
        incotermPlace: 'QINGDAO, CHINA',
        portOfLoading: 'QINGDAO, CHINA',
        portOfDischarge: 'HAMBURG, GERMANY',
        countryOfOrigin: 'CHINA',
        paymentTerms: 'T/T 100% WITHIN 10 DAYS AFTER SHIPMENT',
        shippingMarks: 'RPS / HAMBURG / C/NO. 1-50 / MADE IN CHINA'
      },

      pl: {
        packingListNo: 'PL-OM-202606-016',
        packingDate: '2026-06-09',
        invoiceNo: 'OM-EXP-202606-016',
        contractNo: 'OM-DE-2026-0520',
        sellerName: 'JINAN OPTIMAX LASER PARTS CO., LTD.',
        buyerName: 'RHEIN PRECISION SYSTEMS GMBH',
        productNameEn: 'FIBER LASER CUTTING HEAD ASSEMBLIES',
        productNameCn: '光纤激光切割头',
        specification: 'OM-LH10 / 1000W / QBH',
        hsCode: '8466939000',
        quantity: 500,
        unit: 'PCS',
        packages: 50,
        packageType: 'PLYWOOD CASES',
        unitsPerPackage: 10,
        grossWeightKg: 1400,
        netWeightKg: 1250,
        volumeCbm: 10.50,
        portOfLoading: 'QINGDAO, CHINA',
        portOfDischarge: 'HAMBURG, GERMANY',
        shippingMarks: 'RPS / HAMBURG / C/NO. 1-50 / MADE IN CHINA'
      },

      bl: {
        blNo: 'QDHAM260615816',
        issueDate: '2026-06-15',
        shippedOnBoardDate: '2026-06-15',
        shipperName: 'JINAN OPTIMAX LASER PARTS CO., LTD.',
        consigneeName: 'RHEIN PRECISION SYSTEMS GMBH',
        notifyParty: 'RHEIN PRECISION SYSTEMS GMBH',
        carrierName: 'OCEANBRIDGE CONTAINER LINES LTD.',
        vesselName: 'OCEANBRIDGE HORIZON',
        voyageNo: 'OBH2606W',
        containerNo: 'OBLU2606158',
        sealNo: 'QDO26061216',
        portOfLoading: 'QINGDAO, CHINA',
        portOfDischarge: 'HAMBURG, GERMANY',
        placeOfDelivery: 'HAMBURG, GERMANY',
        freightTerms: 'FREIGHT COLLECT',
        productNameEn: 'FIBER LASER CUTTING HEAD ASSEMBLIES',
        packages: 50,
        packageType: 'PLYWOOD CASES',
        grossWeightKg: 1400,
        volumeCbm: 10.50,
        shippingMarks: 'RPS / HAMBURG / C/NO. 1-50 / MADE IN CHINA',
        originalCopies: 3
      },

      customs: {
        declarationNo: '420020260000061516',
        declarationDate: '2026-06-12',
        exportDate: '2026-06-15',
        customsCode: '9710',
        customsModeName: '跨境电子商务企业对企业直接出口',
        customsOffice: '青岛海关',
        domesticConsignor: '济南优迈激光配件有限公司',
        overseasConsignee: 'RHEIN PRECISION SYSTEMS GMBH',
        contractNo: 'OM-DE-2026-0520',
        invoiceNo: 'OM-EXP-202606-016',
        blNo: 'QDHAM260615816',
        productNameCn: '光纤激光切割头',
        productNameEn: 'FIBER LASER CUTTING HEAD ASSEMBLIES',
        specification: 'OM-LH10 / 1000W / QBH',
        hsCode: '8466939000',
        quantity: 500,
        unit: 'PCS',
        unitPriceForeign: 80,
        declaredTotalForeign: 40000,
        currency: 'USD',
        incoterm: 'FOB',
        freightForeign: 0,
        insuranceForeign: 0,
        otherChargesForeign: 0,
        fobAmountForeign: 40000,
        exchangeRate: 7.20,
        packages: 50,
        packageType: 'PLYWOOD CASES',
        grossWeightKg: 1400,
        netWeightKg: 1250,
        volumeCbm: 10.50,
        portOfLoading: 'QINGDAO, CHINA',
        portOfDischarge: 'HAMBURG, GERMANY',
        destinationCountry: '德国',
        countryOfOrigin: '中国',
        domesticSource: '山东济南',
        transportMode: '水路运输',
        platformOrderNo: 'B2B-OM-20260520-0038',
        overseasWarehouseCode: '',
        overseasWarehouseName: '',
        overseasWarehouseCountry: ''
      },

      vatInvoice: {
        invoiceNo: '26370100000001606168',
        invoiceDate: '2026-06-05',
        invoiceType: '数电发票（增值税专用发票）',
        sellerName: '山东优迈精密光电制造有限公司',
        buyerName: '济南优迈激光配件有限公司',
        productNameCn: '光纤激光切割头',
        specification: 'OM-LH10 / 1000W / QBH',
        hsCode: '8466939000',
        quantity: 500,
        unit: 'PCS',
        amountExclTaxRmb: 224000,
        taxRate: 0.13,
        taxAmountRmb: 29120,
        totalAmountRmb: 253120,
        rebateRate: 0.13,
        invoiceStatus: '正常',
        verificationStatus: '已勾选确认'
      },

      settlement: {
        paymentMethod: 'T/T',
        settlementStatus: '已全额收汇',
        currency: 'USD',
        exchangeRate: 7.20,
        contractAmountForeign: 40000,
        expectedForeign: 40000,
        receivedForeign: 40000,
        receiptDate: '2026-06-23',
        payerName: 'RHEIN PRECISION SYSTEMS GMBH',
        beneficiaryName: 'JINAN OPTIMAX LASER PARTS CO., LTD.',
        bankReference: 'TT-20260623-OM-03516',
        bankFeeForeign: 0,
        lcNo: '',
        lcIssueDate: '',
        lcIssuingBank: '',
        lcApplicantName: '',
        lcBeneficiaryName: '',
        lcCurrency: '',
        lcAmountForeign: 0,
        lcTolerancePct: 0,
        lcLatestShipmentDate: '',
        lcExpiryDate: '',
        lcPresentationDays: 0,
        lcPortOfLoading: '',
        lcPortOfDischarge: '',
        lcIncoterm: '',
        lcFreightTerms: '',
        platformName: 'Global Industrial Trade Hub',
        platformOrderNo: 'B2B-OM-20260520-0038',
        platformOrderDate: '2026-05-20',
        platformOrderAmountForeign: 40000,
        overseasInboundQty: 0,
        overseasSoldQty: 0,
        overseasStockQty: 0,
        overseasReturnedQty: 0,
        overseasLostQty: 0,
        overseasReconciliationDate: '',
        overseasWarehouseReceiptNo: '',
        remarks: '平台订单、商业发票、出口报关单、运输单据及银行收汇回单已完成逐项核对，业务资料归档完整。'
      }
    };

    /*
     * ================================================================
     * 三、HS 商品编码退税政策关注表
     * ================================================================
     *
     * 适用范围：2025—2027 年出口退税风险初筛与模拟测算。
     *
     * prefix：
     *   商品编码匹配前缀，使用字符串保存。
     *
     * maxRebateRate2026 / maxRebateRate2027：
     *   对应年度政策调整生效后的模拟筛查阈值。
     *   如年内存在政策调整，必须结合 policyNote 中的生效日期判断，
     *   不得直接将调整后的阈值追溯应用于此前出口的货物。
     *
     * 注意：
     *   四位 HS 前缀覆盖的商品范围可能大于政策附件列明的范围。
     *   已取消退税不等同于取消增值税征税，也不等同于自动适用免税。
     *   涉及未来政策的情景参数仅用于风险测算，不作为政策已发布的证明。
     *   正式业务应以完整商品编码、出口日期、适用政策附件及有效税率库为准。
     */

    var HS_POLICY_WATCHLIST = [
      {
        prefix: '8507',
        name: '锂电池/储能电池模组',
        maxRebateRate2026: 0.06,
        maxRebateRate2027: 0,
        policyNote: '对政策清单所列电池产品，2026年4月1日至12月31日按6%退税率上限筛查，2027年1月1日起按取消出口退税（0%）筛查；此前出口及非清单商品应按对应期间的实际政策核定。'
      },
      {
        prefix: '8541',
        name: '光伏电池及组件',
        maxRebateRate2026: 0,
        maxRebateRate2027: 0,
        policyNote: '对政策清单所列光伏电池及组件，自2026年4月1日起按取消出口退税（0%）筛查；该编码前缀还包含其他半导体器件，须核对具体商品编码及政策附件。'
      },
      {
        prefix: '7604',
        name: '铝材制品（铝条、杆及型材）',
        maxRebateRate2026: 0,
        maxRebateRate2027: 0,
        policyNote: '对取消出口退税清单所列铝条、杆及型材，自2024年12月1日起按取消出口退税（0%）筛查，2025—2027年业务应持续核对具体税号及后续政策变化。'
      },
      {
        prefix: '7606',
        name: '铝材制品（铝板、片及带材）',
        maxRebateRate2026: 0,
        maxRebateRate2027: 0,
        policyNote: '对取消出口退税清单所列铝板、片及带材，自2024年12月1日起按取消出口退税（0%）筛查，实际范围须结合材质、规格、完整商品编码及政策附件确认。'
      },
      {
        prefix: '7409',
        name: '铜材制品（铜板、片及带材）',
        maxRebateRate2026: 0,
        maxRebateRate2027: 0,
        policyNote: '对取消出口退税清单所列铜材制品，自2024年12月1日起按取消出口退税（0%）筛查，具体商品范围及适用税务处理须按有效政策复核。'
      },
      {
        prefix: '8703',
        name: '新能源汽车整车',
        maxRebateRate2026: 0.13,
        maxRebateRate2027: 0.09,
        policyNote: '模拟政策情景：假设适用范围内的新能源汽车整车自2027年4月1日起由13%下调至9%，此前按13%测算；该调整参数未经正式政策核验，不能作为实际申报依据，且8703项下并非全部为新能源汽车。'
      }
    ];

    /*
     * ================================================================
     * 四、贸易合规术语词典
     * ================================================================
     *
     * 每条释义均采用单句表达，可直接用于悬浮提示及合规说明。
     */

    var GLOSSARY = {
      CI: '商业发票（Commercial Invoice）是出口方向买方出具的交易凭证，列明商品、数量、单价、总金额及成交条件，是报关和结算的重要依据。',

      PL: '装箱单（Packing List）用于说明货物如何包装以及每批货物的数量、件数、毛重、净重和体积，便于运输、查验及收货核对。',

      BL: '提单（Bill of Lading）是承运人签发的货物收据及运输合同证明，部分类型的提单还具有凭单提货和转让货权的功能。',

      LC: '信用证（Letter of Credit）是开证行依据信用证条款对相符交单作出的独立付款承诺，单据不符可能导致拒付或延迟收款。',

      '9710': '9710 是跨境电子商务企业对企业直接出口的海关监管方式，适用于境内企业通过跨境电商平台与境外企业达成交易后直接出口货物的业务。',

      '9810': '9810 是跨境电子商务出口海外仓的海关监管方式，企业先将货物出口至海外仓，再通过跨境电商平台实现销售并由海外仓配送。',

      '0110': '0110 是一般贸易的海关监管方式代码，通常用于境内具有进出口经营资格的企业开展一般性货物进出口交易。',

      threeFlow: '三流合一是指交易及发票资料、货物运输及报关记录、银行收付款记录能够相互印证，存在差异时应有真实完整的业务凭证支持。',

      hsCode: 'HS 商品编码是海关对商品进行归类管理的编码，具体归类会影响申报要素、监管条件、税率及出口退税政策的适用。',

      freightTerms: '运费支付条款用于说明运输费用由谁在何时支付，其中 FREIGHT PREPAID 表示运费预付，FREIGHT COLLECT 表示运费到付。',

      vatInvoice: '增值税发票是记录境内购销交易及税额的重要凭证，出口企业需核对发票品名、数量、金额、税率和状态以支持合规税务处理。',

      exchangeCost: '出口换汇成本是取得每单位外汇收入所耗用的人民币净成本，通常以扣除预计退税后的人民币出口成本除以对应的外币离岸收入计算。',

      grossNetWeight: '毛重是货物连同包装的总重量，净重是扣除包装后的货物重量，因此同一批货物的净重不应超过毛重。',

      fobDecomposition: 'FOB 离岸价还原是将成交金额中包含的国际运费、保险费及其他应调整费用按实际业务扣除或调整，以取得可用于申报核对和换汇成本测算的离岸金额。'
    };

    /*
     * ================================================================
     * 五、单证字段中文标签
     * ================================================================
     *
     * 支持三种标签访问方式：
     *
     * DOC_FIELD_LABELS.ci
     * DOC_FIELD_LABELS.totalAmount
     * DOC_FIELD_LABELS['ci.totalAmount']
     *
     * 通用字段提供默认名称，完整路径提供对应单证的业务语义。
     * 对所有案例字段自动补齐完整路径，避免表单及差异视图显示原始键名。
     */

    var DOC_FIELD_LABELS = {
      // 单证区段
      meta: '业务概览',
      ci: '商业发票（CI）',
      pl: '装箱单（PL）',
      bl: '海运提单（B/L）',
      customs: '出口报关单',
      vatInvoice: '增值税发票（数电票）',
      settlement: '结算、收汇与业务台账',

      // 业务概览
      id: '业务案例编号',
      title: '业务案例名称',
      description: '业务背景',
      dataNotice: '数据性质',
      tradeMode: '贸易业务模式',
      scenario: '业务场景',
      industry: '所属行业',
      difficulty: '风险等级',
      businessDate: '业务审核基准日',
      currency: '交易币种',
      exchangeRate: '折算汇率（人民币/外币）',
      exporterName: '出口企业英文名称',
      exporterNameCn: '出口企业中文名称',
      destinationCountry: '运抵国（地区）',
      tags: '业务标签',
      reviewFocus: '重点审核事项',
      isBaseline: '是否为标准对照单',

      // 交易主体
      sellerName: '卖方名称',
      buyerName: '买方名称',
      buyerAddress: '买方地址',
      shipperName: '托运人',
      consigneeName: '收货人',
      notifyParty: '通知人',
      domesticConsignor: '境内发货人',
      overseasConsignee: '境外收货人',
      payerName: '实际付款人',
      beneficiaryName: '收款人名称',

      // 单证识别与日期
      invoiceNo: '发票号码',
      invoiceDate: '开票日期',
      contractNo: '合同协议号',
      packingListNo: '装箱单号',
      packingDate: '装箱日期',
      blNo: '提单号码',
      issueDate: '签发日期',
      shippedOnBoardDate: '实际装船日期',
      declarationNo: '海关报关单号',
      declarationDate: '申报日期',
      exportDate: '出口日期',

      // 商品及金额
      productNameEn: '英文商品名称',
      productNameCn: '中文商品名称',
      specification: '规格型号',
      hsCode: '海关商品编码（HS Code）',
      quantity: '商品数量',
      unit: '计量单位',
      unitPrice: '成交单价（外币）',
      totalAmount: '成交总金额（外币）',
      unitPriceForeign: '申报单价（外币）',
      declaredTotalForeign: '报关成交总价（外币）',
      countryOfOrigin: '原产国（地区）',
      domesticSource: '境内货源地',

      // 成交条件及运输费用
      incoterm: '成交方式（Incoterms）',
      incotermPlace: '贸易术语指定地点',
      paymentTerms: '付款条件',
      freightTerms: '运费支付条款',
      freightForeign: '国际运费（外币）',
      insuranceForeign: '国际保险费（外币）',
      otherChargesForeign: '其他调整费用（外币）',
      fobAmountForeign: 'FOB 离岸金额（外币）',

      // 包装与重量
      packages: '包装件数',
      packageType: '包装种类',
      unitsPerPackage: '每件包装内装数量',
      grossWeightKg: '毛重（kg）',
      netWeightKg: '净重（kg）',
      volumeCbm: '体积（m³）',
      shippingMarks: '运输唛头',

      // 运输信息
      portOfLoading: '装货港',
      portOfDischarge: '卸货港',
      placeOfDelivery: '最终交货地点',
      carrierName: '承运人',
      vesselName: '船名',
      voyageNo: '航次',
      containerNo: '集装箱号',
      sealNo: '封志号',
      originalCopies: '正本提单份数',
      transportMode: '运输方式',

      // 海关监管
      customsCode: '海关监管方式代码',
      customsModeName: '海关监管方式名称',
      customsOffice: '申报海关',
      overseasWarehouseCode: '海外仓备案/识别编号',
      overseasWarehouseName: '海外仓名称',
      overseasWarehouseCountry: '海外仓所在国（地区）',

      // 增值税发票
      invoiceType: '发票类型',
      amountExclTaxRmb: '不含税金额（人民币）',
      taxRate: '增值税税率',
      taxAmountRmb: '增值税税额（人民币）',
      totalAmountRmb: '价税合计（人民币）',
      rebateRate: '申报出口退税率',
      invoiceStatus: '发票状态',
      verificationStatus: '发票勾选确认状态',

      // 资金结算
      paymentMethod: '结算方式',
      settlementStatus: '结算状态',
      contractAmountForeign: '合同金额（外币）',
      expectedForeign: '应收金额（外币）',
      receivedForeign: '实际收汇金额（外币）',
      receiptDate: '收汇日期',
      bankReference: '银行交易流水号',
      bankFeeForeign: '银行手续费（外币）',

      // 信用证
      lcNo: '信用证编号',
      lcIssueDate: '信用证开立日期',
      lcIssuingBank: '信用证开证行',
      lcApplicantName: '信用证申请人',
      lcBeneficiaryName: '信用证受益人',
      lcCurrency: '信用证币种',
      lcAmountForeign: '信用证金额（外币）',
      lcTolerancePct: '信用证金额允许浮动比例（%）',
      lcLatestShipmentDate: '信用证最迟装运日',
      lcExpiryDate: '信用证有效期截止日',
      lcPresentationDays: '信用证交单期限（天）',
      lcPortOfLoading: '信用证指定装货港',
      lcPortOfDischarge: '信用证指定卸货港',
      lcIncoterm: '信用证约定成交方式',
      lcFreightTerms: '信用证约定运费条款',

      // 跨境电商平台
      platformName: '跨境电商平台名称',
      platformOrderNo: '跨境电商平台订单号',
      platformOrderDate: '平台订单日期',
      platformOrderAmountForeign: '平台电子订单金额（外币）',

      // 海外仓台账
      overseasInboundQty: '海外仓实际入库数量',
      overseasSoldQty: '海外仓累计销售数量',
      overseasStockQty: '海外仓期末在库数量',
      overseasReturnedQty: '海外仓累计退运出库数量',
      overseasLostQty: '海外仓累计确认损耗数量',
      overseasReconciliationDate: '海外仓对账截止日',
      overseasWarehouseReceiptNo: '海外仓入库凭证号',

      // 补充说明
      remarks: '业务备注',

      // 业务概览专属标签
      'meta.id': '案例唯一标识',
      'meta.title': '业务案例名称',
      'meta.description': '业务背景说明',
      'meta.dataNotice': '数据来源及性质',
      'meta.tradeMode': '贸易模式标识',
      'meta.scenario': '合规审核场景',
      'meta.industry': '出口商品所属行业',
      'meta.difficulty': '案例风险等级',
      'meta.businessDate': '合规审核基准日',
      'meta.currency': '业务记账外币',
      'meta.exchangeRate': '业务参考汇率（人民币/外币）',
      'meta.exporterName': '出口企业英文全称',
      'meta.exporterNameCn': '出口企业中文全称',
      'meta.destinationCountry': '出口目的国（地区）',
      'meta.tags': '案例业务标签',
      'meta.reviewFocus': '重点审核事项',
      'meta.isBaseline': '合规标准对照标识',

      // 商业发票专属标签
      'ci.invoiceNo': '商业发票号',
      'ci.invoiceDate': '商业发票日期',
      'ci.contractNo': '商业发票关联合同号',
      'ci.sellerName': '商业发票卖方',
      'ci.buyerName': '商业发票买方',
      'ci.buyerAddress': '合同买方地址',
      'ci.productNameEn': '发票英文品名',
      'ci.productNameCn': '发票中文品名',
      'ci.specification': '发票商品规格型号',
      'ci.hsCode': '商业发票商品编码',
      'ci.quantity': '商业发票数量',
      'ci.unit': '商业发票计量单位',
      'ci.unitPrice': '商业发票单价（外币）',
      'ci.totalAmount': '商业发票总金额（外币）',
      'ci.currency': '商业发票币种',
      'ci.incoterm': '商业发票成交方式',
      'ci.incotermPlace': '成交方式指定地点',
      'ci.portOfLoading': '商业发票装货港',
      'ci.portOfDischarge': '商业发票卸货港',
      'ci.countryOfOrigin': '商业发票原产国（地区）',
      'ci.paymentTerms': '商业发票付款条件',
      'ci.shippingMarks': '商业发票唛头',

      // 装箱单专属标签
      'pl.packingListNo': '装箱单编号',
      'pl.packingDate': '装箱单日期',
      'pl.invoiceNo': '装箱单关联商业发票号',
      'pl.contractNo': '装箱单关联合同号',
      'pl.sellerName': '装箱单卖方',
      'pl.buyerName': '装箱单买方',
      'pl.productNameEn': '装箱单英文品名',
      'pl.productNameCn': '装箱单中文品名',
      'pl.specification': '装箱商品规格型号',
      'pl.hsCode': '装箱单商品编码',
      'pl.quantity': '装箱单商品总数量',
      'pl.unit': '装箱单计量单位',
      'pl.packages': '装箱单总件数',
      'pl.packageType': '装箱单包装种类',
      'pl.unitsPerPackage': '每箱/托内装数量',
      'pl.grossWeightKg': '装箱单毛重（kg）',
      'pl.netWeightKg': '装箱单净重（kg）',
      'pl.volumeCbm': '装箱单总体积（m³）',
      'pl.portOfLoading': '装箱单装货港',
      'pl.portOfDischarge': '装箱单卸货港',
      'pl.shippingMarks': '装箱单唛头',

      // 海运提单专属标签
      'bl.blNo': '海运提单号',
      'bl.issueDate': '提单签发日期',
      'bl.shippedOnBoardDate': '提单已装船日期',
      'bl.shipperName': '提单托运人',
      'bl.consigneeName': '提单收货人',
      'bl.notifyParty': '提单通知人',
      'bl.carrierName': '海运承运人',
      'bl.vesselName': '运输船名',
      'bl.voyageNo': '运输航次',
      'bl.containerNo': '提单集装箱号',
      'bl.sealNo': '提单封志号',
      'bl.portOfLoading': '提单装货港',
      'bl.portOfDischarge': '提单卸货港',
      'bl.placeOfDelivery': '提单最终交货地点',
      'bl.freightTerms': '提单运费支付条款',
      'bl.productNameEn': '提单货物描述',
      'bl.packages': '提单总件数',
      'bl.packageType': '提单包装种类',
      'bl.grossWeightKg': '提单毛重（kg）',
      'bl.volumeCbm': '提单总体积（m³）',
      'bl.shippingMarks': '提单运输唛头',
      'bl.originalCopies': '正本提单份数',

      // 出口报关单专属标签
      'customs.declarationNo': '出口报关单海关编号',
      'customs.declarationDate': '报关申报日期',
      'customs.exportDate': '报关单出口日期',
      'customs.customsCode': '海关监管方式代码',
      'customs.customsModeName': '监管方式中文名称',
      'customs.customsOffice': '出口申报海关',
      'customs.domesticConsignor': '报关单境内发货人',
      'customs.overseasConsignee': '报关单境外收货人',
      'customs.contractNo': '报关合同协议号',
      'customs.invoiceNo': '报关关联商业发票号',
      'customs.blNo': '报关关联提运单号',
      'customs.productNameCn': '报关商品中文名称',
      'customs.productNameEn': '报关商品英文名称',
      'customs.specification': '报关商品规格型号',
      'customs.hsCode': '报关商品编码（HS Code）',
      'customs.quantity': '报关成交数量',
      'customs.unit': '报关成交计量单位',
      'customs.unitPriceForeign': '报关成交单价（外币）',
      'customs.declaredTotalForeign': '报关成交总价（外币）',
      'customs.currency': '报关成交币制',
      'customs.incoterm': '报关成交方式',
      'customs.freightForeign': '报关国际运费（外币）',
      'customs.insuranceForeign': '报关国际保险费（外币）',
      'customs.otherChargesForeign': '报关其他调整费用（外币）',
      'customs.fobAmountForeign': '报关折算离岸价（外币）',
      'customs.exchangeRate': '报关折算汇率（人民币/外币）',
      'customs.packages': '报关件数',
      'customs.packageType': '报关包装种类',
      'customs.grossWeightKg': '报关毛重（kg）',
      'customs.netWeightKg': '报关净重（kg）',
      'customs.volumeCbm': '报关关联货物体积（m³）',
      'customs.portOfLoading': '报关装货港',
      'customs.portOfDischarge': '报关指运港',
      'customs.destinationCountry': '报关运抵国（地区）',
      'customs.countryOfOrigin': '报关原产国（地区）',
      'customs.domesticSource': '境内货源地',
      'customs.transportMode': '海关运输方式',
      'customs.platformOrderNo': '报关关联电子订单号',
      'customs.overseasWarehouseCode': '海外仓备案/识别编号',
      'customs.overseasWarehouseName': '申报关联海外仓名称',
      'customs.overseasWarehouseCountry': '海外仓所在国（地区）',

      // 增值税发票专属标签
      'vatInvoice.invoiceNo': '增值税发票号码',
      'vatInvoice.invoiceDate': '增值税发票开具日期',
      'vatInvoice.invoiceType': '增值税发票类型',
      'vatInvoice.sellerName': '进项发票销售方',
      'vatInvoice.buyerName': '进项发票购买方',
      'vatInvoice.productNameCn': '进项发票开票品名',
      'vatInvoice.specification': '进项发票规格型号',
      'vatInvoice.hsCode': '购进商品关联海关编码',
      'vatInvoice.quantity': '进项发票商品数量',
      'vatInvoice.unit': '进项发票计量单位',
      'vatInvoice.amountExclTaxRmb': '进项发票不含税金额（元）',
      'vatInvoice.taxRate': '进项增值税税率',
      'vatInvoice.taxAmountRmb': '进项增值税税额（元）',
      'vatInvoice.totalAmountRmb': '进项发票价税合计（元）',
      'vatInvoice.rebateRate': '拟申报出口退税率',
      'vatInvoice.invoiceStatus': '增值税发票状态',
      'vatInvoice.verificationStatus': '发票用途勾选确认状态',

      // 结算及收汇专属标签
      'settlement.paymentMethod': '贸易结算方式',
      'settlement.settlementStatus': '当前结算状态',
      'settlement.currency': '收汇结算币种',
      'settlement.exchangeRate': '结算参考汇率（人民币/外币）',
      'settlement.contractAmountForeign': '出口合同金额（外币）',
      'settlement.expectedForeign': '本期应收外汇金额',
      'settlement.receivedForeign': '银行实际收汇金额',
      'settlement.receiptDate': '银行收汇入账日期',
      'settlement.payerName': '银行回单实际付款人',
      'settlement.beneficiaryName': '银行回单收款人',
      'settlement.bankReference': '银行收汇流水号',
      'settlement.bankFeeForeign': '本笔银行手续费（外币）',

      // 信用证专属标签
      'settlement.lcNo': '信用证号码（L/C No.）',
      'settlement.lcIssueDate': '信用证开立日期',
      'settlement.lcIssuingBank': '信用证开证银行',
      'settlement.lcApplicantName': '信用证开证申请人',
      'settlement.lcBeneficiaryName': '信用证受益人',
      'settlement.lcCurrency': '信用证规定币种',
      'settlement.lcAmountForeign': '信用证规定金额（外币）',
      'settlement.lcTolerancePct': '信用证金额允许浮动比例（%）',
      'settlement.lcLatestShipmentDate': '信用证最迟装运日期',
      'settlement.lcExpiryDate': '信用证到期日期',
      'settlement.lcPresentationDays': '信用证规定交单期限（天）',
      'settlement.lcPortOfLoading': '信用证规定装货港',
      'settlement.lcPortOfDischarge': '信用证规定卸货港',
      'settlement.lcIncoterm': '信用证规定成交方式',
      'settlement.lcFreightTerms': '信用证规定运费条款',

      // 平台及海外仓专属标签
      'settlement.platformName': '跨境电子商务平台名称',
      'settlement.platformOrderNo': '平台原始电子订单号',
      'settlement.platformOrderDate': '平台电子订单生成日期',
      'settlement.platformOrderAmountForeign': '平台电子订单总金额（外币）',
      'settlement.overseasInboundQty': '海外仓实际入库数量',
      'settlement.overseasSoldQty': '海外仓累计已售数量',
      'settlement.overseasStockQty': '海外仓对账日在库数量',
      'settlement.overseasReturnedQty': '海外仓累计退运出库数量',
      'settlement.overseasLostQty': '海外仓累计确认损耗数量',
      'settlement.overseasReconciliationDate': '海外仓库存核对截止日期',
      'settlement.overseasWarehouseReceiptNo': '海外仓入库回执编号',
      'settlement.remarks': '收汇及业务台账备注'
    };

    /*
     * 为统一数据结构建立完整的字段标签映射。
     * 已配置的单证专属标签优先于通用字段标签。
     */

    function completeFieldLabels(bundle) {
      Object.keys(bundle).forEach(function (sectionKey) {
        var section = bundle[sectionKey];

        if (!section || typeof section !== 'object' || Array.isArray(section)) {
          return;
        }

        Object.keys(section).forEach(function (fieldKey) {
          var fieldPath = sectionKey + '.' + fieldKey;

          if (
            !Object.prototype.hasOwnProperty.call(DOC_FIELD_LABELS, fieldPath) &&
            Object.prototype.hasOwnProperty.call(DOC_FIELD_LABELS, fieldKey)
          ) {
            DOC_FIELD_LABELS[fieldPath] = DOC_FIELD_LABELS[fieldKey];
          }
        });
      });
    }

    CASES.forEach(completeFieldLabels);
    completeFieldLabels(CLEAN_BASELINE_CASE);

    /*
     * ================================================================
     * 六、统一数据接口
     * ================================================================
     *
     * 浏览器：
     *   window.TradeDocGuard.Cases.CASES
     *   window.TradeDocGuard.Cases.CLEAN_BASELINE_CASE
     *   window.TradeDocGuard.Cases.HS_POLICY_WATCHLIST
     *   window.TradeDocGuard.Cases.GLOSSARY
     *   window.TradeDocGuard.Cases.DOC_FIELD_LABELS
     *
     * Node.js：
     *   var Cases = require('./js/cases.js');
     *
     * 编辑单证时建议先复制案例对象，避免修改原始对照数据。
     */

    return {
      CASES: CASES,
      CLEAN_BASELINE_CASE: CLEAN_BASELINE_CASE,
      HS_POLICY_WATCHLIST: HS_POLICY_WATCHLIST,
      GLOSSARY: GLOSSARY,
      DOC_FIELD_LABELS: DOC_FIELD_LABELS
    };
  }
);