const app = document.querySelector('#app');
const params = new URLSearchParams(location.search);
const mode = params.get('mode') || 'student';
const cfg = window.APP_CONFIG || {};

const STAGES = {
  lobby: { title: '報社成立／等待開始', fields: [] },
  observation: { title: '紀錄片觀察', fields: [
    ['people','你見到邊啲人？佢哋做緊乜？','textarea'],
    ['community','報紙檔對社區有咩意義？','textarea'],
    ['moment','最觸動你嘅一個畫面或一句說話','textarea']
  ]},
  news_flash: { title: '新聞價值快閃戰', fields: [
    ['answers','六個情境嘅判斷（逐行寫：情境編號／係或唔係新聞／新聞價值／一句理由）','textarea']
  ]},
  ai_draft: { title: 'AI 寫稿', fields: [
    ['ai_tool','使用嘅 AI 工具／模型（如知道）','text'],
    ['prompt','實際使用嘅 prompt','textarea'],
    ['ai_output','貼上 AI 生成原文','textarea']
  ]},
  ai_check: { title: 'AI 稿體檢', fields: [
    ['checklist','逐項寫：人名地址／引語／數據／現場觀察／人味／可信度；每項俾 ✅ 或 ❌ 同證據','textarea'],
    ['verdict','你信唔信呢篇報道？點解？','textarea']
  ]},
  rewrite: { title: '人類記者反擊：改寫', fields: [
    ['rewrite','改寫後全文','textarea'],
    ['source_labels','新增內容來源標示（已證實／合理想像待證實／不可刊登）','textarea']
  ]},
  headline: { title: '頭版標題生死戰', fields: [
    ['media_identity','媒體身份','select',['嚴肅大報','免費報紙','網媒','社交媒體小編']],
    ['headline','標題','text'],
    ['reader_reason','目標讀者係邊個？你想佢有咩感覺／行動？','textarea']
  ]},
  headline_vote: { title: '標題投票', fields: [] },
  roleplay: { title: '你肯唔肯刊？角色扮演', fields: [
    ['questions','記者問咗咩關鍵問題？','textarea'],
    ['source_response','陳伯回應要點','textarea'],
    ['decision','總編輯判決','select',['照刊','刊但要改','唔刊']],
    ['reason','判決理由（新聞價值＋對陳伯嘅影響）','textarea']
  ]},
  ai_critique: { title: 'AI 終極對決', fields: [
    ['ai_tool','使用嘅 AI 工具／模型（如知道）','text'],
    ['prompt','實際使用嘅 prompt','textarea'],
    ['ai_critique','貼上 AI 批改原文','textarea'],
    ['rebuttal','你唔同意邊一點？點反駁？','textarea']
  ]},
  reflection: { title: '反思', fields: [
    ['reflection','今日我最記得嘅一樣嘢','textarea']
  ]},
  closed: { title: '活動完結', fields: [] }
};

function esc(v){return String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function payloadText(payload){
  if(!payload || typeof payload !== 'object') return '';
  return Object.entries(payload).map(([k,v])=>`${k}:\n${v}`).join('\n\n');
}
function randomToken(){
  const a = new Uint8Array(32); crypto.getRandomValues(a);
  return [...a].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function showError(e){ app.insertAdjacentHTML('afterbegin',`<section class="card error">${esc(e.message || e)}</section>`); }

if(!cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes('PASTE_') ||
   !cfg.SUPABASE_PUBLISHABLE_KEY || cfg.SUPABASE_PUBLISHABLE_KEY.includes('PASTE_')){
  app.innerHTML = `<section class="card"><h2>未完成設定</h2>
    <p>請先跟 BUILD-GUIDE.md 建立 Supabase project，執行 <code>supabase/schema.sql</code>，
    再將 Project URL 同 publishable key 填入 <code>config.js</code>。</p></section>`;
  throw new Error('Missing Supabase config');
}

const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY);
let pollTimer = null;
function startPolling(fn, ms=2500){
  clearInterval(pollTimer);
  pollTimer = setInterval(()=>fn().catch(()=>{}), ms);
}

async function rpc(name, args={}){
  const {data,error} = await db.rpc(name,args);
  if(error) throw error;
  return data;
}

function submissionCards(submissions, teacher=false){
  if(!submissions?.length) return '<p class="muted">暫時未有提交。</p>';
  return `<div class="grid">${submissions.map(s=>`
    <article class="card">
      <div><span class="badge">${esc(s.group_code)} 組</span>
      <span class="badge ${esc(s.status)}">${esc(s.status)}</span></div>
      <h3>${esc(s.group_name || '')}</h3>
      <p class="muted">${esc(STAGES[s.stage_key]?.title || s.stage_key)} · ${esc(new Date(s.updated_at).toLocaleString('zh-HK'))}</p>
      <div class="payload">${esc(payloadText(s.payload))}</div>
      ${teacher ? `
        <button class="primary" data-moderate="${s.id}" data-status="approved">批准顯示</button>
        <button class="ghost" data-moderate="${s.id}" data-status="pending">待審</button>
        <button class="danger" data-moderate="${s.id}" data-status="hidden">隱藏</button>` : ''}
    </article>`).join('')}</div>`;
}

function groupCards(groups){
  return `<div class="grid compact">${(groups||[]).map(g=>`
    <article class="card group-card">
      <div class="group-letter">${esc(g.code)}</div>
      <strong>${esc(g.name || '未命名')}</strong>
      <p class="muted">${g.claimed ? '已加入' : '等待加入'}</p>
    </article>`).join('')}</div>`;
}

function voteResults(results){
  if(!results?.length) return '<p class="muted">暫時未有投票結果。</p>';
  return `<div class="grid">${results.map(r=>`
    <article class="card"><span class="badge">${r.category==='professional'?'最專業標題':'最呃 Click 標題'}</span>
    <h3>${esc(r.group_code)} 組 · ${esc(r.group_name || '')}</h3><p><strong>${r.votes}</strong> 票</p></article>`).join('')}</div>`;
}

// Teacher -------------------------------------------------------------------
let teacherSessionId = localStorage.getItem('teacherSessionId') || '';

async function renderTeacher(){
  const {data:{user}} = await db.auth.getUser();
  if(!user){
    app.innerHTML = `<section class="card"><h2>老師登入</h2>
      <label>Email</label><input id="email" type="email" autocomplete="username">
      <label>Password</label><input id="password" type="password" autocomplete="current-password">
      <button class="primary" id="login">登入</button>
      <p class="muted">老師帳戶要先喺 Supabase Dashboard 建立；唔好開放公開註冊。</p></section>`;
    document.querySelector('#login').onclick = async()=>{
      try{
        const {error}=await db.auth.signInWithPassword({
          email:document.querySelector('#email').value.trim(),
          password:document.querySelector('#password').value
        });
        if(error) throw error;
        renderTeacher();
      }catch(e){showError(e);}
    };
    return;
  }

  const sessions = await rpc('teacher_list_sessions');
  app.innerHTML = `
    <section class="card">
      <h2>老師控制台</h2><p class="muted">已登入：${esc(user.email)}</p>
      <div class="toolbar">
        <div><label>報社數目（5–10）</label>
          <select id="groupCount">${[5,6,7,8,9,10].map(n=>`<option ${n===10?'selected':''}>${n}</option>`).join('')}</select></div>
        <div><button class="primary" id="create">建立新課堂</button>
        <button class="ghost" id="logout">登出</button></div>
      </div>
      <label>已有課堂</label>
      <select id="sessionSelect"><option value="">選擇課堂…</option>
        ${sessions.map(s=>`<option value="${s.id}" ${s.id===teacherSessionId?'selected':''}>${esc(s.join_code)} · ${s.group_count} 間報社 · ${esc(STAGES[s.stage_key]?.title||s.stage_key)} · ${esc(new Date(s.created_at).toLocaleString('zh-HK'))}</option>`).join('')}
      </select>
    </section>
    <div id="teacherState"></div>`;

  document.querySelector('#logout').onclick=async()=>{await db.auth.signOut();localStorage.removeItem('teacherSessionId');renderTeacher();};
  document.querySelector('#create').onclick=async()=>{
    try{
      const data=await rpc('teacher_create_session',{p_group_count:Number(document.querySelector('#groupCount').value)});
      teacherSessionId=data.session.id;
      localStorage.setItem('teacherSessionId',teacherSessionId);
      renderTeacher();
    }catch(e){showError(e);}
  };
  document.querySelector('#sessionSelect').onchange=e=>{
    teacherSessionId=e.target.value;
    localStorage.setItem('teacherSessionId',teacherSessionId);
    refreshTeacher();
  };
  if(teacherSessionId){
    await refreshTeacher();
    startPolling(refreshTeacher);
  }
}

async function refreshTeacher(){
  if(!teacherSessionId) return;
  const box=document.querySelector('#teacherState');
  if(!box) return;
  const data=await rpc('teacher_get_session',{p_session_id:teacherSessionId});
  const s=data.session;
  // Polling must not erase a stage/status the teacher has selected but not yet submitted.
  const selectedStage=document.querySelector('#stage')?.value || s.stage_key;
  const selectedStatus=document.querySelector('#status')?.value || s.status;
  const studentUrl=`${location.origin}${location.pathname}?mode=student&code=${s.join_code}`;
  const projectorUrl=`${location.origin}${location.pathname}?mode=projector&code=${s.join_code}`;
  box.innerHTML=`
    <section class="card" style="text-align:center">
      <p class="muted">學生加入碼</p><div class="join-code">${esc(s.join_code)}</div>
      <canvas id="qr" class="qr"></canvas>
      <p>學生端：<a href="${studentUrl}" target="_blank">${studentUrl}</a></p>
      <p>投影端：<a href="${projectorUrl}" target="_blank">${projectorUrl}</a></p>
      <p><span class="badge">${s.group_count} 間報社</span>
      <span class="badge">${esc(STAGES[s.stage_key]?.title||s.stage_key)}</span>
      <span class="badge">${esc(s.status)}</span></p>
      <div class="toolbar">
        <div><label>目前階段</label><select id="stage">
          ${Object.entries(STAGES).map(([k,v])=>`<option value="${k}" ${k===selectedStage?'selected':''}>${esc(v.title)}</option>`).join('')}
        </select></div>
        <div><label>提交狀態</label><select id="status">
          ${['open','locked','closed'].map(x=>`<option ${x===selectedStatus?'selected':''}>${x}</option>`).join('')}
        </select></div>
        <div><button class="primary" id="setStage">更新階段</button></div>
      </div>
      <button class="ghost" id="exportJson">匯出 JSON</button>
      <button class="ghost" id="exportCsv">匯出 CSV</button>
      <button class="danger" id="deleteSession">刪除課堂資料</button>
    </section>
    <section class="card"><h2>報社</h2>${groupCards(data.groups)}</section>
    <section class="card"><h2>投票結果</h2>${voteResults(data.vote_results)}</section>
    <section><h2>提交審核</h2>${submissionCards(data.submissions,true)}</section>`;

  if(window.QRCode) QRCode.toCanvas(document.querySelector('#qr'),studentUrl,{width:280});
  document.querySelector('#setStage').onclick=async()=>{
    try{
      await rpc('teacher_set_stage',{p_session_id:teacherSessionId,
        p_stage_key:document.querySelector('#stage').value,
        p_status:document.querySelector('#status').value});
      refreshTeacher();
    }catch(e){showError(e);}
  };
  box.querySelectorAll('[data-moderate]').forEach(btn=>btn.onclick=async()=>{
    try{await rpc('teacher_moderate',{p_submission_id:btn.dataset.moderate,p_status:btn.dataset.status});refreshTeacher();}
    catch(e){showError(e);}
  });
  document.querySelector('#exportJson').onclick=()=>download(
    `newspaper-stall-${s.join_code}.json`,JSON.stringify(data,null,2),'application/json');
  document.querySelector('#exportCsv').onclick=()=>download(
    `newspaper-stall-${s.join_code}.csv`,toCsv(data.submissions),'text/csv;charset=utf-8');
  document.querySelector('#deleteSession').onclick=async()=>{
    if(!confirm('確定刪除呢個課堂所有原始資料？刪除前請先匯出。')) return;
    try{await rpc('teacher_delete_session',{p_session_id:teacherSessionId});
      teacherSessionId='';localStorage.removeItem('teacherSessionId');renderTeacher();}
    catch(e){showError(e);}
  };
}

function download(name,content,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type}));
  a.download=name;a.click();URL.revokeObjectURL(a.href);
}
function csvCell(v){return `"${String(v??'').replaceAll('"','""')}"`;}
function toCsv(submissions){
  const rows=[['group_code','group_name','stage_key','status','updated_at','payload_json']];
  (submissions||[]).forEach(s=>rows.push([s.group_code,s.group_name,s.stage_key,s.status,s.updated_at,JSON.stringify(s.payload)]));
  return '\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\n');
}

// Student -------------------------------------------------------------------
let student = JSON.parse(localStorage.getItem('studentClaim') || 'null');

async function renderStudent(){
  if(!student){
    const presetCode=params.get('code')||'';
    app.innerHTML=`<section class="card"><h2>學生加入</h2>
      <label>加入碼</label><input id="joinCode" value="${esc(presetCode)}" maxlength="6" style="text-transform:uppercase">
      <button class="primary" id="lookup">查看報社</button><div id="joinBox"></div></section>`;
    document.querySelector('#lookup').onclick=async()=>{
      try{
        const code=document.querySelector('#joinCode').value.trim().toUpperCase();
        const data=await rpc('student_join',{p_join_code:code});
        document.querySelector('#joinBox').innerHTML=`
          <p>呢堂有 <strong>${data.session.group_count}</strong> 間報社。每組只用一部主要裝置加入。</p>
          <label>選擇組別</label><select id="groupCode">
            ${data.groups.map(g=>`<option value="${g.code}" ${g.claimed?'disabled':''}>${g.code} 組${g.claimed?'（已被領取）':''}</option>`).join('')}
          </select>
          <label>報社名</label><input id="groupName" maxlength="40">
          <button class="primary" id="claim">加入呢間報社</button>`;
        document.querySelector('#claim').onclick=async()=>{
          try{
            const token=randomToken();
            const groupCode=document.querySelector('#groupCode').value;
            await rpc('student_claim_group',{
              p_join_code:code,p_group_code:groupCode,
              p_group_name:document.querySelector('#groupName').value,
              p_claim_token:token});
            student={joinCode:code,groupCode,token};
            localStorage.setItem('studentClaim',JSON.stringify(student));
            renderStudent();
          }catch(e){showError(e);}
        };
      }catch(e){showError(e);}
    };
    return;
  }
  await refreshStudent();
  startPolling(refreshStudent);
}

function stageForm(stageKey, existing={}){
  const stage=STAGES[stageKey];
  if(!stage || !stage.fields.length) return '';
  return `<section class="card"><h2>${esc(stage.title)}</h2>
    ${stage.fields.map(([key,label,type,options])=>`
      <label>${esc(label)}</label>
      ${type==='select'
        ? `<select id="field-${key}">${options.map(o=>`<option ${existing[key]===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`
        : type==='textarea'
          ? `<textarea id="field-${key}">${esc(existing[key]||'')}</textarea>`
          : `<input id="field-${key}" value="${esc(existing[key]||'')}">`}
    `).join('')}
    <button class="primary" id="submitWork">提交／更新</button>
    <p class="muted">提交後先由老師審核，批准後先會喺投影端公開。</p></section>`;
}

async function refreshStudent(){
  if(!student) return;
  const data=await rpc('student_get_state',{
    p_join_code:student.joinCode,p_group_code:student.groupCode,p_claim_token:student.token});
  const s=data.session;
  const mine=(data.my_submissions||[]).find(x=>x.stage_key===s.stage_key);
  const activeElement=document.activeElement;
  const isEditing=activeElement && ['INPUT','TEXTAREA','SELECT'].includes(activeElement.tagName);
  if(isEditing && document.querySelector('#submitWork')) return;

  app.innerHTML=`
    <section class="card">
      <span class="badge">${esc(data.my_group.code)} 組</span>
      <h2>${esc(data.my_group.name)}</h2>
      <p>目前階段：<strong>${esc(STAGES[s.stage_key]?.title||s.stage_key)}</strong>
      · 狀態：<strong>${esc(s.status)}</strong></p>
      <button class="ghost" id="leave">離開呢部裝置嘅組別</button>
    </section>
    ${s.status==='open' ? stageForm(s.stage_key,mine?.payload||{}) :
      '<section class="card"><p>老師暫時鎖定提交，請等指示。</p></section>'}
    ${s.stage_key==='headline_vote' && s.status==='open' ? voteForm(data.groups,data.my_group.code) : ''}
    <section class="card"><h2>報社</h2>${groupCards(data.groups)}</section>
    <section class="card"><h2>投票結果</h2>${voteResults(data.vote_results)}</section>
    <section><h2>老師已批准公開嘅作品</h2>${submissionCards(data.approved_submissions)}</section>`;

  document.querySelector('#leave').onclick=()=>{
    if(confirm('離開後，呢部裝置要重新領取組別；已領取組別可能需要老師處理。')){
      student=null;localStorage.removeItem('studentClaim');clearInterval(pollTimer);renderStudent();
    }
  };
  const submit=document.querySelector('#submitWork');
  if(submit) submit.onclick=async()=>{
    const payload={};
    STAGES[s.stage_key].fields.forEach(([key])=>payload[key]=document.querySelector(`#field-${key}`).value);
    try{
      await rpc('student_submit',{p_join_code:student.joinCode,p_group_code:student.groupCode,
        p_claim_token:student.token,p_stage_key:s.stage_key,p_payload:payload});
      alert('已提交，等老師審核。');refreshStudent();
    }catch(e){showError(e);}
  };
  bindVoteButtons();
}

function voteForm(groups,myCode){
  let voterToken=localStorage.getItem('voterToken');
  if(!voterToken){voterToken=randomToken();localStorage.setItem('voterToken',voterToken);}
  const options=groups.filter(g=>g.code!==myCode)
    .map(g=>`<option value="${g.code}">${g.code} 組 · ${esc(g.name||'')}</option>`).join('');
  return `<section class="card"><h2>標題投票</h2>
    <label>最專業標題</label><select id="voteProfessional">${options}</select>
    <button class="primary" data-vote="professional">投最專業</button>
    <label>最呃 Click 標題</label><select id="voteClickbait">${options}</select>
    <button class="primary" data-vote="clickbait">投最呃 Click</button></section>`;
}
function bindVoteButtons(){
  document.querySelectorAll('[data-vote]').forEach(btn=>btn.onclick=async()=>{
    const category=btn.dataset.vote;
    const target=document.querySelector(category==='professional'?'#voteProfessional':'#voteClickbait').value;
    try{
      await rpc('student_vote',{p_join_code:student.joinCode,
        p_voter_token:localStorage.getItem('voterToken'),
        p_category:category,p_target_group_code:target});
      alert('投票完成。');refreshStudent();
    }catch(e){showError(e);}
  });
}

// Projector -----------------------------------------------------------------
let projectorCode=params.get('code') || localStorage.getItem('projectorCode') || '';

async function renderProjector(){
  if(!projectorCode){
    app.innerHTML=`<section class="card"><h2>投影端</h2>
      <label>加入碼</label><input id="projectorCode" maxlength="6" style="text-transform:uppercase">
      <button class="primary" id="openProjector">開啟投影</button></section>`;
    document.querySelector('#openProjector').onclick=()=>{
      projectorCode=document.querySelector('#projectorCode').value.trim().toUpperCase();
      localStorage.setItem('projectorCode',projectorCode);renderProjector();
    };
    return;
  }
  await refreshProjector();
  startPolling(refreshProjector);
}
async function refreshProjector(){
  const data=await rpc('projector_get_state',{p_join_code:projectorCode});
  const s=data.session;
  const current=(data.approved_submissions||[]).filter(x=>x.stage_key===s.stage_key);
  app.innerHTML=`
    <section class="card" style="text-align:center">
      <p class="muted">加入碼</p><div class="join-code">${esc(s.join_code)}</div>
      <h2>${esc(STAGES[s.stage_key]?.title||s.stage_key)}</h2>
      <p>${s.group_count} 間報社 · ${esc(s.status)}</p>
    </section>
    <section class="card"><h2>報社</h2>${groupCards(data.groups)}</section>
    <section class="card"><h2>投票結果</h2>${voteResults(data.vote_results)}</section>
    <section><h2>已批准作品</h2>${submissionCards(current.length?current:data.approved_submissions)}</section>`;
}

(async()=>{
  try{
    if(mode==='teacher') await renderTeacher();
    else if(mode==='projector') await renderProjector();
    else await renderStudent();
  }catch(e){
    app.innerHTML=`<section class="card error">${esc(e.message||e)}</section>`;
  }
})();
