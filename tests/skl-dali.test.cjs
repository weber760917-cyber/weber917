const test=require('node:test');
const assert=require('node:assert/strict');
const D=require('../assets/skl-dali.js');
const catalog=require('../assets/skl-dali-catalog.json');
function close(a,b,tolerance=1e-7){assert.ok(Math.abs(a-b)<tolerance,`${a} vs ${b}`);}

test('new source is the TWD description and all 498 named investment classes are indexed',()=>{
  assert.equal(D.source.pdfPages,732);
  assert.equal(D.source.documentNumber,'115.09.24 商二廣字第0107號');
  assert.equal(catalog.count,498);
  assert.deepEqual(catalog.counts,{'委託投資帳戶':10,'貨幣帳戶':2,'共同基金':456,'指數股票型基金':30});
  assert.equal(new Set(catalog.funds.map(f=>f.code)).size,498);
  assert.deepEqual(catalog.funds.map(f=>f.id),Array.from({length:498},(_,i)=>i+1));
  for(const item of catalog.funds){assert.match(item.risk,/^RR[1-5]$/);assert.ok(item.pdfPage>=68&&item.pdfPage<=90);}
  assert.equal(D.links.shz71.pdfPage,72);
  assert.equal(D.links.jpm.code,'JF039');
  assert.equal(D.links.aling.code,'AL001');
  assert.equal(D.links.pima2,undefined);
  assert.equal(D.links.brwt,undefined);
  assert.equal(D.links.tlzr0,undefined);
  assert.throws(()=>D.basicAmount(15000,45,'USD'),/只適用台幣/);
});
test('premiums and illustration sums use disclosed terms without inventing underwriting caps',()=>{
  assert.throws(()=>D.basicAmount(499999,45),/500,000/);
  for(const [age,expected] of [[15,1900000],[30,1900000],[31,1600000],[40,1600000],
    [41,1400000],[50,1400000],[51,1200000],[60,1200000],[61,1100000],[70,1100000],[71,1020000],[90,1020000],[91,1000000]])
    assert.equal(D.basicAmount(1000000,age),expected);
  assert.equal(D.basicAmount(500001,45),700002);
  assert.equal(D.basicAmount(1000000,45,'TWD',2000000),2000000);
  assert.equal(D.basicAmount(300000000,30),570000000);
  assert.throws(()=>D.project({premium:1000000,age:91,sex:'male',incomeShare:0}),/本頁20年試算/);
});
test('administrative waiver depends on cumulative premiums less gross withdrawals',()=>{
  assert.equal(D.adminFee(3000000,0),0);
  assert.equal(D.adminFee(3000000,1),100);
  assert.equal(D.adminFee(2999999,0),100);
  const q=D.partialWithdrawal({accountValue:3500000,amount:5000,year:5,paidPremiums:3000000});
  assert.equal(q.adminAfter,100);
});
test('monthly life cost, initial deduction and insurance deduction follow the description',()=>{
  const input={year:1,age:45,sex:'male',accountValue:1000000,basic:1400000,paidPremiums:1000000};
  const c=D.monthlyCost(input);
  close(c.total,1880.4);close(c.insurance,80.4);
  assert.equal(c.deathBenefit,1400000);assert.equal(c.loanLimit,600000);
  close(D.monthlyCost({...input,sex:'female',year:2}).insurance,34);
  assert.equal(D.monthlyCost({...input,accountValue:1500000}).insurance,0);
  assert.equal(D.insuranceDeduction(0,0,10000),10000);
  assert.equal(D.insuranceDeduction(10000,15000,0),0);
  assert.equal(D.insuranceDeduction(10000,5000,3000),8000);
  const initial=D.initialInvestment({premium:1000000,age:30,sex:'male'});
  close(initial.invested,998150.5);
  assert.equal(initial.basic,1900000);
  close(initial.cost.total+initial.invested,1000000);
});
test('third-year conflicting rates remain a range and never become an authoritative single rate',()=>{
  assert.deepEqual([1,2,3,4,5,20].map(D.surrenderRate),[.07,.05,null,.03,0,0]);
  const q=D.redemptionQuote(1000000,3);
  assert.equal(q.requiresConfirmation,true);assert.equal(q.netMin,950000);assert.equal(q.netMax,970000);
  assert.equal(D.redemptionQuote(1000000,5).netMin,1000000);
  const p=D.partialWithdrawal({accountValue:100000,amount:10000,year:3,insuranceDeduction:5000,paidPremiums:100000});
  assert.equal(p.remaining,90000);assert.equal(p.insuranceDeduction,15000);
  assert.equal(p.netMin,9500);assert.equal(p.netMax,9700);
  assert.throws(()=>D.partialWithdrawal({accountValue:10000,amount:4999,year:5}),/5,000/);
  assert.throws(()=>D.partialWithdrawal({accountValue:9999,amount:5000,year:5}),/5,000/);
});
test('free conversions and ETF repricing reproduce the PDF fee method',()=>{
  assert.equal(D.transferFee(12),0);assert.equal(D.transferFee(13),500);assert.equal(D.transferFee(24),6000);
  close(D.etfReprice(12,489.10,481.40,1,365),12.1914,.00005);
});
test('zero-return ledger conserves premiums and cash dividends are removed from account assets',()=>{
  for(const share of [0,.7,1]){
    const p=D.project({premium:1000000,age:45,sex:'male',incomeShare:share,annualReturn:0,monthlyIncomeRate:.01});
    for(const year of [5,10,20]){
      const r=p.snapshots[year];
      close(r.income+r.growth+r.dividends+r.fees,1000000,.01);
      assert.ok(r.insurance>0);assert.ok(r.fees>=r.insurance);
    }
    assert.ok(p.initialInvestment<1000000);
  }
});
test('declining scenarios lower account values and depleted accounts stop paying without asserting lapse',()=>{
  const project=rate=>D.project({premium:500000,age:80,sex:'male',incomeShare:1,annualReturn:rate,monthlyIncomeRate:.015});
  const up=project(.06),down=project(-.06);
  assert.ok(up.snapshots[5].income>down.snapshots[5].income);
  assert.ok(down.snapshots[20].depletedMonth>0);
  assert.equal(down.snapshots[20].income,0);
  assert.equal(down.snapshots[20].deathBenefit,null);
  assert.equal(down.snapshots[20].dividends,down.snapshots[10].dividends);
});
