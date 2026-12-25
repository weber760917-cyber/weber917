(function (root) {
  'use strict';

  // Source: 2026/10/27 acceptance rules, pp. 1-8; 11510 training, pp. 6, 8-13.
  // Monthly standard-life cost per 10,000 of net amount at risk, ages 15-110.
  var rates = {"male":[0.25,0.28,0.32,0.34,0.36,0.36,0.37,0.38,0.39,0.39,0.41,0.42,0.43,0.45,0.47,0.55,0.58,0.62,0.67,0.73,0.81,0.89,0.97,1.06,1.16,1.27,1.39,1.51,1.64,1.78,2.01,2.17,2.34,2.52,2.71,2.89,3.1,3.32,3.56,3.82,4.22,4.51,4.84,5.19,5.57,6.22,6.67,7.18,7.74,8.37,9.39,10.19,11.12,12.18,13.36,15.42,16.86,18.43,20.14,22.02,23.9,26.17,28.66,31.41,34.4,37.65,41.15,44.93,49.04,53.53,58.46,63.9,69.89,76.25,82.96,90.68,99.6,108.45,118.1,128.61,140.07,152.57,166.19,181.04,197.23,214.87,233.56,252.82,273.28,294.95,317.8,352.52,390.26,427.12,465.49,833.33],"female":[0.11,0.12,0.13,0.14,0.15,0.15,0.16,0.16,0.17,0.17,0.2,0.21,0.22,0.23,0.24,0.26,0.28,0.3,0.32,0.34,0.37,0.4,0.43,0.46,0.5,0.55,0.59,0.64,0.69,0.74,0.85,0.91,0.98,1.05,1.13,1.19,1.27,1.37,1.46,1.56,1.8,1.92,2.06,2.22,2.41,2.77,3.0,3.27,3.57,3.91,4.67,5.12,5.66,6.27,6.97,8.1,9.0,10.04,11.21,12.54,13.61,15.26,17.12,19.18,21.47,23.99,26.76,29.82,33.22,37.01,41.28,46.09,51.51,57.6,64.4,71.99,80.42,89.76,100.11,111.53,124.14,138.04,153.31,170.05,188.36,208.32,229.99,253.43,278.66,305.67,334.39,374.03,415.61,463.77,516.22,833.33]};
  var currencies = {
    TWD: { first: 500000, additional: 10000, maxPremium: 300000000,
      minBasic: 510000, maxBasic: 300000000, admin: 100, waiver: 3000000,
      loan: 0.60, transfer: 500, code: 'TVLAAN' },
    USD: { first: 15000, additional: 350, maxPremium: 10000000,
      minBasic: 15300, maxBasic: 10000000, admin: 3, waiver: 100000,
      loan: 0.20, transfer: 15, code: 'UVLAAN' }
  };

  function rules(currency) {
    var result = currencies[currency || 'TWD'];
    if (!result) throw new Error('不支援的保單幣別');
    return result;
  }
  function ratio(age) {
    if (!Number.isInteger(age) || age < 15 || age > 110) throw new Error('保險年齡須為 15 至 110 歲的整數');
    return age <= 30 ? 1.9 : age <= 40 ? 1.6 : age <= 50 ? 1.4
      : age <= 60 ? 1.2 : age <= 70 ? 1.1 : age <= 90 ? 1.02 : 1;
  }
  function basicAmount(premium, age, currency) {
    var c = rules(currency);
    if (!Number.isInteger(age) || age < 15 || age > 80) throw new Error('超吉大利投保年齡為 15 足歲至 80 歲');
    if (!Number.isFinite(premium) || premium < c.first || premium > c.maxPremium)
      throw new Error('首次保費須介於 ' + c.first.toLocaleString() + ' 與 ' + c.maxPremium.toLocaleString() + ' ' + (currency || 'TWD'));
    // Integer percentage avoids floating-point over-rounding at exact whole amounts.
    var basic = Math.max(c.minBasic, Math.ceil(premium * Math.round(ratio(age) * 100) / 100));
    if (basic > c.maxBasic) throw new Error('依年齡計算的基本保額已超過本險上限，請降低首次保費');
    return basic;
  }
  function adminFee(paidPremiums, withdrawals, currency) {
    return paidPremiums - withdrawals >= rules(currency).waiver ? 0 : rules(currency).admin;
  }
  function monthlyCost(options) {
    var c = rules(options.currency);
    if (!Number.isFinite(options.accountValue) || options.accountValue < 0) throw new Error('帳戶價值不可為負數');
    if (!Number.isInteger(options.year) || options.year < 1) throw new Error('保單年度須為正整數');
    if (!Number.isInteger(options.age) || options.age < 15 || options.age > 110) throw new Error('保險成本年齡超出費率表範圍');
    if (options.sex !== 'male' && options.sex !== 'female') throw new Error('請選擇費率表性別');
    var account = options.year === 1 ? options.accountValue * 0.0017 : 0;
    var admin = adminFee(options.paidPremiums, options.withdrawals || 0, options.currency);
    var netRisk = Math.max(0, options.basic - (options.insuranceDeduction || 0) - options.accountValue);
    var insurance = netRisk * rates[options.sex][options.age - 15] / 10000;
    return { account: account, admin: admin, insurance: insurance, total: account + admin + insurance,
      netRisk: netRisk, loanLimit: options.accountValue * c.loan };
  }
  function surrenderRate(year) {
    if (!Number.isInteger(year) || year < 1) throw new Error('保單年度須為正整數');
    return [0.07, 0.05, 0.03, 0.03, 0][Math.min(year - 1, 4)];
  }
  function project(options) {
    var premium = options.premium, age = options.age;
    var basic = basicAmount(premium, age, options.currency);
    var share = options.incomeShare;
    if (!Number.isFinite(share) || share < 0 || share > 1) throw new Error('基金配置比例須介於 0 與 1');
    var inc = premium * share, growth = premium - inc, units = 1, dividends = 0;
    var fees = 0, insurance = 0, depletedMonth = null, snapshots = {};
    var shock = options.shock || 0;
    var incomeRate = options.monthlyIncomeRate || 0;
    var navReturn = options.monthlyIncomeNavReturn || 0;
    var growthReturn = options.monthlyGrowthReturn || 0;
    if (![shock, incomeRate, navReturn, growthReturn].every(Number.isFinite)
      || shock < -1 || incomeRate < 0 || navReturn < -1 || growthReturn < -1)
      throw new Error('試算報酬假設不正確');
    for (var month = 0; month < 240; month++) {
      if (month === 0) { inc *= 1 + shock; growth *= 1 + shock; }
      if (depletedMonth === null) {
        var cost = monthlyCost({ currency: options.currency, year: Math.floor(month / 12) + 1,
          age: age + Math.floor(month / 12), sex: options.sex, accountValue: inc + growth,
          basic: basic, paidPremiums: premium, withdrawals: 0 });
        var available = inc + growth;
        var charged = Math.min(available, cost.total);
        fees += charged;
        insurance += cost.insurance * (cost.total ? charged / cost.total : 0);
        var fromGrowth = Math.min(growth, charged);
        growth -= fromGrowth;
        var fromIncome = Math.min(inc, charged - fromGrowth);
        if (inc > 0) units *= Math.max(0, 1 - fromIncome / inc);
        inc -= fromIncome;
        if (inc + growth <= 0) depletedMonth = month + 1;
        dividends += premium * share * incomeRate * units;
        inc *= 1 + navReturn;
        growth *= 1 + growthReturn;
        if (inc + growth <= 0 && depletedMonth === null) depletedMonth = month + 1;
      }
      if ((month + 1) % 60 === 0 && month + 1 !== 180) {
        var years = (month + 1) / 12;
        snapshots[years] = { income: inc, growth: growth, dividends: dividends, fees: fees,
          insurance: insurance, depletedMonth: depletedMonth,
          annualReturn: (Math.pow((inc + growth + dividends) / premium, 1 / years) - 1) * 100 };
      }
    }
    return { basic: basic, snapshots: snapshots };
  }
  var api = { currencies: currencies, rates: rates, ratio: ratio, basicAmount: basicAmount,
    adminFee: adminFee, monthlyCost: monthlyCost, surrenderRate: surrenderRate, project: project };
  root.SklDali = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
