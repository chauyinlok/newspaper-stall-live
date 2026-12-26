const app = document.querySelector('#app');
const params = new URLSearchParams(location.search);
const mode = params.get('mode') || 'student';
const cfg = window.APP_CONFIG || {};
const APP_VERSION='20261225-R03';
const CONTENT_VERSION='mongkok-v2';
const EXPORT_VERSION=3;
const STAGE_ORDER=['lobby','observation','news_flash','ai_draft','ai_check','rewrite','headline','headline_vote','roleplay','ai_critique','reflection','closed'];
function stageLabel(k){const i=STAGE_ORDER.indexOf(k);return `${String(i+1).padStart(2,'0')}/12 ${STAGES[k]?.title||k}`;}
function versionFooter(extra=''){return `<footer class="version-footer">新聞實驗室 · App ${APP_VERSION} · Content ${CONTENT_VERSION}${extra?` · ${esc(extra)}`:''}</footer>`;}

const STAGES = {
  lobby: { title: '報社成立／等待開始', fields: [] },
  observation: { title: '紀錄片觀察', fields: [
    ['people','你見到邊啲人？佢哋做緊乜？','textarea'],
    ['community','報紙檔對社區有咩意義？','textarea'],
    ['moment','最觸動你嘅一個畫面或一句說話','textarea']
  ]},
  news_flash: { title: '新聞價值快閃戰', fields: [
    ['scenario_1','情境一：旺角一間經營多年的報紙檔即將結業，檔主之一的超哥決定退休。最主要的新聞價值是？','choice',['影響力','時效性','接近性','衝突性','人情趣味']],
    ['scenario_2','情境二：學校附近一間茶餐廳宣布加價。最主要的新聞價值是？','choice',['影響力','時效性','接近性','衝突性','人情趣味']],
    ['scenario_3','情境三：教育局宣布 DSE 新增 AI 科。最主要的新聞價值是？','choice',['影響力','時效性','接近性','衝突性','人情趣味']],
    ['scenario_4','情境四：今早港鐵站突然停電，大批乘客滯留。最主要的新聞價值是？','choice',['影響力','時效性','接近性','衝突性','人情趣味']],
    ['scenario_5','情境五：網上流傳未經證實的過期食物消息，涉事商戶公開否認。最主要的新聞價值是？','choice',['影響力','時效性','接近性','衝突性','人情趣味']],
    ['scenario_6','情境六：同班同學舉行生日派對。最主要的新聞價值是？','choice',['影響力','時效性','接近性','衝突性','人情趣味']],
    ['hardest_scenario','六個情境中，你哋認為邊一題最難決定？','choice',['情境一','情境二','情境三','情境四','情境五','情境六']],
    ['news_reason','點解你哋會揀呢個答案，而唔係另一個？','textarea']
  ]},
  ai_draft: { title: 'AI 寫稿', fields: [
    ['ai_tool','使用嘅 AI 工具／模型（如知道）','text'],
    ['prompt','實際使用嘅 prompt','textarea'],
    ['ai_output','貼上 AI 生成原文','textarea']
  ]},
  ai_check: { title: 'AI 稿體檢', fields: [
    ['check_names_addresses','人物、地點','choice',['有證據支持','未能核實','與證據矛盾']],
    ['check_quotes','引語','choice',['有來源','未能核實','與證據矛盾','沒有引語']],
    ['check_data','數據','choice',['有來源','未能核實','與證據矛盾','沒有數據']],
    ['check_observation','現場觀察','choice',['有來源','沒有來源','沒有描寫']],
    ['check_human_detail','人情細節','choice',['具體','空泛','沒有']],
    ['check_overall','整體可刊性','choice',['可刊','需修改','不可刊']],
    ['evidence','證據：引用原文，說明你點樣判斷','textarea'],
    ['verdict','你信唔信呢篇報道？點解？','textarea']
  ]},
  rewrite: { title: '人類記者反擊：改寫', fields: [
    ['rewrite','改寫後全文','textarea'],
    ['source_labels','新增內容來源標示（已證實／合理想像待證實／不可刊登）','textarea']
  ]},
  headline: { title: '頭版標題生死戰', fields: [
    ['media_identity','媒體身份','choice',['嚴肅大報','免費報紙','網媒','社交媒體小編']],
    ['headline','標題','text'],
    ['reader_reason','目標讀者係邊個？你想佢有咩感覺／行動？','textarea']
  ]},
  headline_vote: { title: '標題投票', fields: [] },
  roleplay: { title: '你肯唔肯刊？角色扮演', fields: [
    ['questions','記者問咗咩關鍵問題？','textarea'],
    ['source_response','超哥回應要點','textarea'],
    ['decision','總編輯判決','choice',['照刊','刊但要改','唔刊']],
    ['reason','判決理由（新聞價值＋對超哥嘅影響）','textarea']
  ]},
  ai_critique: { title: 'AI 終極對決', fields: [
    ['ai_tool','使用嘅 AI 工具／模型（如知道）','text'],
    ['prompt','實際使用嘅 prompt','textarea'],
    ['ai_critique','貼上 AI 批改原文','textarea'],
    ['critique_quote','引用一項 AI 評語','textarea'],
    ['critique_stance','你同意、部分同意，定不同意？','choice',['同意','部分同意','不同意']],
    ['critique_evidence','請引用你哋篇稿或者影片證據，解釋原因','textarea'],
    ['revision_decision','最後你哋會唔會修改文章？點解？','textarea']
  ]},
  reflection: { title: '反思', fields: [
    ['reflection','今日我最記得嘅一樣嘢','textarea']
  ]},
  closed: { title: '活動完結', fields: [] }
};

const AI_DRAFT_PROMPT = `請用香港報紙新聞報道的文體，寫一篇約200字的報道：旺角一間經營多年的報紙檔即將結業，檔主之一的超哥年紀漸大，生意淡薄，加上疫情衝擊之後，決定退休。請加入標題、導語、超哥的說話，以及街坊的反應。`;
const AI_CRITIQUE_PROMPT = `請你扮演一位嚴格的新聞學教授，批評以下由學生改寫的新聞稿。請列出3個問題、3個優點，並給予1至10分。批評時請特別檢查：事實是否可證實、引語是否可信、有沒有現場觀察、是否有人味、標題與內容是否相符。

【在此貼上你組的改寫稿】`;

const STAGE_CONTENT = {
  lobby: {
    kicker:'第一幕', headline:'報社成立',
    instructions:['每組成立一間報社，改一個報社名。','每組只用一部主要裝置加入及提交。','等老師指示後，進入紀錄片觀察。'],
    revealTitle:'今日要追問的問題', reveal:'當最後一個報紙檔消失，消失的只是賣報紙的地方，還是一種社區關係？'
  },
  observation: {
    kicker:'第二幕', headline:'先看，再判斷',
    instructions:['觀看下方紀錄片時，留意人物、動作、說話和社區關係。','不要急於下結論，先記錄你真正看見和聽見的證據。','觀看期間可同時回答下方三條觀察問題。'],
    videoUrl:'https://youtu.be/j3q2swa9FXE?si=v0htD7xz8Qw6N6mv',
    videoEmbed:'https://www.youtube-nocookie.com/embed/j3q2swa9FXE',
    revealTitle:'五個新聞價值', reveal:'影響力｜時效性｜接近性｜衝突性｜人情趣味'
  },
  news_flash: {
    kicker:'第三幕', headline:'新聞價值快閃戰',
    instructions:['五個新聞價值：影響力、時效性、接近性、衝突性、人情趣味。','逐個情境選擇最主要的一個新聞價值。','再指出最難決定的一題，並解釋理由。','新聞價值可以重疊；有證據的判斷比猜中參考答案更重要。'],
    revealAudience:['teacher','projector'],
    revealTitle:'編輯部參考判斷（並非唯一答案）', reveal:'1. 人情趣味\n2. 接近性\n3. 影響力\n4. 時效性\n5. 衝突性\n6. 人情趣味（但新聞價值較低）'
  },
  ai_draft: {
    kicker:'第四幕', headline:'AI 記者實驗室',
    instructions:['複製下面的標準 prompt。','貼到你組慣用的 AI 工具生成報道。','將 AI 工具名稱、實際使用的 prompt 和 AI 原文貼回學生端。','不要在 AI 工具或本系統輸入姓名、學號或私人資料。'],
    copyPrompt:AI_DRAFT_PROMPT,
    revealTitle:'先不要改稿', reveal:'這一階段要保留 AI 原文。下一階段才逐項檢查它有沒有捏造、遺漏或假裝到過現場。'
  },
  ai_check: {
    kicker:'第五幕', headline:'AI 稿體檢',
    instructions:['分開判斷「有證據支持」、「未能核實」與「與證據矛盾」。','人情細節是否具體，不等於內容是否真實。','在證據欄引用原文，最後判斷整體可刊性。'],
    revealTitle:'六項檢查', reveal:'1. 人名、地址是否真實可查？\n2. 引語是真訪問，還是 AI 捏造？\n3. 數據能否核實？\n4. 有沒有真正的現場觀察？\n5. 有沒有具體的人味和細節？\n6. 整體是否可信？'
  },
  rewrite: {
    kicker:'第六幕', headline:'人類記者反擊戰',
    instructions:['改寫 AI 稿，補回記者應有的查證、現場感和人味。','新增內容必須標示來源狀態。','想像出來的引語不能冒充真訪問。'],
    revealTitle:'AI 三大死穴', reveal:'幻覺：會一本正經地捏造。\n冇腳：沒有真正到過現場。\n冇心：可以模仿感動，卻沒有親身感受。\n\n來源標示：已證實／合理想像待證實／不可刊登。'
  },
  headline: {
    kicker:'第七幕', headline:'頭版標題生死戰',
    instructions:['按你組抽到的媒體身份寫一個頭版標題。','想清楚目標讀者是誰。','標題要吸引人，但不能扭曲事實。'],
    revealTitle:'四種媒體身份', reveal:'嚴肅大報｜免費報紙｜網媒｜社交媒體小編\n\n同一件事，換了讀者和商業模式，標題會怎樣變？'
  },
  headline_vote: {
    kicker:'第七幕', headline:'標題投票',
    instructions:['閱讀各組已批准公開的標題。','投選最專業標題。','再投選最「呃 Click」標題。','不要投自己組。'],
    revealTitle:'投票前想一想', reveal:'吸引點擊和誤導讀者之間，界線在哪裡？'
  },
  roleplay: {
    kicker:'第八幕', headline:'你肯唔肯刊？',
    instructions:['三人分別扮演超哥、記者和總編輯。','記者追問關鍵問題，超哥回應。','總編輯最後判決：照刊、刊但要改，或不刊。','判決必須同時考慮新聞價值和對超哥的影響。'],
    revealTitle:'總編輯要問的問題', reveal:'這件事值得公眾知道嗎？\n報道會否傷害超哥？\n有沒有未核實的內容？\n刊出前還欠哪一步查證？'
  },
  ai_critique: {
    kicker:'第九幕', headline:'AI 終極對決',
    instructions:['複製標準 prompt，並貼上你組的改寫稿。','用你組慣用的 AI 工具取得批改。','將 AI 工具、實際 prompt 和批改原文貼回學生端。','最少反駁一項你不同意的 AI 批評。'],
    copyPrompt:AI_CRITIQUE_PROMPT,
    revealTitle:'不要被分數牽着走', reveal:'AI 給的分數只是意見，不是判決。你要指出它哪裡看錯、漏看或用錯標準。'
  },
  reflection: {
    kicker:'終幕', headline:'當最後一個報紙檔消失……',
    instructions:['寫下今日最記得的一樣東西。','可以是一個畫面、一句說話、一個判斷，或一個仍然未解的問題。'],
    revealTitle:'最後一問', reveal:'如果沒有記者到場、查證和聆聽，只剩下 AI 生成的文字，還算不算新聞？'
  },
  closed: {
    kicker:'完結', headline:'活動完結',
    instructions:['活動已完結。以下為各間報社獲批准公開的作品。','請等老師作最後總結。']
  }
};

const openReveals = new Set();
function stageBrief(stageKey, audience='student'){
  const c=STAGE_CONTENT[stageKey];
  if(!c) return '';
  const revealId=`reveal-${audience}-${stageKey}`;
  return `<section class="card stage-brief ${audience}">
    <div class="stage-kicker">${esc(c.kicker)}</div>
    <h2>${esc(c.headline)}</h2>
    <ol>${c.instructions.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
    ${c.videoEmbed ? `<div class="video-wrap"><iframe src="${esc(c.videoEmbed)}" title="紀錄片參考影片" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>` : ''}
    ${c.videoUrl ? `<p><a class="video-link" href="${esc(c.videoUrl)}" target="_blank" rel="noopener">在 YouTube 開啟影片</a></p>` : ''}
    ${c.copyPrompt ? `<div class="prompt-box"><h3>標準 Prompt</h3><div class="payload">${esc(c.copyPrompt)}</div>
      ${audience==='student' ? '<button class="primary" id="copyPrompt">複製 Prompt</button>' : ''}</div>` : ''}
    ${c.reveal && (!c.revealAudience || c.revealAudience.includes(audience)) ? `<details class="reveal" data-reveal-id="${revealId}" ${openReveals.has(revealId)?'open':''}>
      <summary>${esc(c.revealTitle || '顯示內容')}</summary><div class="payload">${esc(c.reveal)}</div></details>` : ''}
  </section>`;
}
function bindStageBrief(){
  document.querySelectorAll('details[data-reveal-id]').forEach(d=>{
    d.ontoggle=()=>d.open ? openReveals.add(d.dataset.revealId) : openReveals.delete(d.dataset.revealId);
  });
  const copy=document.querySelector('#copyPrompt');
  if(copy) copy.onclick=async()=>{
    const stageKey=Object.keys(STAGE_CONTENT).find(k=>document.querySelector('.stage-brief h2')?.textContent===STAGE_CONTENT[k].headline);
    const text=STAGE_CONTENT[stageKey]?.copyPrompt || '';
    try{await navigator.clipboard.writeText(text);copy.textContent='已複製';}
    catch{alert('未能自動複製，請長按 Prompt 文字手動複製。');}
  };
}

function esc(v){return String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function payloadText(payload, stageKey){
  if(!payload || typeof payload !== 'object') return '';
  const labels={
    ai_tool:'使用的 AI 工具', prompt:'實際使用的 Prompt', ai_output:'AI 生成原文',
    checklist:'六項檢查', ai_critique:'AI 批改原文'
  };
  (STAGES[stageKey]?.fields||[]).forEach(([key,label])=>labels[key]=label);
  return Object.entries(payload).map(([k,v])=>`${labels[k]||k}：\n${v}`).join('\n\n');
}
function captureFormState(root=document){
  const state={};
  root.querySelectorAll('input[id],select[id],textarea[id]').forEach(el=>state[el.id]=el.value);
  return state;
}
function restoreFormState(state, root=document){
  Object.entries(state||{}).forEach(([id,value])=>{
    const el=root.querySelector('#'+CSS.escape(id));
    if(el) el.value=value;
  });
  document.querySelectorAll('[data-choice-field]').forEach(btn=>{
    const input=document.querySelector('#field-'+btn.dataset.choiceField);
    btn.classList.toggle('selected', input?.value===btn.dataset.choiceValue);
  });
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
// Manual-refresh design: no timed polling on any surface.
// Re-rendering under a student or teacher destroys focus and unsubmitted choices.
function refreshedAt(){
  return new Date().toLocaleTimeString('zh-HK',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
}

async function rpc(name, args={}){
  const {data,error} = await db.rpc(name,args);
  if(error) throw error;
  return data;
}

const STAGE_REFERENCES={ai_check:['ai_draft'],rewrite:['observation','ai_draft','ai_check'],headline:['rewrite'],roleplay:['rewrite','headline'],ai_critique:['rewrite','headline'],reflection:['ai_draft','ai_check','rewrite','ai_critique']};
function ownFolder(stageKey,mySubmissions){
  const refs=STAGE_REFERENCES[stageKey]||[];
  if(!refs.length) return '';
  const items=refs.map(k=>(mySubmissions||[]).find(x=>x.stage_key===k)).filter(Boolean);
  return `<section class="card"><h2>本報社資料夾（唯讀）</h2>${items.length?items.map(x=>`<details class="gallery-item"><summary>${esc(stageLabel(x.stage_key))}</summary><pre>${esc(payloadText(x.payload,x.stage_key))}</pre></details>`).join(''):'<p class="muted">暫時未有上一階段作品。</p>'}</section>`;
}
function progressMatrix(data){
  const stages=STAGE_ORDER.filter(k=>STAGES[k].fields.length);
  const cell=(g,k)=>{const x=(data.submissions||[]).find(v=>v.group_code===g.code&&v.stage_key===k);return !x?'⚪':x.status==='approved'?'✅':x.status==='pending'?'🟡':'⚫';};
  return `<div class="matrix-wrap"><table class="progress-matrix"><thead><tr><th>階段</th>${data.groups.map(g=>`<th>${g.code}</th>`).join('')}</tr></thead><tbody>${stages.map(k=>`<tr><th>${esc(STAGES[k].title)}</th>${data.groups.map(g=>`<td>${cell(g,k)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="muted">⚪ 未提交 · 🟡 待審 · ✅ 已批准公開 · ⚫ 不公開</p></div>`;
}
function submissionCards(submissions, teacher=false){
  if(!submissions?.length) return '<p class="muted">暫時未有提交。</p>';
  return `<div class="grid">${submissions.map(s=>`
    <article class="card">
      <div><span class="badge">${esc(s.group_code)} 組</span>
      <span class="badge ${esc(s.status)}">${esc(s.status)}</span></div>
      <h3>${esc(s.group_name || '')}</h3>
      <p class="muted">${esc(STAGES[s.stage_key]?.title || s.stage_key)} · ${esc(new Date(s.updated_at).toLocaleString('zh-HK'))}</p>
      <div class="payload">${esc(payloadText(s.payload,s.stage_key))}</div>
      ${teacher ? `
        <button class="primary" data-moderate="${s.id}" data-status="approved">批准顯示</button>
        <button class="ghost" data-moderate="${s.id}" data-status="pending">待審</button>
        <button class="danger" data-moderate="${s.id}" data-status="hidden">隱藏</button>` : ''}
    </article>`).join('')}</div>`;
}

function groupCards(groups, projector=false, submissions=[]){
  return `<div class="${projector?'projector-groups':'grid compact'}">${(groups||[]).map(g=>{
    const decision=(submissions||[]).find(x=>x.group_code===g.code&&x.stage_key==='roleplay')?.payload?.decision;
    const verdict=(submissions||[]).find(x=>x.group_code===g.code&&x.stage_key==='reflection')?.payload?.reflection;
    return `<article class="card group-card">
      ${decision?`<div class="decision-stamp">${esc(decision)}</div>`:''}
      <div class="group-letter">${esc(g.code)}</div>
      <strong class="group-name">${esc(g.name || '未命名')}</strong>
      <p class="muted">${g.claimed ? '已加入' : '等待加入'}</p>
      ${verdict?`<p class="final-verdict"><span>Final Verdict</span>${esc(verdict)}</p>`:''}
    </article>`;
  }).join('')}</div>`;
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
  const formState=captureFormState(box);
  const studentUrl=`${location.origin}${location.pathname}?mode=student&code=${s.join_code}`;
  const projectorUrl=`${location.origin}${location.pathname}?mode=projector&code=${s.join_code}`;
  box.innerHTML=`
    <section class="card" style="text-align:center">
      <p class="muted">學生加入碼</p><div class="join-code">${esc(s.join_code)}</div>
      <canvas id="qr" class="qr"></canvas>
      <p>學生端：<a href="${studentUrl}" target="_blank">${studentUrl}</a></p>
      <p>投影端：<a href="${projectorUrl}" target="_blank">${projectorUrl}</a></p>
      <p><span class="badge">${s.group_count} 間報社</span>
      <span class="badge">${esc(stageLabel(s.stage_key))}</span>
      <span class="badge">${esc(s.status)}</span></p>
      <div class="toolbar">
        <div><label>目前階段</label><select id="stage">
          ${Object.entries(STAGES).map(([k,v])=>`<option value="${k}" ${k===selectedStage?'selected':''}>${esc(stageLabel(k))}</option>`).join('')}
        </select></div>
        <div><label>提交狀態</label><select id="status">
          ${['open','locked','closed'].map(x=>`<option ${x===selectedStatus?'selected':''}>${x}</option>`).join('')}
        </select></div>
        <div><button class="primary" id="setStage">更新階段</button></div>
      </div>
      <button class="primary" id="manualRefreshTeacher">收集最新提交</button>
      <span class="muted">最後收集：${refreshedAt()}</span><br>
      <label>資料類型</label><select id="sessionType"><option value="technical_pilot">技術試行</option><option value="teaching_pilot">教學試行</option><option value="main_study">正式研究</option></select>
      <button class="ghost" id="exportJson">收集最新快照並匯出 JSON</button>
      <button class="ghost" id="exportCsv">匯出 CSV</button>
      <button class="danger" id="deleteSession">刪除課堂資料</button>
    </section>
    ${stageBrief(s.stage_key,'teacher')}
    <section class="card"><h2>報社進度矩陣</h2><p>本階段已提交 ${(data.submissions||[]).filter(x=>x.stage_key===s.stage_key).length}/${s.group_count}</p>${progressMatrix(data)}</section>
    <section><h2>提交審核（待審 ${(data.submissions||[]).filter(x=>x.status==='pending').length} 項）</h2>${submissionCards(data.submissions,true)}</section>
    <section class="card"><h2>報社</h2>${groupCards(data.groups,false,data.submissions)}</section>
    <section class="card"><h2>投票結果（集體投票）</h2>${voteResults(data.vote_results)}</section>${versionFooter(`課堂 ${s.join_code} · ${stageLabel(s.stage_key)}`)}`;

  restoreFormState(formState,box);
  bindStageBrief();
  if(window.QRCode) QRCode.toCanvas(document.querySelector('#qr'),studentUrl,{width:280});
  document.querySelector('#manualRefreshTeacher').onclick=()=>refreshTeacher();
  document.querySelector('#setStage').onclick=async()=>{
    try{
      const stageKey=document.querySelector('#stage').value;
      await rpc('teacher_set_stage',{p_session_id:teacherSessionId,
        p_stage_key:stageKey,
        p_status:stageKey==='closed'?'closed':document.querySelector('#status').value});
      refreshTeacher();
    }catch(e){showError(e);}
  };
  box.querySelectorAll('[data-moderate]').forEach(btn=>btn.onclick=async()=>{
    try{await rpc('teacher_moderate',{p_submission_id:btn.dataset.moderate,p_status:btn.dataset.status});refreshTeacher();}
    catch(e){showError(e);}
  });
  const freshExport=async()=>{
    const snapshot=await rpc('teacher_get_session',{p_session_id:teacherSessionId});
    const now=new Date().toISOString();
    return {...snapshot,export_version:EXPORT_VERSION,
      metadata:{session_type:document.querySelector('#sessionType').value,
        include_in_learning_analysis:document.querySelector('#sessionType').value!=='technical_pilot',
        app_version:APP_VERSION,content_version:CONTENT_VERSION,schema_version:'current',
        snapshot_at:now,exported_at:now,timezone:'Asia/Hong_Kong',
        group_count:snapshot.session.group_count,submission_unit:'group',voting_unit:'group'}};
  };
  document.querySelector('#exportJson').onclick=async()=>{
    try{const fresh=await freshExport();download(`newspaper-stall-${s.join_code}.json`,JSON.stringify(fresh,null,2),'application/json');}
    catch(e){showError(e);}
  };
  document.querySelector('#exportCsv').onclick=async()=>{
    try{const fresh=await freshExport();download(`newspaper-stall-${s.join_code}.csv`,toCsv(fresh.submissions),'text/csv;charset=utf-8');}
    catch(e){showError(e);}
  };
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
  const payloadKeys=[...new Set((submissions||[]).flatMap(s=>Object.keys(s.payload||{})))];
  const rows=[['group_code','group_name','stage_key','status','updated_at',...payloadKeys,'payload_json']];
  (submissions||[]).forEach(s=>rows.push([
    s.group_code,s.group_name,s.stage_key,s.status,s.updated_at,
    ...payloadKeys.map(k=>s.payload?.[k]??''),JSON.stringify(s.payload)
  ]));
  return '\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\n');
}

// Student -------------------------------------------------------------------
let student = JSON.parse(localStorage.getItem('studentClaim') || 'null');

async function renderStudent(){
  const requestedCode=(params.get('code')||'').toUpperCase();
  if(student && requestedCode && requestedCode!==student.joinCode){
    app.innerHTML=`<section class="card"><h2>你目前已加入另一個課堂</h2>
      <p>目前課堂：<strong>${esc(student.joinCode)}</strong>（${esc(student.groupCode)} 組）</p>
      <p>新課堂：<strong>${esc(requestedCode)}</strong></p>
      <button class="primary" id="staySession">繼續目前課堂</button>
      <button class="ghost" id="switchSession">切換至新課堂</button></section>${versionFooter()}`;
    document.querySelector('#staySession').onclick=()=>refreshStudent();
    document.querySelector('#switchSession').onclick=()=>{
      student=null;localStorage.removeItem('studentClaim');renderStudent();
    };
    return;
  }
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
}

function stageForm(stageKey, existing={}){
  const stage=STAGES[stageKey];
  if(!stage || !stage.fields.length) return '';
  return `<section class="card"><h2>${esc(stageLabel(stageKey))}｜提交</h2>
    ${stage.fields.map(([key,label,type,options])=>`
      <label>${esc(label)}</label>
      ${type==='choice'
        ? `<input type="hidden" id="field-${key}" value="${esc(existing[key]||'')}">
           <div class="choice-row">${options.map(o=>`<button type="button" class="choice-button ${existing[key]===o?'selected':''}" data-choice-field="${key}" data-choice-value="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
        : type==='select'
        ? `<select id="field-${key}">${options.map(o=>`<option ${existing[key]===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`
        : type==='textarea'
          ? `<textarea id="field-${key}">${esc(existing[key]||(key==='prompt'?STAGE_CONTENT[stageKey]?.copyPrompt||'':''))}</textarea>`
          : `<input id="field-${key}" value="${esc(existing[key]||'')}">`}
    `).join('')}
    <button class="primary" id="submitWork">提交／更新</button>
    <p class="muted">提交後先由老師審核，批准後先會喺投影端公開。</p></section>`;
}

function approvedGallery(submissions){
  const approved=submissions||[];
  if(!approved.length) return '<p>暫時未有已批准作品。</p>';
  return Object.keys(STAGES).map(stageKey=>{
    const items=approved.filter(x=>x.stage_key===stageKey);
    if(!items.length) return '';
    return `<details class="gallery-stage" open>
      <summary>${esc(STAGES[stageKey].title)}（${items.length} 間報社）</summary>
      ${items.map(x=>`<details class="gallery-item">
        <summary>${esc(x.group_code)} 組 · ${esc(x.group_name||'')}</summary>
        <pre>${esc(payloadText(x.payload,x.stage_key))}</pre>
      </details>`).join('')}
    </details>`;
  }).join('');
}

async function refreshStudent(){
  if(!student) return;
  let data;
  try{
    data=await rpc('student_get_state',{
      p_join_code:student.joinCode,p_group_code:student.groupCode,p_claim_token:student.token});
  }catch(e){
    if(/not found|expired|not recognised/i.test(e.message||'')){
      student=null;
      localStorage.removeItem('studentClaim');
      await renderStudent();
      app.insertAdjacentHTML('afterbegin','<section class="card error">之前嘅課堂已完結或加入碼已過期，請輸入老師新俾嘅加入碼。</section>');
      return;
    }
    throw e;
  }
  const s=data.session;
  const mine=(data.my_submissions||[]).find(x=>x.stage_key===s.stage_key);
  const formState=captureFormState();

  app.innerHTML=`
    <section class="card own-group">
      <span class="badge">${esc(data.my_group.code)} 組</span>
      <h2>${esc(data.my_group.name)}</h2>
      <p>課堂：<strong>${esc(s.join_code)}</strong> · 目前階段：<strong>${esc(stageLabel(s.stage_key))}</strong>
      · 狀態：<strong>${esc(s.status)}</strong></p>
      <button class="primary" id="manualRefreshStudent">檢查老師最新階段／批准結果</button>
      <span class="muted">最後檢查：${refreshedAt()}</span>
      <button class="ghost" id="leave">離開呢部裝置嘅組別</button>
    </section>
    ${stageBrief(s.stage_key,'student')}
    ${ownFolder(s.stage_key,data.my_submissions)}
    ${s.stage_key==='ai_critique' ? critiquePromptBox(data.my_submissions) : ''}
    ${s.status==='open' ? stageForm(s.stage_key,mine?.payload||{}) :
      `<section class="card"><p>${s.stage_key==='closed'?'活動已完結。以下為各間報社獲批准公開的作品。':'老師暫時鎖定提交，請閱讀以上指示並等候指示。'}</p></section>`}
    ${s.stage_key==='headline_vote' && s.status==='open' ? voteForm(data.approved_submissions,data.my_group.code) : ''}
    ${s.stage_key==='headline_vote' && s.status!=='open' ? `<section class="card"><h2>投票結果（集體投票）</h2>${voteResults(data.vote_results)}</section>` : ''}
    ${s.stage_key==='closed'
      ? `<section class="card"><h2>各間報社已批准作品</h2><p class="muted">按階段排列；點按報社名稱閱讀全文。</p>${approvedGallery(data.approved_submissions)}</section>`
      : `<section><h2>本報社已批准作品</h2>${submissionCards((data.approved_submissions||[]).filter(x=>x.stage_key===s.stage_key && x.group_code===data.my_group.code))}</section>`}${versionFooter(`課堂 ${s.join_code} · ${stageLabel(s.stage_key)}`)}`;

  restoreFormState(formState);
  bindStageBrief();
  document.querySelectorAll('[data-choice-field]').forEach(btn=>btn.onclick=()=>{
    document.querySelector('#field-'+btn.dataset.choiceField).value=btn.dataset.choiceValue;
    document.querySelectorAll(`[data-choice-field="${btn.dataset.choiceField}"]`)
      .forEach(x=>x.classList.toggle('selected',x===btn));
  });
  document.querySelector('#manualRefreshStudent').onclick=()=>refreshStudent();
  document.querySelector('#leave').onclick=()=>{
    if(confirm('離開後，呢部裝置要重新領取組別；已領取組別可能需要老師處理。')){
      student=null;localStorage.removeItem('studentClaim');renderStudent();
    }
  };
  const submit=document.querySelector('#submitWork');
  if(submit) submit.onclick=async()=>{
    const payload={};
    STAGES[s.stage_key].fields.forEach(([key])=>payload[key]=document.querySelector(`#field-${key}`).value);
    const missing=STAGES[s.stage_key].fields.filter(([key])=>!String(payload[key]||'').trim());
    if(missing.length){alert(`請先完成：${missing.map(([,label])=>label).join('、')}`);return;}
    try{
      await rpc('student_submit',{p_join_code:student.joinCode,p_group_code:student.groupCode,
        p_claim_token:student.token,p_stage_key:s.stage_key,p_payload:payload});
      alert('已提交，等老師審核。');refreshStudent();
    }catch(e){showError(e);}
  };
  const copyCritique=document.querySelector('#copyCritiquePrompt');
  if(copyCritique) copyCritique.onclick=async()=>{
    const rewrite=(data.my_submissions||[]).find(x=>x.stage_key==='rewrite')?.payload?.rewrite||'';
    const headline=(data.my_submissions||[]).find(x=>x.stage_key==='headline')?.payload?.headline||'';
    const full=`${AI_CRITIQUE_PROMPT.replace('【在此貼上你組的改寫稿】','')}\n【新聞標題】\n${headline}\n\n【學生改寫稿】\n${rewrite}`;
    try{await navigator.clipboard.writeText(full);copyCritique.textContent='已複製';
      const promptField=document.querySelector('#field-prompt');if(promptField)promptField.value=full;}
    catch{alert('未能自動複製，請長按完整 Prompt 手動複製。');}
  };
  bindVoteButtons();
}

function critiquePromptBox(mySubmissions){
  const rewrite=(mySubmissions||[]).find(x=>x.stage_key==='rewrite')?.payload?.rewrite||'（未找到本報社改寫稿）';
  const headline=(mySubmissions||[]).find(x=>x.stage_key==='headline')?.payload?.headline||'（未找到本報社標題）';
  const full=`${AI_CRITIQUE_PROMPT.replace('【在此貼上你組的改寫稿】','')}\n【新聞標題】\n${headline}\n\n【學生改寫稿】\n${rewrite}`;
  return `<section class="card"><h2>完整 AI 批改 Prompt</h2><div class="payload">${esc(full)}</div><button class="primary" id="copyCritiquePrompt">複製完整批改 Prompt</button></section>`;
}
function voteForm(approvedSubmissions,myCode){
  let voterToken=localStorage.getItem('voterToken');
  if(!voterToken){voterToken=randomToken();localStorage.setItem('voterToken',voterToken);}
  const candidates=(approvedSubmissions||[]).filter(x=>x.stage_key==='headline'&&x.group_code!==myCode&&x.payload?.headline);
  const choices=category=>candidates.length?candidates
    .map(x=>`<button type="button" class="choice-button" data-vote-choice="${category}" data-vote-target="${x.group_code}">${x.group_code} 組 · ${esc(x.group_name||'')}<br><strong>${esc(x.payload.headline)}</strong></button>`).join('')
    : '<p class="muted">暫時未有已批准公開的候選標題。</p>';
  return `<section class="card"><h2>標題投票（每間報社集體投一票）</h2><p class="muted">只能投已批准公開的標題；結果待老師鎖定投票後公布。</p>
    <label>最專業標題</label><input type="hidden" id="voteProfessional" value="">
    <div class="choice-row">${choices('professional')}</div>
    <button class="primary" data-vote="professional">投最專業</button>
    <label>最呃 Click 標題</label><input type="hidden" id="voteClickbait" value="">
    <div class="choice-row">${choices('clickbait')}</div>
    <button class="primary" data-vote="clickbait">投最呃 Click</button></section>`;
}
function bindVoteButtons(){
  document.querySelectorAll('[data-vote-choice]').forEach(btn=>btn.onclick=()=>{
    const input=document.querySelector(btn.dataset.voteChoice==='professional'?'#voteProfessional':'#voteClickbait');
    input.value=btn.dataset.voteTarget;
    document.querySelectorAll(`[data-vote-choice="${btn.dataset.voteChoice}"]`)
      .forEach(x=>x.classList.toggle('selected',x===btn));
  });
  // Restore selected vote buttons after polling redraws the page.
  [['professional','#voteProfessional'],['clickbait','#voteClickbait']].forEach(([category,id])=>{
    const value=document.querySelector(id)?.value;
    document.querySelectorAll(`[data-vote-choice="${category}"]`)
      .forEach(x=>x.classList.toggle('selected',x.dataset.voteTarget===value));
  });
  document.querySelectorAll('[data-vote]').forEach(btn=>btn.onclick=async()=>{
    const category=btn.dataset.vote;
    const target=document.querySelector(category==='professional'?'#voteProfessional':'#voteClickbait').value;
    if(!target){alert('請先揀一間報社。');return;}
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
}
async function refreshProjector(){
  let data;
  try{
    data=await rpc('projector_get_state',{p_join_code:projectorCode});
  }catch(e){
    if(/not found|expired/i.test(e.message||'')){
      projectorCode='';
      localStorage.removeItem('projectorCode');
      await renderProjector();
      app.insertAdjacentHTML('afterbegin','<section class="card error">之前嘅課堂已完結或加入碼已過期，請輸入新加入碼。</section>');
      return;
    }
    throw e;
  }
  const s=data.session;
  const displayStage=s.stage_key==='headline_vote'?'headline':s.stage_key;
  const current=(data.approved_submissions||[]).filter(x=>x.stage_key===displayStage);
  app.innerHTML=`
    <section class="card projector-head">
      <div><p class="muted">加入碼</p><div class="join-code">${esc(s.join_code)}</div></div>
      <div><h2>${esc(stageLabel(s.stage_key))}</h2>
      <p>${s.group_count} 間報社 · ${esc(s.status)}</p>
      <button class="primary" id="manualRefreshProjector">更新投影內容</button>
      <span class="muted">最後更新：${refreshedAt()}</span></div>
    </section>
    ${stageBrief(s.stage_key,'projector')}
    <section class="card"><h2 class="projector-section-title">各間報社</h2>${groupCards(data.groups,true,data.approved_submissions)}</section>
    ${s.stage_key==='headline_vote' ? `<section class="card"><h2 class="projector-section-title">投票結果（集體投票）</h2>${voteResults(data.vote_results)}</section>` : ''}
    <section><h2 class="projector-section-title">${s.stage_key==='headline_vote'?'候選標題':'已批准作品'}</h2>${submissionCards(current)}</section>${versionFooter(`課堂 ${s.join_code} · ${stageLabel(s.stage_key)}`)}`;
  bindStageBrief();
  document.querySelector('#manualRefreshProjector').onclick=()=>refreshProjector();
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
