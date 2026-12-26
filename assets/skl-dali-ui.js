(function(root){
  'use strict';
  var D=root.SklDali,catalog=null,page=0,loading=null;
  function el(id){return document.getElementById(id);}
  function money(value){return Math.round(value).toLocaleString('zh-TW')+'元';}
  function sex(){return el('wf-dali-sex').value;}
  function requested(){var value=el('wf-dali-basic').value;return value===''?undefined:Number(value);}
  function annualReturn(){return {opt:.06,neu:.02,zero:0,pes:-.06}[root._wfScene||'opt'];}
  function settings(premium,age){
    try{
      if(!Number.isInteger(age)||age<15||age>90)throw new Error('本頁20年試算年齡範圍為15～90歲，並非商品承保年齡限制');
      var basic=D.basicAmount(premium,age,'TWD',requested());
      var initial=D.initialInvestment({premium:premium,age:age,sex:sex(),basic:basic});
      el('wf-dali-info').textContent='試算基本保額 '+money(basic)+'；首月扣費後投資金額約 '+money(initial.invested)+'。';
      el('wf-dali-cost-info').textContent='首月帳戶費 '+money(initial.cost.account)+'＋行政費 '+money(initial.cost.admin)+'＋保險成本 '+initial.cost.insurance.toFixed(2)+'元。';
      return basic;
    }catch(error){el('wf-dali-info').textContent=error.message;el('wf-dali-cost-info').textContent='';return null;}
  }
  function applyPlatform(id){
    var active=id==='skl-dali';
    el('wf-dali-settings').style.display=active?'block':'none';
    el('wf-age').max=active?'90':'80';
    document.querySelectorAll('.wf-inc-check,.wf-grw-check').forEach(function(input){
      var listed=!!D.links[input.value],note=input.parentElement.querySelector('[data-dali-fund-note]');
      if(active&&!listed){
        if(input.dataset.daliSaved===undefined)input.dataset.daliSaved=String(input.checked);
        input.checked=false;input.disabled=true;
      }else{
        input.disabled=false;
        if(!active&&input.dataset.daliSaved!==undefined){input.checked=input.dataset.daliSaved==='true';delete input.dataset.daliSaved;}
      }
      input.parentElement.style.opacity=active&&!listed?'.45':'';
      if(active){
        if(!note){note=document.createElement('div');note.dataset.daliFundNote='';note.style.cssText='font-size:9px;line-height:1.5;color:#94a3b8;margin-top:3px';input.nextElementSibling.appendChild(note);}
        note.textContent=listed?D.links[input.value].risk+' · '+D.links[input.value].code:'本商品未列入此級別';
      }else if(note)note.remove();
    });
    var rotation=el('wf-rotation');
    if(active){if(rotation.dataset.daliSaved===undefined)rotation.dataset.daliSaved=String(rotation.checked);rotation.checked=false;rotation.disabled=true;}
    else{rotation.disabled=false;if(rotation.dataset.daliSaved!==undefined){rotation.checked=rotation.dataset.daliSaved==='true';delete rotation.dataset.daliSaved;}}
    var incCount=document.querySelectorAll('.wf-inc-check:checked').length;
    el('wf-rotation-row').style.display=incCount>=2?'block':'none';
    el('wf-rotation-row').style.opacity=active?'.45':'';
    el('wf-alloc-row').style.display=document.querySelectorAll('.wf-grw-check:checked').length?'block':'none';
    el('wf-dali-availability-note').style.display=active?'block':'none';
    el('wf-dali-breakdown').style.display=active?'block':'none';
    el('wf-zero-scene').style.display=active?'block':'none';
    if(!active&&root._wfScene==='zero')root._wfScene='opt';
    var labels={opt:'📈 樂觀',neu:'📊 中立',zero:'0% 情境',pes:'📉 悲觀'};
    document.querySelectorAll('.wf-sc-btn').forEach(function(button){
      var key=button.dataset.s;if(labels[key])button.textContent=labels[key];
      var selected=key===(root._wfScene||'opt'),cfg=root._WF_SCENE_CFG&&root._WF_SCENE_CFG[root._wfScene||'opt'];
      if(cfg){button.style.background=selected?cfg.bg:'var(--bg)';button.style.borderColor=selected?cfg.bdr:'#e2e8f0';button.style.color=selected?cfg.col:'#374151';}
    });
  }
  function weights(ids,total){
    if(!ids.length)return [];
    if(ids.length>12||total<ids.length)throw new Error('最多12檔，每檔至少1%，並以1%為單位配置');
    return ids.map(function(id,index){return {id:id,percent:Math.floor(total/ids.length)+(index<total%ids.length?1:0)};});
  }
  function allocation(income,growth,percent){
    if(!income.length)percent=0;else if(!growth.length)percent=100;
    var rows=weights(income.map(function(f){return f.id;}),percent).concat(weights(growth.map(function(f){return f.id;}),100-percent));
    el('wf-dali-allocation').textContent='本次配置：'+rows.map(function(row){return D.links[row.id].code+' '+row.percent+'%';}).join('、')+'。';
    var incomeRate=income.reduce(function(sum,f){var row=rows.find(function(r){return r.id===f.id;});return sum+f.rate*(row?row.percent:0);},0);
    return {incomePercent:percent,incomeRate:percent?incomeRate/percent/100:0};
  }
  function breakdown(projection){
    var target=el('wf-dali-breakdown');
    target.innerHTML='<details style="font-size:10px;color:#64748b;line-height:1.7;margin-top:8px"><summary style="cursor:pointer">查看超吉大利費用明細</summary><div style="padding-top:6px">'
      +'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:10px"><thead><tr style="background:#f1f5f9"><th>年期</th><th>累積保單費用</th><th>其中保險成本</th><th>帳戶／解約估值</th></tr></thead><tbody>'
      +[5,10,20].map(function(year){var row=projection.snapshots[year];return '<tr><td style="padding:6px">'+year+'年</td><td>'+money(row.fees)+'</td><td>'+money(row.insurance)+'</td><td>'+money(row.income+row.growth)+'</td></tr>';}).join('')
      +'</tbody></table></div><div style="font-size:10px;color:#64748b;line-height:1.7;margin-top:5px">先扣首月費用再配置；後續費用按帳戶比例扣除（試算假設）。年報酬採說明書情境 '+(projection.annualReturn*100)+'%，配息自帳戶領出、不再投入；配息及費用會減少本金。年化為帳戶加累積領回的簡化換算，未計領回時點。第5年後解約費為0；未計借款及未到期保險成本返還。按月模型不預測實際催告與停效日。</div></div></details>';
  }
  async function openCatalog(details){
    if(!details.open)return;
    if(catalog){renderCatalog();return;}
    if(loading)return loading;
    el('dali-catalog-count').textContent='讀取本份PDF的完整標的名單…';
    loading=fetch('assets/skl-dali-catalog.json?v=description-v3').then(function(response){if(!response.ok)throw new Error('載入失敗');return response.json();}).then(function(data){
      if(data.count!==498||data.funds.length!==498)throw new Error('名單數量不符');
      catalog=data.funds;renderCatalog();
    }).catch(function(){el('dali-catalog-count').textContent='名單暫時無法載入，請重新整理後再試。';loading=null;});
    return loading;
  }
  function renderCatalog(delta){
    if(!catalog)return;
    var query=el('dali-catalog-search').value.normalize('NFKC').replace(/\s+/g,'').toLowerCase(),kind=el('dali-catalog-type').value;
    if(delta===undefined)page=0;else page+=delta;
    var rows=catalog.filter(function(f){return (!kind||kind===f.type)&&(!query||(f.code+f.name+f.currency+f.risk).normalize('NFKC').replace(/\s+/g,'').toLowerCase().includes(query));});
    page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(rows.length/30)-1)));
    var body=el('dali-catalog-body');body.replaceChildren();
    rows.slice(page*30,page*30+30).forEach(function(f){
      var tr=document.createElement('tr');
      [f.code,f.name,f.currency,f.risk,'PDF第'+f.pdfPage+'頁'].forEach(function(value){var cell=document.createElement('td');cell.style.cssText='padding:6px;border-bottom:1px solid #e2e8f0;vertical-align:top';cell.textContent=value;tr.appendChild(cell);});
      body.appendChild(tr);
    });
    el('dali-catalog-count').textContent=rows.length?'顯示 '+(page*30+1)+'～'+Math.min(rows.length,page*30+30)+'／'+rows.length+' 項（本PDF完整名單共498項）':'本PDF名單未找到符合此名稱或級別的標的。';
    el('dali-catalog-prev').disabled=page===0;el('dali-catalog-next').disabled=(page+1)*30>=rows.length;
  }
  function quoteCalculators(){
    if(!el('dali-calc-value'))return;
    try{
      var value=Number(el('dali-calc-value').value),year=Number(el('dali-calc-year').value);
      var type=el('dali-calc-type').value,withdrawal=Number(el('dali-calc-withdraw').value);
      el('dali-calc-withdraw-row').style.display=type==='partial'?'block':'none';
      var q=type==='partial'?D.partialWithdrawal({accountValue:value,amount:withdrawal,year:year}):D.redemptionQuote(value,year);
      var label=type==='partial'?'部分提領可領估值':'解約金估值';
      el('dali-calc-result').textContent=label+'：'+money(q.netMin)+(q.netMin!==q.netMax?'～'+money(q.netMax):'')+(q.requiresConfirmation?'。第3年費率待公司確認，暫顯示3%～5%區間。':'。')+'未計借款本息及未到期保險成本返還。';
      el('dali-loan-info').textContent='依此帳戶價值，保單借款上限約 '+money(value*D.terms.loan)+'；利率本PDF未載固定數值。';
    }catch(error){el('dali-calc-result').textContent=error.message;el('dali-loan-info').textContent='';}
  }
  root.SklDaliUi={sex:sex,requested:requested,annualReturn:annualReturn,settings:settings,applyPlatform:applyPlatform,
    allocation:allocation,breakdown:breakdown,openCatalog:openCatalog,renderCatalog:renderCatalog,quoteCalculators:quoteCalculators};
  quoteCalculators();
})(window);
