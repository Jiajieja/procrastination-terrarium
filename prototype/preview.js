/* All navigation selects prepared visual fixtures. Nothing is submitted or stored. */
const scenes = {
  terrarium:"多株生态缸 · 任务详情", empty:"空生态缸", create:"创建任务",
  seed:"选中种子", sunflower:"选中向日葵", lavender:"选中薰衣草",
  postpone:"主动推迟 · 后果预演", postponeCapped:"主动推迟 · 受损上限预演", advanceCapped:"实际推进 · 阅读笔记", recoveryCapped:"恢复反馈 · 阅读笔记", postponed:"当天暂记推迟", maxdamage:"已达受损上限",
  advance:"记录实际推进", sprouted:"首次发芽", grown:"持续成长", delayedSprout:"受损种子发芽",
  undo:"当天修正", recovery:"跨日恢复", pause:"暂停确认", paused:"已暂停",
  reschedule:"改期预览", finish:"完成确认", completed:"原计划内完成", extended:"延期后完成",
  wilt:"单株逾期", batch:"批次反馈 · 第一株", batchB:"批次反馈 · 第二株",
  journal:"植物图鉴", journalA:"图鉴 · 课程报告", journalInPlan:"图鉴 · 原计划内完成", journalB:"图鉴 · 准备读书分享",
  journalEmpty:"图鉴空态", report:"报告 · 课程报告", reportWilt:"报告 · 阅读笔记",
  reportLive:"报告 · 作品集", matrix:"植物视觉状态矩阵"
};
const taskA={title:"课程报告", kind:"cosmos",stage:"sprout",damage:0,due:"12 月 9 日"};
const taskB={title:"作品集初稿",kind:"sunflower",stage:"mature",damage:0,due:"12 月 11 日"};
const taskC={title:"阅读笔记",kind:"lavender",stage:"growing",damage:2,due:"12 月 9 日"};
const taskD={title:"周末阅读提纲",kind:"tulip",stage:"seed",damage:0,due:"12 月 12 日"};
const secondOverdue={title:"会议材料",kind:"sunflower",stage:"growing",damage:1,due:"12 月 9 日"};
const nav = document.querySelector("#main-nav");
const layout = document.querySelector("#content");
const picker = document.querySelector("#views");
picker.innerHTML = Object.entries(scenes).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join("");
let preservePickerFocus=false;
picker.addEventListener("change",()=>{ preservePickerFocus=true; location.hash=picker.value; });

function link(text, where, style="ghost", extra="") {return '<a class="btn '+style+'" href="#'+where+'" '+extra+'>'+text+'</a>';}
function action(text, where, style="secondary"){return '<button type="button" class="btn '+style+'" data-view="'+where+'">'+text+'</button>';}
function status(text, type=""){return '<span class="status '+type+'">'+text+'</span>';}
function dates(list, klass="dates"){return '<dl class="'+klass+'">'+list.map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join("")+'</dl>';}
function portrait(t,result="",extra=""){return '<div class="portrait '+extra+'">'+plant(t.kind,t.stage,t.damage,result)+'</div>';}
function options(t){return grow[t.stage]+" · "+health[t.damage];}
function pageIntro(title, subtitle="", ecology=false, date="12 月 8 日", empty=false, feedbackOpen=false){
  return '<div class="topline"><div class="intro"><h1>'+title+'</h1>'+(subtitle?'<p>'+subtitle+'</p>':'')+'</div>'+
    (ecology?'<div class="top-actions"><div class="sim"><span><strong>演示模式</strong> · 模拟日期 '+date+'</span><button class="btn ghost" type="button" disabled title="静态视觉评审，使用预览场景切换">推进到明天</button></div>'+(empty?'':feedbackOpen?'<button class="btn secondary" disabled>＋ 放入任务</button>':link("＋ 放入任务","create","secondary"))+'</div>':'')+'</div>';
}
function tank(tasks, selected, empty=false, feedbackOpen=false){
  const routes=["terrarium","sunflower","lavender","seed"];
  const slots=tasks.map((task,index)=>{
    const label=task.result==="bloom"?"盛开":task.result==="wilt"?"枯萎":grow[task.stage]+(task.damage?" · "+health[task.damage]:"");
    return '<div class="slot-position"><button type="button" class="slot" '+(task.result||feedbackOpen?'disabled':'data-view="'+routes[index]+'"')+' aria-pressed="'+(index===selected)+'" aria-label="'+task.title+'，'+label+'">'+'<div class="slot-art">'+plant(task.kind,task.stage,task.damage,task.result,{grounded:true})+
      '</div><span class="soil-contact" aria-hidden="true"></span><div class="slot-labels"><span>'+task.title+'</span><small>'+label+'</small></div></button></div>';
  }).join("");
  return '<section class="tank" aria-label="共享生态缸"><picture class="glass"><source media="(max-width:760px)" srcset="art/glasshouse-mobile.svg"><img src="art/glasshouse.svg" alt=""></picture><span class="tank-label">共享生态缸</span>'+
    (empty?'<div class="empty-note"><h2>缸里还没有植物</h2><p>放入一件有截止日期的任务，种下第一颗种子。</p>'+link("放入任务","create","primary")+'</div>':'<div class="slots">'+slots+'</div><div class="tank-foot"><span>点选植物查看任务</span></div>')+'</section>';
}
function panel(title, note, body, type="", back="terrarium"){
  return '<aside class="panel '+type+'" aria-label="'+title+'"><div class="panel-head"><div>'+(note?'<p class="small">'+note+'</p>':'')+'<h2 tabindex="-1">'+title+'</h2></div>'+link("×",back,"ghost close",'aria-label="返回"')+'</div>'+body+'</aside>';
}
function detail(t, remaining, note="今天尚未记录"){
  const designOnly=t.title!=="课程报告";
  const canPreviewLimit=t===taskC&&note==="今天尚未记录";
  const limitControls='<div class="row">'+link("今天先推迟","postponeCapped","secondary")+'</div>';
  const controls=canPreviewLimit?link("今天做一点","advanceCapped","primary full")+limitControls:designOnly?'<button class="btn full" disabled>今天做一点</button><div class="row"><button class="btn secondary" disabled>今天先推迟</button><button class="btn secondary" disabled>休息或暂时受阻</button></div><p class="small">可在「预览场景」中查看行为面板。</p>':link("今天做一点","advance","primary full")+'<div class="row">'+link("今天先推迟","postpone","secondary")+link("休息或暂时受阻","pause","secondary")+'</div><div class="links">'+link("标记完成","finish")+link("修改截止日期","reschedule")+link("查看行为报告","reportInProgress")+'</div>';
  return panel(t.title,species[t.kind].name,portrait(t,"","detail-portrait")+status(options(t),t.damage?"warm":"")+
    dates([["当前截止日期",t.due],["当前剩余",""+remaining+" 个日历日"]],"detail-data")+
    '<p class="subnote">'+note+'</p>'+
    controls);
}
// These dates and outcomes identify visual fixtures, not application state.
function postponement(capped = false){
  const task=capped?taskC:taskA;
  const frame=capped?"23 47 125 121":"24 87 112 81";
  const predictedDamage=capped?2:1;
  const back=capped?"lavender":"terrarium";
  const current=plant(task.kind,task.stage,task.damage,"",{frame});
  const future=plant(task.kind,task.stage,predictedDamage,"",{frame});
  const change=capped?"已达受损上限，预计形态保持重度衰败。":"茎略弯，叶片向下垂；植物仍是幼苗。";
  return panel("今天先推迟",task.title,
    '<div class="compare consequence-compare">'+
      '<figure><figcaption><b>当前状态</b><span>'+options(task)+'</span></figcaption>'+current+'</figure>'+
      '<figure class="predicted"><figcaption><b>预计状态</b><span>'+grow[task.stage]+' · '+health[predictedDamage]+'</span></figcaption>'+future+'</figure></div>'+
    '<div class="preview-explanation"><p>'+change+'</p><p class="small">预计变化尚未发生。</p></div>'+
    '<section class="consequence-window" aria-label="剩余日历日预览">'+
      '<div class="window-dates"><span aria-hidden="true"></span><span>12 月 8 日</span><span>12 月 9 日截止</span></div>'+
      '<div class="window-row"><strong>今天剩 2 天</strong><span class="window-day" aria-hidden="true"></span><span class="window-day" aria-hidden="true"></span></div>'+
      '<div class="window-row"><strong>明天剩 1 天</strong><span class="window-day passed" aria-hidden="true">届时已过</span><span class="window-day" aria-hidden="true"></span></div>'+
      '<p class="small">日历日含截止当天。剩余窗口随日期缩短，确认推迟后仍是 12 月 8 日。</p></section>'+
    link("记录今天做的一点",capped?"advanceCapped":"advance","primary full")+
    '<div class="row">'+action("确认今天先推迟",capped?"maxdamage":"postponed")+link("取消",back)+'</div>',"consequence-panel",back);
}
function create(){
  return panel("放入任务","",'<div class="form-fields"><label>任务名称<input autocomplete="off" placeholder="例如：写完课程报告"></label><label>截止日期<input type="date" min="2026-12-08"><span class="aux">可选择模拟今天或之后的日期。</span></label></div><div class="row">'+action("放入生态缸","seed","primary")+link("取消","terrarium")+'</div>');
}
function advancing(capped = false){
  const task=capped?taskC:taskA;
  const back=capped?"postponeCapped":"terrarium";
  return panel("今天做一点",task.title,'<div class="form-fields"><label>今天已经做了什么？<textarea placeholder="例如：写完了开头两段"></textarea></label></div><div class="row">'+action("记录这一步",capped?"recoveryCapped":"grown","primary")+link("取消",back)+'</div>',"",back);
}
function reschedule(){
  return panel("修改截止日期",taskA.title,dates([["原始截止日期","12 月 9 日"],["当前有效截止日期","12 月 9 日"]])+
    '<div class="form-fields"><label>新截止日期<input type="date" min="2026-12-08" value="2026-12-10"><span class="aux">调整后窗口 4 个日历日，剩余 3 个。</span></label></div>'+
    '<p class="subnote">已有推进、推迟记录和植物状态都会保留。</p><div class="row"><button class="btn primary" disabled>保存截止日期</button>'+link("取消","terrarium")+'</div>');
}
function feedback(which){
  const lost=["wilt","batch","batchB"].includes(which);
  const paired=which==="batch"||which==="batchB";
  const delayed=which==="extended";
  const chosen=which==="batchB"?secondOverdue:lost?taskC:taskA;
  const message=lost?"已过 12 月 9 日。这株植物已枯萎，行为记录仍可查看。":delayed?
    "你在调整后的截止日期内完成了任务，植物已收录图鉴。":"按时完成。植物已开花并收录图鉴。";
  const batchLinks=paired?'<div class="row batch">'+link(taskC.title,"batch","ghost",which==="batch"?'aria-current="true"':'')+
    link(secondOverdue.title,"batchB","ghost",which==="batchB"?'aria-current="true"':'')+'</div>':"";
  return panel(paired?"2 株植物已结束":chosen.title,paired?"结束反馈 · 同一批次":"任务结束反馈",batchLinks+
    portrait(chosen,lost?"wilt":"bloom",lost?"dry":"")+status(lost?"逾期":delayed?"延期后完成":"原计划内完成",lost?"warm":"flower")+
    (paired?'<h3>'+chosen.title+'</h3>':'')+'<p>'+message+'</p>'+
    '<p class="small">'+(lost?"有效截止日期 12 月 9 日":delayed?"原始截止 12 月 8 日 · 12 月 9 日完成":"有效截止日期 12 月 9 日 · 12 月 9 日完成")+'</p>'+
    '<div class="row">'+(lost?'':link("查看图鉴",delayed?"journalA":"journalInPlan","primary"))+
    link("查看行为报告",which==="batchB"?"reportMeeting":lost?"reportWilt":delayed?"report":"reportInPlan",lost?"secondary":"ghost")+
    link("返回生态缸","terrarium")+'</div><p class="small">'+
    (paired?"离开这个反馈时，本批任务会一并归档。":"离开这个反馈时，任务会归档。")+'</p>',"feedback");
}
const examples={
  sprouted:[{...taskD,stage:"sprout"},"这一步已记录。种子发芽了。"],
  grown:[{...taskA,stage:"growing"},"这一步已记录，植物又长了一点。"],
  delayedSprout:[{...taskD,stage:"sprout",damage:2},"这一步已记录。种子发芽了。叶芽还带着先前的受损，之后推进可以逐步恢复。"],
  undo:[{...taskA,stage:"growing"},"今天已改记为推进，暂记的受损已撤回。这一步已记录，植物又长了一点。"],
  recovery:[taskA,"这一步已记录，植物恢复了一级。"],
  recoveryCapped:[{...taskC,damage:1},"这一步已记录，植物恢复了一级。"]
};
const results=["completed","extended","wilt","batch","batchB"];
function terrarium(view){
  if(view==="empty")return pageIntro("生态缸","把一件想往后放的事种进缸里。每做一点，植物就会回应。",true,"12 月 1 日",true)+
    '<div class="workspace empty">'+tank([],0,true)+'</div>';
  const tasks=[taskA,taskB,taskC,taskD];
  let selected=({seed:3,sunflower:1,lavender:2,maxdamage:2,postponeCapped:2,advanceCapped:2,recoveryCapped:2})[view]??0;
  const date=["recovery","completed","extended"].includes(view)?"12 月 9 日":["wilt","batch","batchB"].includes(view)?"12 月 10 日":"12 月 8 日";
  let body="";
  if(examples[view]){
    const [task,label]=examples[view];
    if(task.kind==="tulip")selected=3;
    tasks[selected]=task;
    const comparison=view==="recovery"?'<div class="compare"><figure>'+plant("cosmos","sprout",1)+'<figcaption><b>推进前</b>幼苗 · 轻度衰败</figcaption></figure><figure>'+plant("cosmos","sprout")+'<figcaption><b>已恢复</b>幼苗 · 健康</figcaption></figure></div>':portrait(task);
    body=panel(task.title,"今天做一点",comparison+status(options(task),task.damage?"warm":"")+'<p class="success">'+label+'</p>'+link("返回生态缸","terrarium"));
  }else if(results.includes(view)){
    selected=0;
    if(view==="completed"||view==="extended")tasks[0]={...taskA,result:"bloom"};
    else{
      tasks[0]={...taskA,due:"12 月 11 日"};
      selected=2;
      tasks[2]={...taskC,result:"wilt"};
      if(view.startsWith("batch")){
        tasks[1]={...taskC,result:"wilt"};
        tasks[2]={...secondOverdue,result:"wilt"};
        selected=view==="batchB"?2:1;
      }
    }
    body=feedback(view);
  }else{
    if(view==="postponed")tasks[0]={...taskA,damage:1};
    const panels={
      create,postpone:postponement,postponeCapped:()=>postponement(true),advance:advancing,advanceCapped:()=>advancing(true),reschedule,
      pause:()=>panel("休息或暂时受阻",taskA.title,'<p>今天休息或暂时受阻？</p><div class="row">'+action("确认暂停","paused")+link("取消","terrarium")+'</div>'),
      finish:()=>panel("标记完成",taskA.title,'<p>确认已完成「课程报告」？</p><div class="row">'+action("确认完成","completed","primary")+link("取消","terrarium")+'</div>')
    };
    const notes={postponed:"今天暂记为推迟。植物呈轻度衰败。今天仍可记录实际推进。",maxdamage:"今天的推迟已暂记。植物保持重度衰败，实际推进可以帮助它恢复。",paused:"今天已暂记为暂停。截止日期照常计算。"};
    body=panels[view]?panels[view]():detail(tasks[selected],[2,4,2,5][selected],notes[view]);
  }
  return pageIntro("生态缸","把一件想往后放的事种进缸里。每做一点，植物就会回应。",true,date,false,results.includes(view))+
    '<div class="workspace">'+tank(tasks,selected,false,results.includes(view))+body+'</div>';
}
function life(kind,steps){
  return '<div class="life-grid">'+steps.map(([stage,damage,result,label])=>'<figure>'+plant(kind,stage,damage,result)+'<figcaption>'+label+'</figcaption></figure>').join("")+'</div>';
}
const journalTasks=[
  {title:"课程报告",kind:"cosmos",stage:"sprout",damage:0,label:"延期后完成",date:"12 月 9 日",view:"journalA"},
  {title:"准备读书分享",kind:"sunflower",stage:"mature",damage:0,label:"原计划内完成",date:"12 月 8 日",view:"journalB"},
  {title:"整理项目笔记",kind:"tulip",stage:"mature",damage:0,label:"原计划内完成",date:"12 月 8 日",view:"journalC"},
  {title:"读完一章节",kind:"cosmos",stage:"growing",damage:0,label:"原计划内完成",date:"12 月 7 日",view:"journalD"}
];
function journal(view){
  if(view==="journalEmpty")return pageIntro("植物图鉴")+'<section class="paper empty-page"><h2>图鉴里还没有开花的植物</h2><p>按时完成的任务会在这里留下生长历程。</p>'+link("返回生态缸","empty","primary")+'</section>';
  const entries=view==="journalInPlan"?[{...journalTasks[0],label:"原计划内完成",view},...journalTasks.slice(1)]:journalTasks;
  const chosen=entries.find(t=>t.view===view);
  const list=entries.map(t=>'<a class="entry" href="#'+t.view+'" '+(chosen===t?'aria-current="true"':'')+'>'+
    portrait(t,"bloom")+'<span class="species-name">'+species[t.kind].name+' · '+t.date+'完成</span><h2>'+t.title+'</h2>'+status(t.label,"flower")+'</a>').join("");
  const steps=chosen&&["journalA","journalInPlan"].includes(chosen.view)?
    [["seed",0,"","种子"],["sprout",1,"","推迟 · 幼苗"],["sprout",0,"bloom","完成 · 盛开"]]:
    [["seed",0,"","种子"],[chosen?.stage||"mature",0,"","推进"],[chosen?.stage||"mature",0,"bloom","完成 · 盛开"]];
  return pageIntro("植物图鉴","每株植物都保留着一项按时完成的任务。")+
    '<div class="journal-layout"><section class="journal-grid" aria-label="已收录植物">'+list+'</section>'+
    (chosen?panel(chosen.title,species[chosen.kind].name,status(chosen.label,"flower")+'<h3>成长历程</h3>'+life(chosen.kind,steps)+
    link("查看行为报告",chosen.view==="journalA"?"report":chosen.view==="journalInPlan"?"reportInPlan":chosen.view==="journalB"?"reportSharing":chosen.view==="journalC"?"reportNotes":"reportChapter","secondary"),"","journal"):
    '<aside class="paper empty-page"><h2>成长历程</h2><p>点选一株植物，查看它从种子到盛开的记录。</p></aside>')+'</div>';
}
const records={
  report:{title:"课程报告",kind:"cosmos",label:"延期后完成",period:["12 月 8 日","12 月 9 日",2,3],counts:[2,1,0,0,1],first:"12 月 7 日",changes:"12 月 8 日 · 截止日期从 12 月 8 日改为 12 月 9 日",delta:"修改 1 次 · 延期 1 天 · 提前 0 天",events:[["12 月 9 日","实际推进，植物恢复一级。同日确认完成，开花。"],["12 月 8 日","主动推迟，幼苗轻度衰败。"],["12 月 7 日","列出了三个小标题，种子发芽。"]],steps:[["sprout",0,"","发芽"],["sprout",1,"","轻度衰败"],["sprout",0,"bloom","盛开"]]},
  reportWilt:{title:"阅读笔记",kind:"lavender",label:"逾期",period:["12 月 9 日","12 月 9 日",5,5],counts:[2,2,0,1,0],first:"12 月 5 日",events:[["12 月 10 日","越过有效截止日期，植物枯萎。"],["12 月 9 日","未记录。"],["12 月 8 日","主动推迟，植株重度衰败。"],["12 月 7 日","主动推迟，植株轻度衰败。"],["12 月 6 日","摘录了第二章的要点，植物成长。"],["12 月 5 日","记下第一章标题，种子发芽。"]],steps:[["sprout",0,"","发芽"],["growing",2,"","重度衰败"],["growing",2,"wilt","枯萎"]]},
  reportLive:{title:"作品集初稿",kind:"sunflower",label:"进行中",period:["12 月 11 日","12 月 11 日",7,7],remaining:[4,3],counts:[3,0,0,0,0],first:"12 月 5 日",events:[["12 月 8 日","今天尚未记录。"],["12 月 7 日","标注了三张插图，植物成熟。"],["12 月 6 日","完成了封面排版，植物成长。"],["12 月 5 日","列出作品顺序，种子发芽。"]],steps:[["sprout",0,"","幼苗"],["growing",0,"","成长"],["mature",0,"","成熟"]]},
  reportInProgress:{title:"课程报告",kind:"cosmos",label:"进行中",period:["12 月 9 日","12 月 9 日",3,3],remaining:[2,1],counts:[1,0,0,0,0],first:"12 月 7 日",events:[["12 月 8 日","今天尚未记录。"],["12 月 7 日","列出了三个小标题，种子发芽。"]],steps:[["seed",0,"","种子"],["sprout",0,"","幼苗"]]}
};
function shortRecord(title,kind,due,completedOn){
  return {title,kind,label:"原计划内完成",period:[due,due,1,1],counts:[1,0,0,0,0],first:"未单独记录",events:[[completedOn,"建档，当天确认完成。"]],steps:[["seed",0,"","种子"],["seed",0,"bloom","盛开"]]};
}
records.reportSharing=shortRecord("准备读书分享","sunflower","12 月 8 日","12 月 8 日");
records.reportNotes=shortRecord("整理项目笔记","tulip","12 月 8 日","12 月 8 日");
records.reportChapter=shortRecord("读完一章节","cosmos","12 月 7 日","12 月 7 日");
records.reportInPlan={...records.report,label:"原计划内完成",period:["12 月 9 日","12 月 9 日",3,3],changes:"",delta:""};
records.reportMeeting={title:"会议材料",kind:"sunflower",label:"逾期",period:["12 月 9 日","12 月 9 日",3,3],counts:[2,1,0,0,0],first:"12 月 7 日",events:[["12 月 10 日","越过有效截止日期，植物枯萎。"],["12 月 9 日","主动推迟。"],["12 月 8 日","整理完手头材料。"],["12 月 7 日","起草会议主题。"]],steps:[["seed",0,"","种子"],["growing",1,"","衰败"],["growing",1,"wilt","枯萎"]]};
function report(view){
  const item=records[view], names=["推进及完成类日","主动推迟日","暂停或受阻日","未记录日","恢复日"];
  const history=Object.entries(records).filter(([key])=>key===view||(!["reportInProgress","reportInPlan"].includes(key)&&!(["reportInProgress","reportInPlan"].includes(view)&&key==="report"))).map(([key,t])=>'<a href="#'+key+'" '+(key===view?'aria-current="true"':'')+'><strong>'+t.title+'</strong><small>'+t.label+'</small></a>').join("");
  return pageIntro("拖延成本报告")+'<div class="report-layout"><aside class="paper history"><h3>任务历史</h3>'+history+'</aside>'+
    '<article class="paper log"><div class="section-head"><h2>'+item.title+'</h2>'+status(item.label,item.label==="逾期"?"warm":"")+'</div>'+
    dates([["原始截止日期",item.period[0]],["有效截止日期",item.period[1]],["原始截止窗口",item.period[2]+" 个日历日"],["有效截止窗口",item.period[3]+" 个日历日"]])+
    '<p class="small">日历日含截止当天，不代表实际工时。'+(item.remaining?"当前剩余 "+item.remaining[0]+" 个日历日，明天剩 "+item.remaining[1]+" 个。":"结束后剩余日历日不适用。")+'</p>'+
    dates(item.counts.map((n,i)=>[names[i],n]),"stats")+
    '<p class="small">首次实际推进日期 · '+item.first+'</p><h3>行为与植物历程</h3>'+life(item.kind,item.steps)+
    '<ol class="timeline">'+item.events.map(([date,event])=>'<li><time>'+date+'</time><span>'+event+'</span></li>').join("")+'</ol>'+
    '<h3>截止日期变更</h3><p>'+ (item.changes||"未修改截止日期") +'</p>'+(item.delta?'<p class="small">'+item.delta+'</p>':'')+'</article></div>';
}
function matrix(){
  const columns=[["seed",0,"","种子"],["sprout",0,"","幼苗"],["growing",0,"","成长"],["mature",0,"","成熟"],["mature",1,"","轻度衰败"],["mature",2,"","重度衰败"],["mature",0,"bloom","盛开"],["mature",2,"wilt","枯萎"]];
  return pageIntro("植物视觉状态矩阵")+'<div class="paper matrix" tabindex="0" aria-label="横向滚动查看植物矩阵"><table><thead><tr><th scope="col">品种</th>'+columns.map(c=>'<th scope="col">'+c[3]+'</th>').join("")+'</tr></thead><tbody>'+Object.entries(species).map(([kind,p])=>'<tr><th scope="row">'+p.name+'</th>'+columns.map(([stage,damage,result])=>'<td>'+plant(kind,stage,damage,result)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>'+
    '<div class="paper"><h3>受损种子的组合</h3>'+life("tulip",[["seed",2,"","种子 · 重度衰败"],["sprout",2,"","幼苗 · 重度衰败"],["sprout",1,"","幼苗 · 轻度衰败"]])+'</div>';
}
let hasRendered=false;
function render(){
  let key=location.hash.slice(1)||"terrarium";
  if(!Object.hasOwn(scenes,key)&&!Object.hasOwn(records,key)&&!journalTasks.some(t=>t.view===key))key="terrarium";
  if(Object.hasOwn(scenes,key))picker.value=key;
  else picker.value=key.startsWith("report")?"report":"journal";
  const base=key.startsWith("journal")?"journal":key.startsWith("report")?"report":key==="matrix"?"":"terrarium";
  for(const link of nav.querySelectorAll("a")){
    if(link.hash==="#"+base)link.setAttribute("aria-current","page"); else link.removeAttribute("aria-current");
  }
  layout.innerHTML='<div class="preview-in">'+(key==="matrix"?matrix():base==="journal"?journal(key):base==="report"?report(key):terrarium(key))+'</div>';
  if(hasRendered&&preservePickerFocus){
    picker.focus({preventScroll:true}); window.scrollTo(0,0);
  }else if(hasRendered){
    const target=base==="terrarium"&&key!=="terrarium"&&key!=="empty"?layout.querySelector(".panel h2"):null;
    (target||layout).focus({preventScroll:true});
    if(target&&matchMedia("(max-width: 760px)").matches){
      const consequence=target.closest(".consequence-panel");
      if(consequence)consequence.scrollIntoView({block:"start"});
      else target.scrollIntoView({block:"nearest"});
    }else window.scrollTo(0,0);
  }
  hasRendered=true;
  preservePickerFocus=false;
}
layout.addEventListener("click",event=>{
  const trigger=event.target.closest("[data-view]");
  if(trigger)location.hash=trigger.dataset.view;
});
layout.addEventListener("keydown",event=>{
  if(event.key!=="Escape")return;
  const exit=layout.querySelector(".panel .close");
  if(exit){event.preventDefault();exit.click();}
});
addEventListener("hashchange",render);
render();
