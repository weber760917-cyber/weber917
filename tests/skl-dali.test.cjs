const test = require('node:test');
const assert = require('node:assert/strict');
const dali = require('../assets/skl-dali.js');

test('minimum sums follow each age boundary, whole-unit rounding and both currencies', () => {
  const cases = [[15,1900000],[30,1900000],[31,1600000],[40,1600000],
    [41,1400000],[50,1400000],[51,1200000],[60,1200000],[61,1100000],
    [65,1100000],[70,1100000],[71,1020000],[80,1020000]];
  for (const [age, sum] of cases) assert.equal(dali.basicAmount(1000000,age), sum);
  assert.equal(dali.basicAmount(15000,80,'USD'),15300);
  assert.equal(dali.basicAmount(500001,45),700002);
  assert.throws(()=>dali.basicAmount(499999,45),/首次保費/);
  assert.throws(()=>dali.basicAmount(1000000,14),/投保年齡/);
  assert.throws(()=>dali.basicAmount(1000000,81),/投保年齡/);
  assert.throws(()=>dali.basicAmount(300000000,30),/基本保額/);
});
test('admin waiver uses premiums minus withdrawals, independently of account market value', () => {
  assert.equal(dali.adminFee(3000000,0),0);
  assert.equal(dali.adminFee(3000000,1),100);
  assert.equal(dali.adminFee(2999999,0),100);
  assert.equal(dali.adminFee(100000,0,'USD'),0);
  assert.equal(dali.adminFee(100000,1,'USD'),3);
});
test('first-year account fee, male/female mortality and currency loan limits', () => {
  const options = {year:1,age:45,sex:'male',accountValue:1000000,basic:1400000,paidPremiums:1000000};
  const male = dali.monthlyCost(options);
  assert.equal(male.account,1700);
  assert.equal(male.admin,100);
  assert.ok(Math.abs(male.insurance-80.4)<1e-8);
  assert.ok(Math.abs(male.total-1880.4)<1e-8);
  assert.equal(male.loanLimit,600000);
  const female = dali.monthlyCost({...options,sex:'female',year:2});
  assert.equal(female.account,0);
  assert.equal(female.insurance,34);
  assert.equal(dali.monthlyCost({...options,accountValue:1500000}).insurance,0);
  assert.equal(dali.monthlyCost({...options,currency:'USD'}).loanLimit,200000);
});
test('surrender and withdrawals have the supplied 7/5/3/3/0 schedule', () => {
  assert.deepEqual([1,2,3,4,5,20].map(dali.surrenderRate),[.07,.05,.03,.03,0,0]);
});
test('projection charges all 12 first-year fees and insurance without inventing returns', () => {
  const projection = dali.project({premium:3000000,age:45,sex:'male',incomeShare:1});
  for (const year of [5,10,20]) {
    const s = projection.snapshots[year];
    assert.ok(s.income < 3000000);
    assert.equal(s.growth,0);
    assert.equal(s.dividends,0);
    assert.ok(Math.abs(s.income+s.fees-3000000)<1e-6);
    assert.ok(s.insurance>0);
  }
  assert.ok(projection.snapshots[20].insurance>projection.snapshots[5].insurance);
});
test('fees paid from income units reduce later dividends; depleted accounts stop paying', () => {
  const result = dali.project({premium:500000,age:80,sex:'male',incomeShare:1,
    monthlyIncomeRate:.01,monthlyIncomeNavReturn:-.15});
  assert.ok(result.snapshots[20].depletedMonth>0);
  assert.equal(result.snapshots[20].income,0);
  assert.equal(result.snapshots[20].dividends,result.snapshots[10].dividends);
  const a = dali.project({premium:1000000,age:45,sex:'male',incomeShare:1,monthlyIncomeRate:.01});
  assert.ok(a.snapshots[5].dividends < 600000);
});
