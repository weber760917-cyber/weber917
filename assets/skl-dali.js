(function(root){
  'use strict';
  // Source: supplied 115.10.27 TWD product description, PDF pages 3-20, 66-90.
  var metadata={"source":{"title":"新光人壽超吉大利變額萬能壽險商品說明書","date":"115.10.27","documentNumber":"115.09.24 商二廣字第0107號","pdfPages":732,"printedPages":729,"scope":"台幣甲型變額萬能壽險","catalogPages":[68,90],"conflicts":[{"field":"第3年度解約及部分提領費率","pdfPages":[8,17],"values":[0.03,0.05]},{"field":"6%報酬範例的首年帳戶管理費","pdfPages":[3,7,16],"note":"範例列0，費用表列每月0.17%；試算依兩處一致的費用表。"}],"sha256":"36272f9999ff97d3ee8a5b58d596fbd9625cae029c04a6922e13ad8ddea703b5"},"links":{"jpm":{"id":380,"type":"共同基金","risk":"RR3","name":"摩根投資基金-JPM多重收益(美元對沖)-A股(穩定月配)(本基金有相當比重投資於非投資等級之高風險債券且配息來源可能為本金)*","currency":"美元","distribution":true,"pdfPage":84,"code":"JF039"},"aling":{"id":39,"type":"共同基金","risk":"RR3","name":"安聯收益成長基金-AMg7月收總收益類股(美元)(月配息)(本基金有相當比重投資於非投資等級之高風險債券且配息來源可能為本金)*","currency":"美元","distribution":true,"pdfPage":69,"code":"AL001"},"mg":{"id":255,"type":"共同基金","risk":"RR3","name":"M&G入息基金A(美元避險月配)F(月配息)(本基金配息來源可能為本金且並無保證收益及配息)*","currency":"美元","distribution":true,"pdfPage":79,"code":"MG002"},"ab":{"id":445,"type":"共同基金","risk":"RR4","name":"聯博-美國成長基金AP(總報酬月配)級別美元(基金之配息來源可能為本金)*","currency":"美元","distribution":true,"pdfPage":87,"code":"AB031"},"blk":{"id":129,"type":"共同基金","risk":"RR3","name":"貝萊德環球資產配置基金A10美元(總報酬穩定配息)(月配息)(基金之配息來源可能為本金)*","currency":"美元","distribution":true,"pdfPage":73,"code":"BR048"},"shz71":{"id":88,"type":"共同基金","risk":"RR4","name":"貝萊德世界科技基金A2美元","currency":"美元","distribution":false,"pdfPage":72,"code":"BR006"},"tlz63":{"id":41,"type":"共同基金","risk":"RR3","name":"安聯收益成長基金-AT累積類股(美元)(本基金有相當比重投資於非投資等級之高風險債券)","currency":"美元","distribution":false,"pdfPage":69,"code":"AL003"}}};
  var rates={"male":[0.25,0.28,0.32,0.34,0.36,0.36,0.37,0.38,0.39,0.39,0.41,0.42,0.43,0.45,0.47,0.55,0.58,0.62,0.67,0.73,0.81,0.89,0.97,1.06,1.16,1.27,1.39,1.51,1.64,1.78,2.01,2.17,2.34,2.52,2.71,2.89,3.1,3.32,3.56,3.82,4.22,4.51,4.84,5.19,5.57,6.22,6.67,7.18,7.74,8.37,9.39,10.19,11.12,12.18,13.36,15.42,16.86,18.43,20.14,22.02,23.9,26.17,28.66,31.41,34.4,37.65,41.15,44.93,49.04,53.53,58.46,63.9,69.89,76.25,82.96,90.68,99.6,108.45,118.1,128.61,140.07,152.57,166.19,181.04,197.23,214.87,233.56,252.82,273.28,294.95,317.8,352.52,390.26,427.12,465.49,833.33],"female":[0.11,0.12,0.13,0.14,0.15,0.15,0.16,0.16,0.17,0.17,0.2,0.21,0.22,0.23,0.24,0.26,0.28,0.3,0.32,0.34,0.37,0.4,0.43,0.46,0.5,0.55,0.59,0.64,0.69,0.74,0.85,0.91,0.98,1.05,1.13,1.19,1.27,1.37,1.46,1.56,1.8,1.92,2.06,2.22,2.41,2.77,3.0,3.27,3.57,3.91,4.67,5.12,5.66,6.27,6.97,8.1,9.0,10.04,11.21,12.54,13.61,15.26,17.12,19.18,21.47,23.99,26.76,29.82,33.22,37.01,41.28,46.09,51.51,57.6,64.4,71.99,80.42,89.76,100.11,111.53,124.14,138.04,153.31,170.05,188.36,208.32,229.99,253.43,278.66,305.67,334.39,374.03,415.61,463.77,516.22,833.33]};
  var terms={first:500000,additional:10000,admin:100,waiver:3000000,loan:0.6,
    freeTransfers:12,transfer:500,minWithdrawal:5000,minBalance:5000,graceDays:30};
  function amount(value,label){if(!Number.isFinite(value)||value<0)throw new Error(label+'須為非負金額');return value;}
  function twd(currency){if(currency&&currency!=='TWD')throw new Error('本份商品說明書只適用台幣保單，不套用美元保單條件');return terms;}
  function ratio(age){
    if(!Number.isInteger(age)||age<15||age>110)throw new Error('保險成本費率表的年齡範圍為15至110歲');
    return age<=30?1.9:age<=40?1.6:age<=50?1.4:age<=60?1.2:age<=70?1.1:age<=90?1.02:1;
  }
  function basicAmount(premium,age,currency,requested){
    twd(currency);ratio(age);
    if(!Number.isFinite(premium)||premium<terms.first)throw new Error('首次保費須至少500,000元');
    var basic=requested===undefined||requested===null||requested===''?Math.ceil(premium*Math.round(ratio(age)*100)/100):Number(requested);
    if(!Number.isSafeInteger(basic)||basic<=0)throw new Error('基本保額須為正整數，且在本頁可精確計算的範圍內');
    return basic;
  }
  function adminFee(paid,withdrawals,currency){twd(currency);amount(paid,'累積保費');amount(withdrawals,'累積部分提領');return paid-withdrawals>=terms.waiver?0:terms.admin;}
  function insuranceDeduction(previous,premium,withdrawal){
    return Math.max(0,amount(previous,'原保險金扣除額')-amount(premium,'本次保費')+amount(withdrawal,'本次部分提領'));
  }
  function monthlyCost(o){
    twd(o.currency);ratio(o.age);
    if(!Number.isInteger(o.year)||o.year<1)throw new Error('保單年度須為正整數');
    if(o.sex!=='male'&&o.sex!=='female')throw new Error('請選擇標準體費率性別');
    var value=amount(o.accountValue,'帳戶價值'),basic=amount(o.basic,'基本保額');
    var deduction=amount(o.insuranceDeduction===undefined?0:o.insuranceDeduction,'保險金扣除額');
    var account=o.year===1?value*.0017:0,admin=adminFee(o.paidPremiums,o.withdrawals||0);
    var risk=Math.max(0,basic-deduction-value),insurance=risk*rates[o.sex][o.age-15]/10000;
    return {account:account,admin:admin,insurance:insurance,total:account+admin+insurance,
      netRisk:risk,deathBenefit:risk+value,loanLimit:value*terms.loan};
  }
  function surrenderRange(year){
    if(!Number.isInteger(year)||year<1)throw new Error('保單年度須為正整數');
    var low=[.07,.05,.03,.03,0][Math.min(year-1,4)];
    return {min:low,max:year===3?.05:low,requiresConfirmation:year===3};
  }
  function surrenderRate(year){var r=surrenderRange(year);return r.requiresConfirmation?null:r.min;}
  function redemptionQuote(value,year){
    amount(value,'帳戶價值');var r=surrenderRange(year);
    return {feeMin:value*r.min,feeMax:value*r.max,netMin:value*(1-r.max),netMax:value*(1-r.min),
      requiresConfirmation:r.requiresConfirmation,excludes:'未計借款本息及未到期保險成本返還'};
  }
  function partialWithdrawal(o){
    amount(o.accountValue,'帳戶價值');amount(o.amount,'提領金額');
    if(o.amount<terms.minWithdrawal||o.accountValue-o.amount<terms.minBalance)
      throw new Error('每次部分提領及提領後剩餘帳戶價值均須至少5,000元');
    var quote=redemptionQuote(o.amount,o.year);
    return Object.assign(quote,{remaining:o.accountValue-o.amount,
      insuranceDeduction:insuranceDeduction(o.insuranceDeduction||0,0,o.amount),
      adminAfter:o.paidPremiums===undefined?null:adminFee(o.paidPremiums,(o.priorWithdrawals||0)+o.amount)});
  }
  function transferFee(count){if(!Number.isInteger(count)||count<0)throw new Error('轉換次數須為非負整數');return Math.max(0,count-terms.freeTransfers)*terms.transfer;}
  function etfReprice(previous,priceNow,priceBefore,days,yearDays){
    amount(previous,'前次重訂價淨值');amount(priceNow,'本次價格');
    if(!(priceBefore>0)||!(days>=0)||![365,366].includes(yearDays))throw new Error('ETF重訂價參數不正確');
    return previous*(priceNow/priceBefore)*(1-.015*days/yearDays);
  }
  function initialInvestment(o){
    var basic=basicAmount(o.premium,o.age,o.currency,o.basic);
    var cost=monthlyCost({year:1,age:o.age,sex:o.sex,accountValue:o.premium,basic:basic,
      paidPremiums:o.premium,withdrawals:0});
    return {basic:basic,cost:cost,invested:Math.max(0,o.premium-cost.total)};
  }
  function project(o){
    if(!Number.isInteger(o.age)||o.age<15||o.age>90)throw new Error('本頁20年試算的年齡範圍為15至90歲，並非商品承保年齡限制');
    var initial=initialInvestment(o),premium=o.premium,share=o.incomeShare;
    if(!Number.isFinite(share)||share<0||share>1)throw new Error('基金配置比例須介於0與1');
    var annual=o.annualReturn===undefined?.02:o.annualReturn;
    var incomeRate=o.monthlyIncomeRate||0;
    if(!Number.isFinite(annual)||annual<=-1||!Number.isFinite(incomeRate)||incomeRate<0)throw new Error('報酬及配息假設不正確');
    var growthRate=Math.pow(1+annual,1/12)-1;
    var inc=initial.invested*share,growth=initial.invested-inc,units=initial.invested/premium;
    var chargedInitial=Math.min(premium,initial.cost.total),initialFraction=initial.cost.total?chargedInitial/initial.cost.total:0;
    var dividends=0,fees=chargedInitial,insurance=initial.cost.insurance*initialFraction;
    var admin=initial.cost.admin*initialFraction,accountFees=initial.cost.account*initialFraction,snapshots={},depletedMonth=null;
    for(var month=0;month<240;month++){
      if(depletedMonth===null){
        if(month>0){
          var cost=monthlyCost({year:Math.floor(month/12)+1,age:o.age+Math.floor(month/12),sex:o.sex,
            accountValue:inc+growth,basic:initial.basic,paidPremiums:premium,withdrawals:0});
          var total=inc+growth,charged=Math.min(total,cost.total),fraction=cost.total?charged/cost.total:0;
          fees+=charged;insurance+=cost.insurance*fraction;admin+=cost.admin*fraction;accountFees+=cost.account*fraction;
          var fromIncome=total?charged*inc/total:0;
          if(inc>0)units*=Math.max(0,1-fromIncome/inc);
          inc=Math.max(0,inc-fromIncome);growth=Math.max(0,growth-(charged-fromIncome));
        }
        if(inc+growth<=1e-8){inc=0;growth=0;units=0;depletedMonth=month+1;}
        else{
          inc*=1+growthRate;growth*=1+growthRate;
          var cash=Math.min(inc,premium*share*incomeRate*units);
          inc=Math.max(0,inc-cash);dividends+=cash;
          if(inc<=1e-8){inc=0;units=0;}
          if(inc+growth<=1e-8){inc=0;growth=0;depletedMonth=month+1;}
        }
      }
      if([60,120,240].includes(month+1)){
        var years=(month+1)/12,value=inc+growth;
        snapshots[years]={income:inc,growth:growth,dividends:dividends,fees:fees,insurance:insurance,
          admin:admin,accountFees:accountFees,depletedMonth:depletedMonth,
          deathBenefit:depletedMonth?null:Math.max(initial.basic,value),surrender:value,
          annualReturn:(Math.pow((value+dividends)/premium,1/years)-1)*100};
      }
    }
    return {basic:initial.basic,initialInvestment:initial.invested,initialCost:initial.cost,
      initialMonthlyDividend:initial.invested*share*incomeRate,annualReturn:annual,snapshots:snapshots};
  }
  var api={source:metadata.source,links:metadata.links,rates:rates,currencies:{TWD:terms},terms:terms,
    ratio:ratio,basicAmount:basicAmount,adminFee:adminFee,insuranceDeduction:insuranceDeduction,
    monthlyCost:monthlyCost,surrenderRate:surrenderRate,surrenderRange:surrenderRange,redemptionQuote:redemptionQuote,
    partialWithdrawal:partialWithdrawal,transferFee:transferFee,etfReprice:etfReprice,initialInvestment:initialInvestment,project:project};
  root.SklDali=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
