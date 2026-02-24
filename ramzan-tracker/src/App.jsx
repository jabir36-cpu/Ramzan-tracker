import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, ReferenceLine, AreaChart, Area } from "recharts";

const RAMZAN_START = new Date("2026-02-19");
const RAMZAN_END   = new Date("2026-03-20");
const GOLD = "#C8973A", GOLD_L = "#E8B96A", NAVY = "#080F1E";
const CATEGORIES = ["Food","Charity/Zakat","Mosque Donation","Gifts & Clothes","Groceries","Other"];
const TIMES = ["Sehri","Iftar","General"];
const PIE_COLORS = ["#C8973A","#2D8F6F","#E07B54","#5B8DD9","#C25A9E","#7EC8A0"];
const CURRENCIES = {
  "₹ INR":{s:"₹",r:1},"$ USD":{s:"$",r:0.012},
  "AED":{s:"AED",r:0.044},"SAR":{s:"SAR",r:0.045},"£ GBP":{s:"£",r:0.0095}
};
const DUAS = [
  ["اللَّهُمَّ تَقَبَّلْ صِيَامَنَا","O Allah, accept our fasting"],
  ["رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً","Our Lord, give us good in this world"],
  ["اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي","O Allah, You are forgiving — forgive me"],
  ["اللَّهُمَّ بَارِكْ لَنَا فِيمَا رَزَقْتَنَا","O Allah, bless what You have provided us"],
  ["رَبَّنَا تَقَبَّلْ مِنَّا","Our Lord, accept from us"],
  ["يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ","O Ever-Living — I seek help through Your mercy"],
  ["سُبْحَانَ اللَّهِ وَبِحَمْدِهِ","Glory be to Allah and His is the praise"],
  ["حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ","Allah is sufficient for us"],
  ["لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ","There is no god but You — Glory be to You"],
  ["اللَّهُمَّ اجْعَلِ الْقُرْآنَ رَبِيعَ قَلْبِي","O Allah, make the Quran the spring of my heart"],
];
const QADR_NIGHTS = [21,23,25,27,29];


const INIT_DB = () => ({
  users:[],
  data:{},
  budgets:{},
  dayBudgets:{},
});

const rDay    = ds => { const n=Math.round((new Date(ds)-RAMZAN_START)/86400000)+1; return n>0?`Day ${n}`:"–"; };
const fmtDate = ds => new Date(ds).toLocaleDateString("en-IN",{day:"2-digit",month:"short"});
const ini     = n  => { const r=n.trim().split(" ").map(x=>x[0]).join("").toUpperCase().slice(0,2); return r.length>=2?r:r+r; };
const cvtFmt  = (amt,cur) => { const c=CURRENCIES[cur],v=amt*c.r; return ["AED","SAR"].includes(c.s)?`${Math.round(v).toLocaleString()} ${c.s}`:`${c.s}${Math.round(v).toLocaleString()}`; };

const gs = {
  card:     {background:"rgba(255,255,255,0.04)",border:"1px solid rgba(200,151,58,0.22)",borderRadius:16,backdropFilter:"blur(12px)",boxShadow:"0 4px 24px rgba(0,0,0,0.25)",transition:"box-shadow .2s ease,transform .2s ease"},
  secTitle: {fontSize:10,letterSpacing:3,color:GOLD,textTransform:"uppercase",marginBottom:10},
  input:    {background:"rgba(8,15,30,0.85)",color:"#E0D8C8",border:"1px solid rgba(200,151,58,0.28)",borderRadius:8,padding:"9px 12px",fontSize:13,fontFamily:"Georgia,serif",outline:"none",width:"100%",boxSizing:"border-box",transition:"border-color .2s ease,box-shadow .2s ease"},
  btn:      {background:`linear-gradient(135deg,${GOLD},${GOLD_L})`,color:NAVY,border:"none",borderRadius:9,padding:"9px 18px",fontSize:12,fontWeight:"bold",cursor:"pointer",transition:"opacity .15s ease,transform .15s ease,box-shadow .15s ease",boxShadow:`0 2px 10px rgba(200,151,58,0.25)`},
  btnGhost: {background:"transparent",border:"1px solid rgba(200,151,58,0.32)",borderRadius:9,padding:"9px 18px",fontSize:12,color:GOLD,cursor:"pointer",transition:"background .15s ease,border-color .15s ease,transform .15s ease"},
};
const tagStyle = t => ({display:"inline-block",borderRadius:5,padding:"2px 8px",fontSize:11,transition:"opacity .15s",
  background:t==="Sehri"?"rgba(126,200,224,0.15)":t==="Iftar"?"rgba(200,151,58,0.15)":"rgba(45,143,111,0.15)",
  color:t==="Sehri"?"#7EC8E0":t==="Iftar"?GOLD_L:"#7EC8A0"
});

// ── INSIGHTS ENGINE ──────────────────────────────────────────────
function generateInsights(expenses, total, sehriT, iftarT, zakatT, avgDay){
  if(expenses.length < 2) return [{type:"info",icon:"📊",title:"Not enough data yet",body:"Add more expenses to unlock insights — they appear once you have at least 2 entries."}];
  const insights = [];

  // Week-over-week comparison
  const byWeek={1:0,2:0,3:0,4:0};
  expenses.forEach(e=>{
    const d=Math.round((new Date(e.date)-RAMZAN_START)/86400000)+1;
    byWeek[d<=7?1:d<=14?2:d<=21?3:4]+=e.amount;
  });
  const weeksWithData=Object.entries(byWeek).filter(([,v])=>v>0);
  if(weeksWithData.length>=2){
    const [w1k,w1v]=weeksWithData[weeksWithData.length-2];
    const [w2k,w2v]=weeksWithData[weeksWithData.length-1];
    if(w1v>0){
      const chg=((w2v-w1v)/w1v*100);
      insights.push({
        type:chg>20?"warning":chg<-10?"positive":"info",
        icon:chg>0?"📈":"📉",
        title:`Week ${w2k} vs Week ${w1k}: ${Math.abs(chg).toFixed(0)}% ${chg>0?"more":"less"}`,
        body:`₹${Math.round(w2v).toLocaleString()} in Week ${w2k} vs ₹${Math.round(w1v).toLocaleString()} in Week ${w1k}. ${chg>20?"Spending is accelerating — keep an eye on your budget.":chg<-10?"You're spending less as Ramzan progresses. Great discipline.":"Spending is fairly consistent week to week."}`
      });
    }
  }

  // Top category dominance
  const byCat={};
  expenses.forEach(e=>{byCat[e.category]=(byCat[e.category]||0)+e.amount;});
  const topCats=Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  if(topCats.length>0&&total>0){
    const [cat,amt]=topCats[0];
    const pct=(amt/total*100);
    insights.push({
      type:pct>60?"warning":pct>40?"info":"positive",
      icon:"🏆",
      title:`${cat} is ${pct.toFixed(0)}% of all spending`,
      body:`₹${Math.round(amt).toLocaleString()} of ₹${Math.round(total).toLocaleString()} total. ${pct>60?"That's quite dominant — worth reviewing if this aligns with your priorities.":pct>40?"Your biggest expense category. Reasonable but worth monitoring.":"Spending is well distributed across categories."}`
    });
  }

  // Sehri vs Iftar ratio
  if(sehriT>0&&iftarT>0){
    const ratio=(iftarT/sehriT);
    insights.push({
      type:ratio>3?"warning":ratio>2?"info":"positive",
      icon:"⚖️",
      title:`Iftar costs ${ratio.toFixed(1)}x more than Sehri`,
      body:`Sehri: ₹${Math.round(sehriT).toLocaleString()} · Iftar: ₹${Math.round(iftarT).toLocaleString()}. ${ratio>3?"Iftar spending is very high — most of your food budget goes to evening meals.":ratio>2?"Typical Ramzan pattern. Consider if Sehri meals could be more filling.":"Good balance between morning and evening food spend."}`
    });
  }

  // Charity check
  if(total>0){
    const pct=(zakatT/total*100);
    if(zakatT===0){
      insights.push({type:"info",icon:"🤲",title:"No Charity/Zakat recorded yet",body:"You haven't logged any charity or Zakat. Ramzan is the best time for giving — even small amounts count."});
    } else {
      insights.push({
        type:pct>=10?"positive":pct>=5?"info":"warning",
        icon:"🤲",
        title:`Charity is ${pct.toFixed(1)}% of your total spending`,
        body:`₹${Math.round(zakatT).toLocaleString()} given so far. ${pct>=10?"Excellent — a generous portion of your Ramzan budget is going toward giving.":pct>=5?"A good start. Keep it going through the blessed nights.":"Consider increasing charity — especially in the last 10 nights."}`
      });
    }
  }

  // Projected total by Eid
  const daysRecorded=new Set(expenses.map(e=>e.date)).size;
  if(daysRecorded>0){
    const projected=Math.round((total/daysRecorded)*30);
    insights.push({
      type:"info",icon:"🔮",
      title:`At this pace: ₹${projected.toLocaleString()} by Eid`,
      body:`Based on ₹${Math.round(avgDay).toLocaleString()}/day avg across ${daysRecorded} recorded day${daysRecorded!==1?"s":""}. Projected 30-day total is ₹${projected.toLocaleString()}.`
    });
  }

  // Biggest single day
  const byDay={};
  expenses.forEach(e=>{byDay[e.date]=(byDay[e.date]||0)+e.amount;});
  const dayEntries=Object.entries(byDay).sort((a,b)=>b[1]-a[1]);
  if(dayEntries.length>1){
    const [topDate,topAmt]=dayEntries[0];
    const dn=Math.round((new Date(topDate)-RAMZAN_START)/86400000)+1;
    insights.push({
      type:"info",icon:"📅",
      title:`Day ${dn} was your highest spending day`,
      body:`₹${Math.round(topAmt).toLocaleString()} spent on ${fmtDate(topDate)} — ${(topAmt/avgDay).toFixed(1)}x your daily average. ${topAmt>avgDay*2?"More than double your usual — likely a special occasion or bulk purchase.":"Slightly above your daily average."}`
    });
  }

  // Gift spending
  const gifts=expenses.filter(e=>e.isGift);
  if(gifts.length>0&&total>0){
    const giftTotal=gifts.reduce((s,e)=>s+e.amount,0);
    insights.push({
      type:"positive",icon:"🎁",
      title:`${gifts.length} gift purchase${gifts.length!==1?"s":""} · ₹${Math.round(giftTotal).toLocaleString()}`,
      body:`Gift spending is ${(giftTotal/total*100).toFixed(1)}% of your total. ${giftTotal>total*0.2?"Gifts are a significant part of your Ramzan budget.":"A modest, well-balanced amount going toward Eid preparations."}`
    });
  }

  return insights;
}

// ── BUDGET RING ──────────────────────────────────────────────────
function BudgetRing({pct,total,budget,fmt}){
  const r=52,cx=70,cy=70,circ=2*Math.PI*r;
  const dash=Math.min(pct/100,1)*circ;
  const color=pct>=100?"#e06060":pct>=80?"#f0c060":"#5ecfa0";
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center"}}>
      <svg width={140} height={140}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={10}/>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={10}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`} style={{transition:"stroke-dasharray .6s ease"}}/>
        <text x={cx} y={cy-10} textAnchor="middle" fill={color} fontSize={18} fontWeight="bold" fontFamily="Georgia,serif">{pct.toFixed(0)}%</text>
        <text x={cx} y={cy+8}  textAnchor="middle" fill="#E0D8C8" fontSize={10} fontFamily="Georgia,serif">used</text>
        <text x={cx} y={cy+24} textAnchor="middle" fill="#7A7060" fontSize={9}  fontFamily="Georgia,serif">{fmt(total)}</text>
      </svg>
      <div style={{fontSize:10,color:"#7A7060",marginTop:-4}}>of {fmt(budget)} budget</div>
    </div>
  );
}

// ── CONFIRM MODAL ────────────────────────────────────────────────
function ConfirmModal({onYes,onNo}){
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000}} className="rt-modal-wrap">
      <div className="rt-card" style={{...gs.card,padding:"28px 32px",maxWidth:300,textAlign:"center"}}>
        <div style={{fontSize:22,marginBottom:10}}>🗑️</div>
        <div style={{fontSize:14,color:"#E0D8C8",marginBottom:20}}>Delete this expense?</div>
        <div style={{display:"flex",gap:10,justifyContent:"center"}}>
          <button onClick={onYes} className="rt-btn" style={{...gs.btn,background:"rgba(220,60,60,0.85)",color:"#fff"}}>Delete</button>
          <button onClick={onNo}  className="rt-ghost" style={gs.btnGhost}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── BUDGET MODAL ─────────────────────────────────────────────────
function BudgetModal({budget,dayBudget,onSave,onClose}){
  const [b,setB]   = useState(String(budget));
  const [db2,setDb2] = useState(String(dayBudget));
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:16}} className="rt-modal-wrap">
      <div className="rt-card" style={{...gs.card,padding:"24px 22px",maxWidth:340,width:"100%"}}>
        <div style={{fontSize:13,color:GOLD,letterSpacing:3,marginBottom:16}}>⚙️ BUDGET</div>
        <div style={{marginBottom:12}}>
          <div style={{fontSize:8,color:GOLD,letterSpacing:2,marginBottom:5}}>TOTAL RAMZAN BUDGET (₹)</div>
          <input type="number" value={b} onChange={e=>setB(e.target.value)} min="0" step="500" className="rt-input" style={gs.input}/>
        </div>
        <div style={{marginBottom:18}}>
          <div style={{fontSize:8,color:GOLD,letterSpacing:2,marginBottom:5}}>DAILY BUDGET (₹)</div>
          <input type="number" value={db2} onChange={e=>setDb2(e.target.value)} min="0" step="50" className="rt-input" style={gs.input}/>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>onSave(parseFloat(b)||0, parseFloat(db2)||0)} className="rt-btn" style={{...gs.btn,flex:1}}>💾 Save</button>
          <button onClick={onClose} className="rt-ghost" style={{...gs.btnGhost,flex:1}}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── SETTINGS MODAL ───────────────────────────────────────────────
function SettingsModal({db,user,onClose,onReset,onResetUser}){
  const [confirmReset,setConfirmReset] = useState(null); // null | 'all' | 'user'
  const allEntries = Object.values(db.data||{}).reduce((s,arr)=>s+arr.length,0);
  const userEntries = (db.data[user]||[]).length;
  const userTotal  = (db.data[user]||[]).reduce((s,e)=>s+e.amount,0);
  const storedSize = (JSON.stringify(db).length/1024).toFixed(1);

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.8)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:2000,padding:16}} className="rt-modal-wrap">
      <div className="rt-card" style={{...gs.card,padding:"24px 22px",maxWidth:380,width:"100%",maxHeight:"90vh",overflowY:"auto",animation:"popIn .22s cubic-bezier(.34,1.3,.64,1)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
          <div style={{fontSize:13,color:GOLD,letterSpacing:3}}>⚙️ SETTINGS</div>
          <button onClick={onClose} style={{background:"transparent",border:"none",color:"#7A7060",cursor:"pointer",fontSize:18,lineHeight:1}}>✕</button>
        </div>

        {/* DATA INFO */}
        <div style={{fontSize:9,color:GOLD,letterSpacing:2,marginBottom:10}}>DATA INFO</div>
        <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(200,151,58,0.15)",borderRadius:10,padding:"14px 16px",marginBottom:16}}>
          {[
            ["👤 Current user",   user],
            ["📝 Your entries",   `${userEntries} expenses`],
            ["💰 Your total",     `₹${Math.round(userTotal).toLocaleString()}`],
            ["👥 Total users",    `${db.users.length} user${db.users.length!==1?"s":""}`],
            ["📊 All entries",    `${allEntries} across all users`],
            ["💾 Storage used",   `~${storedSize} KB`],
            ["🔒 Auto-save",      "✓ On (localStorage)"],
          ].map(([label,val])=>(
            <div key={label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
              <span style={{fontSize:11,color:"#7A7060"}}>{label}</span>
              <span style={{fontSize:11,color:"#E0D8C8",fontWeight:"bold",textAlign:"right",maxWidth:"55%"}}>{val}</span>
            </div>
          ))}
        </div>

        {/* RESET OPTIONS */}
        <div style={{fontSize:9,color:GOLD,letterSpacing:2,marginBottom:10}}>RESET</div>

        {confirmReset===null&&<>
          <button onClick={()=>setConfirmReset("user")}
            style={{width:"100%",background:"rgba(220,100,60,0.08)",border:"1px solid rgba(220,100,60,0.3)",borderRadius:8,padding:"10px 14px",color:"#e08060",cursor:"pointer",fontSize:12,textAlign:"left",marginBottom:8}}>
            🗑️ Clear my expenses <span style={{fontSize:10,color:"#7A7060",display:"block",marginTop:2}}>Removes all {userEntries} entries for {user} only</span>
          </button>
          <button onClick={()=>setConfirmReset("all")}
            style={{width:"100%",background:"rgba(220,60,60,0.08)",border:"1px solid rgba(220,60,60,0.3)",borderRadius:8,padding:"10px 14px",color:"#e06060",cursor:"pointer",fontSize:12,textAlign:"left"}}>
            ⚠️ Reset everything <span style={{fontSize:10,color:"#7A7060",display:"block",marginTop:2}}>Wipes all {allEntries} entries for all {db.users.length} users</span>
          </button>
        </>}

        {confirmReset&&<div style={{background:"rgba(220,60,60,0.1)",border:"1px solid rgba(220,60,60,0.35)",borderRadius:10,padding:"14px 16px"}}>
          <div style={{fontSize:13,color:"#e06060",marginBottom:6,fontWeight:"bold"}}>
            {confirmReset==="user"?"Clear your expenses?":"Reset everything?"}
          </div>
          <div style={{fontSize:11,color:"#7A7060",marginBottom:14}}>
            {confirmReset==="user"
              ?`This will permanently delete all ${userEntries} entries for ${user}.`
              :`This will permanently delete ALL ${allEntries} entries for ALL ${db.users.length} users and reset the app.`}
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>{ confirmReset==="user"?onResetUser():onReset(); onClose(); }}
              className="rt-btn" style={{...gs.btn,background:"rgba(220,60,60,0.85)",color:"#fff",flex:1,fontSize:12}}>Yes, delete</button>
            <button onClick={()=>setConfirmReset(null)} className="rt-ghost" style={{...gs.btnGhost,flex:1,fontSize:12}}>Cancel</button>
          </div>
        </div>}

        <button onClick={onClose} className="rt-ghost" style={{...gs.btnGhost,width:"100%",marginTop:16,fontSize:12}}>Close</button>
      </div>
    </div>
  );
}

// ── SUMMARY MODAL ────────────────────────────────────────────────
function SummaryModal({user,expenses,total,sehriT,iftarT,zakatT,avgDay,onClose,onExportCSV}){
  const [copied,setCopied]=useState(false);
  const byCat={};
  expenses.forEach(e=>{byCat[e.category]=(byCat[e.category]||0)+e.amount;});
  const cats=Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  const sorted=[...expenses].sort((a,b)=>a.date.localeCompare(b.date));
  const dateStr=new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"});
  const sep="─".repeat(56);
  const text=[
    "╔══════════════════════════════════════════════════════╗",
    "║      ☽  RAMZAN EXPENSE SUMMARY  1447 AH  ☽          ║",
    "╚══════════════════════════════════════════════════════╝",
    `User: ${user}   Period: 19 Feb – 20 Mar 2026   Generated: ${dateStr}`,sep,
    `💰  Total Spent   Rs.${Math.round(total).toLocaleString()}`,
    `🌙  Sehri         Rs.${Math.round(sehriT).toLocaleString()}`,
    `🌅  Iftar         Rs.${Math.round(iftarT).toLocaleString()}`,
    `🤲  Zakat/Sadqa   Rs.${Math.round(zakatT).toLocaleString()}`,
    `📅  Avg / Day     Rs.${Math.round(avgDay).toLocaleString()}`,sep,
    "CATEGORY BREAKDOWN",sep,
    ...cats.map(([c,a])=>`  ${c.padEnd(22)}Rs.${String(Math.round(a).toLocaleString()).padStart(8)}  (${total>0?((a/total)*100).toFixed(0):0}%)`),sep,
    "EXPENSE LOG",sep,
    `${"Day".padEnd(7)}${"Date".padEnd(9)}${"Time".padEnd(10)}${"Category".padEnd(22)}${"Amt".padEnd(10)}Notes`,sep,
    ...sorted.map(e=>{const n=Math.round((new Date(e.date)-RAMZAN_START)/86400000)+1;const a=e.amount===0?"—":`Rs.${e.amount.toLocaleString()}`;return `Day ${String(n).padEnd(3)} ${fmtDate(e.date).padEnd(9)}${e.timeOfDay.padEnd(10)}${e.category.padEnd(22)}${a.padEnd(10)}${e.notes||""}${e.isGift?" 🎁":""}`;
    }),sep,
    `${"TOTAL".padEnd(53)}Rs.${Math.round(total).toLocaleString()}`,
    "","  ✦  RAMZAN MUBARAK  ✦  BLESSINGS THIS HOLY MONTH  ✦",
  ].join("\n");

  function copy(){
    navigator.clipboard.writeText(text)
      .then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2500);})
      .catch(()=>{const el=document.getElementById("rta");if(el){el.select();document.execCommand("copy");setCopied(true);setTimeout(()=>setCopied(false),2500);}});
  }

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:12}} className="rt-modal-wrap">
      <div style={{background:"#fff",borderRadius:16,maxWidth:700,width:"100%",maxHeight:"94vh",overflowY:"auto",fontFamily:"Georgia,serif",color:"#111"}}>
        <div style={{padding:"12px 18px",borderBottom:"1px solid #f0e8d8",display:"flex",alignItems:"center",gap:8,position:"sticky",top:0,background:"#fff",zIndex:10,flexWrap:"wrap"}}>
          <span style={{fontSize:14,fontWeight:"bold",color:"#C8973A",flex:1}}>📄 Summary — {user}</span>
          <button onClick={onExportCSV} className="rt-btn" style={{...gs.btn,fontSize:12,padding:"7px 13px",background:"linear-gradient(135deg,#2D8F6F,#3fba96)",color:"#fff"}}>📥 CSV</button>
          <button onClick={copy} style={{background:copied?"#dcfce7":"linear-gradient(135deg,#C8973A,#E8B96A)",color:copied?"#166534":NAVY,border:copied?"1px solid #86efac":"none",borderRadius:8,padding:"8px 14px",fontSize:12,fontWeight:"bold",cursor:"pointer"}}>
            {copied?"✅ Copied!":"📋 Copy"}
          </button>
          <button onClick={onClose} style={{background:"transparent",border:"1px solid #e0d4b8",borderRadius:7,padding:"8px 12px",fontSize:12,color:"#888",cursor:"pointer"}}>✕</button>
        </div>
        <textarea id="rta" readOnly value={text} style={{position:"absolute",left:"-9999px",top:0,width:1,height:1}}/>
        <div style={{padding:"18px 22px"}}>
          <div style={{background:"#fffbf0",border:"1px solid #e8d090",borderRadius:10,padding:"10px 14px",marginBottom:18,fontSize:12,color:"#7a5c10"}}>
            📥 <b>CSV</b> → paste into Excel/Sheets &nbsp;|&nbsp; 📋 <b>Copy</b> → paste into WhatsApp, Notes, Word
          </div>
          <div style={{textAlign:"center",borderBottom:"2px solid #C8973A",paddingBottom:14,marginBottom:18}}>
            <div style={{fontSize:20,color:"#C8973A",letterSpacing:5,marginBottom:5}}>☽ رَمَضَان كَرِيم ☽</div>
            <div style={{fontSize:15,letterSpacing:3,fontWeight:"bold",color:"#2a1a0a"}}>RAMZAN EXPENSE SUMMARY</div>
            <div style={{fontSize:11,color:"#999",marginTop:3}}>1447 AH · {user} · {dateStr}</div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(80px,1fr))",gap:8,marginBottom:18}}>
            {[["💰","Total",Math.round(total)],["🌙","Sehri",Math.round(sehriT)],["🌅","Iftar",Math.round(iftarT)],["🤲","Zakat",Math.round(zakatT)],["📅","Avg/Day",Math.round(avgDay)]].map(([icon,l,v])=>(
              <div key={l} style={{border:"1px solid #C8973A",borderRadius:8,padding:"8px 4px",textAlign:"center",background:"#fffdf8"}}>
                <div style={{fontSize:16,marginBottom:3}}>{icon}</div>
                <div style={{fontSize:13,fontWeight:"bold",color:"#C8973A"}}>₹{v.toLocaleString()}</div>
                <div style={{fontSize:9,color:"#888",letterSpacing:2}}>{l.toUpperCase()}</div>
              </div>
            ))}
          </div>
          {cats.length>0&&<div style={{marginBottom:16}}>
            <div style={{fontSize:9,letterSpacing:3,color:"#C8973A",marginBottom:7,fontWeight:"bold"}}>BY CATEGORY</div>
            <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
              {cats.map(([cat,amt])=>(
                <div key={cat} style={{background:"#fffdf8",border:"1px solid #e0d4b8",borderRadius:5,padding:"4px 10px",fontSize:11}}>
                  <b style={{color:"#C8973A"}}>{cat}</b>
                  <span style={{color:"#666",marginLeft:4}}>₹{Math.round(amt).toLocaleString()}</span>
                  <span style={{color:"#bbb",marginLeft:3,fontSize:10}}>({total>0?((amt/total)*100).toFixed(0):0}%)</span>
                </div>
              ))}
            </div>
          </div>}
          <div style={{fontSize:9,letterSpacing:3,color:"#C8973A",marginBottom:7,fontWeight:"bold"}}>EXPENSE LOG ({sorted.length} entries)</div>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:11,minWidth:420}}>
              <thead><tr style={{background:"#fffbf0",borderBottom:"2px solid #C8973A"}}>
                {["Day","Date","Time","Category","Amount","Notes","Gift"].map(h=><th key={h} style={{padding:"6px 7px",textAlign:"left",fontSize:9,letterSpacing:1,color:"#C8973A",fontWeight:"bold"}}>{h}</th>)}
              </tr></thead>
              <tbody>
                {sorted.map((e,i)=>{
                  const n=Math.round((new Date(e.date)-RAMZAN_START)/86400000)+1;
                  const tbg=e.timeOfDay==="Sehri"?"#dff0fb":e.timeOfDay==="Iftar"?"#fdf3e0":"#e8f5ef";
                  const tcl=e.timeOfDay==="Sehri"?"#2a7a9a":e.timeOfDay==="Iftar"?"#9a6a10":"#2a7a5a";
                  return <tr key={e.id} className="rt-row" style={{borderBottom:"1px solid #f0e8d8",background:i%2?"#fffdf8":"#fff"}}>
                    <td style={{padding:"5px 7px",color:"#C8973A",fontWeight:"bold",fontSize:10}}>Day {n}</td>
                    <td style={{padding:"5px 7px",color:"#555"}}>{fmtDate(e.date)}</td>
                    <td style={{padding:"5px 7px"}}><span style={{background:tbg,color:tcl,padding:"1px 5px",borderRadius:3,fontSize:10}}>{e.timeOfDay}</span></td>
                    <td style={{padding:"5px 7px",color:"#444"}}>{e.category}</td>
                    <td style={{padding:"5px 7px",fontWeight:"bold",color:e.amount===0?"#bbb":"#222"}}>{e.amount===0?"—":`₹${e.amount.toLocaleString()}`}</td>
                    <td style={{padding:"5px 7px",color:"#777",fontStyle:"italic"}}>{e.notes||""}</td>
                    <td style={{padding:"5px 7px",textAlign:"center"}}>{e.isGift?"🎁":"–"}</td>
                  </tr>;
                })}
              </tbody>
              <tfoot><tr style={{borderTop:"2px solid #C8973A",background:"#fffbf0"}}>
                <td colSpan={4} style={{padding:"7px",color:"#C8973A",fontWeight:"bold",fontSize:10}}>TOTAL</td>
                <td style={{padding:"7px",fontWeight:"bold",fontSize:13,color:"#C8973A"}}>₹{Math.round(total).toLocaleString()}</td>
                <td colSpan={2}/>
              </tr></tfoot>
            </table>
          </div>
          <div style={{marginTop:16}}>
            <div style={{fontSize:9,letterSpacing:3,color:"#C8973A",marginBottom:6,fontWeight:"bold"}}>PLAIN TEXT (click to select all)</div>
            <textarea readOnly value={text} onClick={e=>e.target.select()} style={{width:"100%",height:140,fontFamily:"'Courier New',monospace",fontSize:10,lineHeight:1.5,padding:10,border:"1px solid #e0d4b8",borderRadius:8,background:"#fffdf8",color:"#444",resize:"vertical",boxSizing:"border-box"}}/>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── LOGIN ────────────────────────────────────────────────────────
function LoginScreen({db,onLogin}){
  const [name,setName]=useState("");
  return (
    <div style={{minHeight:"100vh",background:`radial-gradient(ellipse at 15% 10%,#0f2235 0%,${NAVY} 55%,#04080f 100%)`,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"Georgia,serif",padding:16}}>
      <div className="rt-card" style={{...gs.card,padding:"36px 28px",maxWidth:380,width:"100%",textAlign:"center"}}>
        <div style={{fontSize:26,color:GOLD,letterSpacing:7,marginBottom:6}}>☽ رَمَضَان ☽</div>
        <div style={{fontSize:15,letterSpacing:4,color:"#fff",marginBottom:3}}>RAMZAN TRACKER</div>
        <div style={{fontSize:11,color:"#7A7060",letterSpacing:2,marginBottom:24}}>1447 AH · WHO IS TRACKING?</div>
        {db.users.length>0&&<>
          <div style={{fontSize:9,letterSpacing:3,color:GOLD,marginBottom:8}}>EXISTING USERS</div>
          {db.users.map(u=>(
            <button key={u} onClick={()=>onLogin(u)} style={{width:"100%",background:"rgba(200,151,58,0.08)",border:"1px solid rgba(200,151,58,0.25)",borderRadius:10,padding:"10px 14px",color:GOLD_L,cursor:"pointer",marginBottom:7,display:"flex",alignItems:"center",gap:11}}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(200,151,58,0.18)"}
              onMouseLeave={e=>e.currentTarget.style.background="rgba(200,151,58,0.08)"}>
              <div style={{width:32,height:32,borderRadius:"50%",background:`linear-gradient(135deg,${GOLD},${GOLD_L})`,display:"flex",alignItems:"center",justifyContent:"center",color:NAVY,fontWeight:700,fontSize:12,flexShrink:0}}>{ini(u)}</div>
              <div style={{textAlign:"left"}}>
                <div style={{fontSize:13}}>{u}</div>
                <div style={{fontSize:10,color:"#7A7060"}}>{(db.data[u]||[]).length} entries · ₹{(db.data[u]||[]).reduce((s,e)=>s+e.amount,0).toLocaleString()}</div>
              </div>
            </button>
          ))}
          <div style={{color:"#7A7060",fontSize:10,letterSpacing:2,margin:"12px 0"}}>— OR ADD NEW —</div>
        </>}
        <div style={{display:"flex",gap:7}}>
          <input value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&name.trim()&&onLogin(name.trim())} placeholder="Enter your name…" className="rt-input" style={{...gs.input,flex:1}}/>
          <button onClick={()=>name.trim()&&onLogin(name.trim())} className="rt-btn" style={gs.btn}>GO ›</button>
        </div>
      </div>
    </div>
  );
}

// ── MAIN APP ─────────────────────────────────────────────────────
export default function App(){
  const [db,setDB]               = useState(null);
  const [user,setUser]           = useState(null);
  const [darkMode,setDarkMode]   = useState(true);
  const [currency,setCurrency]   = useState("₹ INR");
  const [toast,setToast]         = useState("");
  const [confirmId,setConfirmId] = useState(null);
  const [showSummary,setShowSummary]   = useState(false);
  const [showBudget,setShowBudget]     = useState(false);
  const [showSettings,setShowSettings] = useState(false);
  const [showForm,setShowForm]         = useState(false);
  const [editId,setEditId]             = useState(null);
  const [inlineEdit,setInlineEdit]     = useState(null); // {id, field, value}
  const [search,setSearch]             = useState("");
  const [filterCat,setFilterCat]       = useState("All");
  const [showInsights,setShowInsights]         = useState(false);
  const [showDetailedCharts,setShowDetailedCharts] = useState(false);
  const [form,setForm] = useState({date:"",timeOfDay:"Iftar",category:"Food",amount:"",notes:"",isGift:false});

  // ── persistence: window.storage primary, localStorage backup ──
  useEffect(()=>{
    (async()=>{
      let loaded = null;
      // 1. Try window.storage first
      try{
        const r = await window.storage.get("ramzan-v3");
        if(r && r.value) loaded = JSON.parse(r.value);
      }catch{}
      // 2. Fall back to localStorage if storage failed or empty
      if(!loaded){
        try{
          const raw = localStorage.getItem("ramzan-v3");
          if(raw) loaded = JSON.parse(raw);
        }catch{}
      }
      // 3. Fresh start only if truly nothing saved
      setDB(loaded || INIT_DB());
    })();
  },[]);

  const persist=useCallback(async nd=>{
    setDB(nd);
    const json = JSON.stringify(nd);
    // Save to both storages in parallel for redundancy
    try{ await window.storage.set("ramzan-v3", json); }catch{}
    try{ localStorage.setItem("ramzan-v3", json); }catch{}
  },[]);

  function showToast(m){setToast(m);setTimeout(()=>setToast(""),2400);}

  if(!db) return (
    <div style={{minHeight:"100vh",background:NAVY,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"Georgia,serif"}}>
      <div style={{textAlign:"center"}}><div style={{fontSize:32,color:GOLD}}>☽</div><div style={{color:"#7A7060",fontSize:11,letterSpacing:3,marginTop:8}}>LOADING…</div></div>
    </div>
  );

  const today    = new Date(); today.setHours(0,0,0,0);
  const todayStr = today.toISOString().split("T")[0];
  const dn       = Math.round((today-RAMZAN_START)/86400000)+1;
  const dn_safe  = Math.max(1,Math.min(dn,30));
  const daysLeft = Math.max(0,Math.round((RAMZAN_END-today)/86400000));
  const ramzanPct= Math.min((dn_safe/30)*100,100);
  const [duaA,duaT] = DUAS[(dn_safe-1)%DUAS.length];
  const isLastTen = dn>=21&&dn<=30;
  const isQadr    = QADR_NIGHTS.includes(dn);

  const allDayOpts = Array.from({length:30},(_,i)=>{
    const d=new Date("2026-02-19"); d.setDate(d.getDate()+i);
    return {value:d.toISOString().split("T")[0],idx:i+1};
  });

  const expenses  = user?(db.data[user]||[]):[];
  const budget    = user?(db.budgets?.[user]||0):0;
  const dayBudget = user?(db.dayBudgets?.[user]||0):0;
  const total     = expenses.reduce((s,e)=>s+e.amount,0);
  const sehriT    = expenses.filter(e=>e.timeOfDay==="Sehri").reduce((s,e)=>s+e.amount,0);
  const iftarT    = expenses.filter(e=>e.timeOfDay==="Iftar").reduce((s,e)=>s+e.amount,0);
  const zakatT    = expenses.filter(e=>e.category==="Charity/Zakat").reduce((s,e)=>s+e.amount,0);
  const daysT     = new Set(expenses.map(e=>e.date)).size;
  const avgDay    = daysT>0?total/daysT:0;
  const fmt       = n=>cvtFmt(n,currency);
  const todaySp   = expenses.filter(e=>e.date===todayStr).reduce((s,e)=>s+e.amount,0);
  const catTot    = {}; expenses.forEach(e=>{catTot[e.category]=(catTot[e.category]||0)+e.amount;});
  const topCat    = Object.entries(catTot).sort((a,b)=>b[1]-a[1])[0];
  const budPct    = budget>0?Math.min(total/budget*100,100):0;

  function loginAs(name){
    const nd={...db};
    const exists=nd.users.find(u=>u.toLowerCase()===name.toLowerCase());
    if(!exists){nd.users=[...nd.users,name];nd.data={...nd.data,[name]:[]};nd.budgets={...(nd.budgets||{}),[name]:0};nd.dayBudgets={...(nd.dayBudgets||{}),[name]:0};}
    persist(nd); setUser(exists||name);
  }

  function saveBudget(b,db2){
    persist({...db,budgets:{...(db.budgets||{}),[user]:b},dayBudgets:{...(db.dayBudgets||{}),[user]:db2}});
    showToast("✓ Budget saved!"); setShowBudget(false);
  }

  function resetUser(){
    persist({...db,data:{...db.data,[user]:[]}});
    showToast("🗑 Your expenses cleared");
  }

  function resetAll(){
    const fresh=INIT_DB();
    persist(fresh); setUser(null);
    showToast("♻️ Reset complete");
  }

  function addOrUpdate(){
    if(!form.date||form.amount==="") return;
    const entry={...form,amount:parseFloat(form.amount)||0};
    const nd={...db,data:{...db.data}};
    if(editId){nd.data[user]=(nd.data[user]||[]).map(e=>e.id===editId?{...entry,id:editId}:e);showToast("✓ Updated!");}
    else{nd.data[user]=[...(nd.data[user]||[]),{...entry,id:Date.now()}];showToast("✓ Saved!");}
    persist(nd); setShowForm(false); setEditId(null);
    setForm({date:"",timeOfDay:"Iftar",category:"Food",amount:"",notes:"",isGift:false});
  }


  function deleteExp(id){
    persist({...db,data:{...db.data,[user]:(db.data[user]||[]).filter(e=>e.id!==id)}});
    setConfirmId(null); if(editId===id){setEditId(null);setShowForm(false);} showToast("🗑 Deleted");
  }

  function startEdit(e){
    setForm({date:e.date,timeOfDay:e.timeOfDay,category:e.category,amount:String(e.amount),notes:e.notes||"",isGift:e.isGift||false});
    setEditId(e.id); setShowForm(false);
  }

  function saveInline(id, field, value){
    const parsed = field==="amount" ? (parseFloat(value)||0) : value;
    const nd={...db,data:{...db.data,[user]:(db.data[user]||[]).map(e=>e.id===id?{...e,[field]:parsed}:e)}};
    persist(nd); setInlineEdit(null); showToast("✓ Updated!");
  }

  function exportCSV(){
    const sorted=[...expenses].sort((a,b)=>a.date.localeCompare(b.date));
    const header=["Day","Date","Time of Day","Category","Amount (INR)","Notes","Gift"];
    const rows=sorted.map(e=>[rDay(e.date),fmtDate(e.date),e.timeOfDay,e.category,e.amount,`"${(e.notes||"").replace(/"/g,'""')}"`,e.isGift?"Yes":"No"].join(","));
    const csv=[header.join(","),...rows,`,,,,${total},"TOTAL",`].join("\n");
    // Trigger file download
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `ramzan-expenses-${user.replace(/\s+/g,"-")}-${todayStr}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("📥 CSV downloaded!");
    setShowSummary(false);
  }

  // chart data
  const byDate={};
  expenses.forEach(e=>{if(!byDate[e.date])byDate[e.date]={date:e.date,Sehri:0,Iftar:0,Other:0};byDate[e.date][["Sehri","Iftar"].includes(e.timeOfDay)?e.timeOfDay:"Other"]+=e.amount;});
  const barData=Object.values(byDate).sort((a,b)=>a.date.localeCompare(b.date)).map(d=>({...d,name:rDay(d.date)}));
  const trendData=barData.map((d,i,arr)=>{const sl=arr.slice(Math.max(0,i-2),i+1);return {...d,dayTotal:d.Sehri+d.Iftar+d.Other,avg:Math.round(sl.reduce((s,x)=>s+(x.Sehri+x.Iftar+x.Other),0)/sl.length)};});
  const byCat={}; expenses.forEach(e=>{byCat[e.category]=(byCat[e.category]||0)+e.amount;});
  const pieData=Object.entries(byCat).map(([name,value])=>({name,value}));

  const filtered=expenses.filter(e=>{
    const ms=search===""||[e.notes,e.category,rDay(e.date)].some(v=>v?.toLowerCase().includes(search.toLowerCase()));
    return ms&&(filterCat==="All"||e.category===filterCat);
  });
  const sortedExp=[...filtered].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);

  const bg=darkMode?{background:`radial-gradient(ellipse at 15% 10%,#0f2235 0%,${NAVY} 55%,#04080f 100%)`}:{background:"#f5f0e8"};
  const tc=darkMode?"#E0D8C8":"#2a1f0f";
  const card=darkMode?gs.card:{background:"rgba(255,255,255,0.75)",border:"1px solid rgba(200,151,58,0.22)",borderRadius:14};

  if(!user) return <LoginScreen db={db} onLogin={loginAs}/>;

  return (
    <div style={{...bg,minHeight:"100vh",fontFamily:"Georgia,serif",color:tc}}>
      <style>{`
        @keyframes fadeIn   { from{opacity:0} to{opacity:1} }
        @keyframes slideUp  { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideInRight { from{opacity:0;transform:translateX(40px)} to{opacity:1;transform:translateX(0)} }
        @keyframes popIn    { from{opacity:0;transform:scale(.93)} to{opacity:1;transform:scale(1)} }
        @keyframes pulse    { 0%,100%{opacity:1} 50%{opacity:.5} }
        .rt-btn:hover  { opacity:.88!important; transform:translateY(-1px)!important; box-shadow:0 4px 16px rgba(200,151,58,0.35)!important; }
        .rt-btn:active { transform:translateY(0)!important; opacity:.95!important; }
        .rt-ghost:hover { background:rgba(200,151,58,0.1)!important; border-color:rgba(200,151,58,0.55)!important; transform:translateY(-1px)!important; }
        .rt-ghost:active { transform:translateY(0)!important; }
        .rt-card:hover  { box-shadow:0 8px 32px rgba(0,0,0,0.35)!important; transform:translateY(-2px)!important; }
        .rt-row:hover td { background:rgba(200,151,58,0.06)!important; }
        .rt-input:focus { border-color:rgba(200,151,58,0.7)!important; box-shadow:0 0 0 3px rgba(200,151,58,0.12)!important; }
        .rt-modal-wrap { animation:fadeIn .2s ease; }
        .rt-modal-box  { animation:popIn .22s cubic-bezier(.34,1.4,.64,1); }
        .rt-toast      { animation:slideInRight .3s cubic-bezier(.34,1.3,.64,1); }
        .rt-section    { animation:slideUp .35s ease both; }
        select { transition:border-color .2s ease,box-shadow .2s ease; }
        select:focus { outline:none; border-color:rgba(200,151,58,0.7)!important; box-shadow:0 0 0 3px rgba(200,151,58,0.12)!important; }
      `}</style>

      {/* TOAST */}
      {toast&&<div className="rt-toast" style={{position:"fixed",top:14,right:14,zIndex:9999,background:"linear-gradient(135deg,rgba(45,143,111,0.97),rgba(30,110,85,0.97))",border:"1px solid rgba(94,207,160,0.5)",borderRadius:12,padding:"10px 18px",color:"#fff",fontSize:12,maxWidth:290,boxShadow:"0 4px 20px rgba(0,0,0,0.3)"}}>{toast}</div>}

      {/* MODALS */}
      {confirmId&&<ConfirmModal onYes={()=>deleteExp(confirmId)} onNo={()=>setConfirmId(null)}/>}
      {showSettings&&<SettingsModal db={db} user={user} onClose={()=>setShowSettings(false)} onReset={resetAll} onResetUser={resetUser}/>}
      {showBudget&&<BudgetModal budget={budget} dayBudget={dayBudget} onSave={saveBudget} onClose={()=>setShowBudget(false)}/>}
      {showSummary&&<SummaryModal user={user} expenses={expenses} total={total} sehriT={sehriT} iftarT={iftarT} zakatT={zakatT} avgDay={avgDay} onClose={()=>setShowSummary(false)} onExportCSV={exportCSV}/>}

      {/* TOP BAR */}
      <div style={{position:"sticky",top:0,zIndex:100,background:darkMode?"rgba(8,15,30,0.96)":"rgba(245,240,232,0.96)",backdropFilter:"blur(12px)",borderBottom:"1px solid rgba(200,151,58,0.2)",padding:"8px 14px"}}>
        <div style={{maxWidth:900,margin:"0 auto",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
          <div style={{width:30,height:30,borderRadius:"50%",background:`linear-gradient(135deg,${GOLD},${GOLD_L})`,display:"flex",alignItems:"center",justifyContent:"center",color:NAVY,fontWeight:700,fontSize:11,flexShrink:0}}>{ini(user)}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13,color:darkMode?"#fff":tc,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user}</div>
            <div style={{fontSize:10,color:"#7A7060"}}>{expenses.length} entries · {fmt(total)} <span style={{color:"#5ecfa0",fontSize:9}}>✓ saved</span></div>
          </div>
          <div style={{display:"flex",gap:5,alignItems:"center",flexWrap:"wrap"}}>
            <select value={currency} onChange={e=>setCurrency(e.target.value)} className="rt-input" style={{...gs.input,width:"auto",padding:"4px 7px",fontSize:11}}>{Object.keys(CURRENCIES).map(c=><option key={c}>{c}</option>)}</select>
            <button onClick={()=>setDarkMode(!darkMode)} className="rt-ghost" style={{...gs.btnGhost,padding:"5px 9px",fontSize:14}} title="Toggle dark/light">{darkMode?"☀️":"🌙"}</button>
            <button onClick={()=>setShowBudget(true)}    className="rt-ghost" style={{...gs.btnGhost,padding:"5px 9px",fontSize:12}} title="Budget">💰</button>
            <button onClick={()=>setShowSummary(true)}   className="rt-ghost" style={{...gs.btnGhost,padding:"5px 9px",fontSize:12}} title="Summary & Export">📄</button>
            <button onClick={()=>setShowSettings(true)}  className="rt-ghost" style={{...gs.btnGhost,padding:"5px 9px",fontSize:12}} title="Settings">⚙️</button>
            <button onClick={()=>{setUser(null);setShowForm(false);setEditId(null);setInlineEdit(null);setForm({date:"",timeOfDay:"Iftar",category:"Food",amount:"",notes:"",isGift:false});}} className="rt-ghost" style={{...gs.btnGhost,padding:"5px 9px",fontSize:12}} title="Switch user">⇄</button>
          </div>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px 12px",animation:"slideUp .4s ease both"}}>

        {/* HEADER */}
        <div style={{textAlign:"center",marginBottom:18}}>
          <div style={{fontSize:24,color:GOLD,letterSpacing:7,marginBottom:4}}>☽ رَمَضَان كَرِيم ☽</div>
          <div style={{fontSize:16,fontWeight:"bold",color:darkMode?"#fff":tc,letterSpacing:4,marginBottom:2}}>RAMZAN EXPENSE TRACKER</div>
          <div style={{fontSize:10,color:GOLD_L,letterSpacing:3,opacity:.7}}>1447 AH · RAMZAN 2026</div>
          <div style={{display:"flex",justifyContent:"center",gap:8,marginTop:12,flexWrap:"wrap"}}>
            {[[dn>0&&dn<=30?dn:"–","Day"],[daysLeft,"Left"],[Math.max(0,30-dn_safe),"Remain"]].map(([n,l])=>(
              <div key={l} style={{background:"rgba(200,151,58,0.1)",border:"1px solid rgba(200,151,58,0.25)",borderRadius:10,padding:"7px 14px",textAlign:"center",minWidth:60}}>
                <div style={{fontSize:18,fontWeight:"bold",color:GOLD}}>{n}</div>
                <div style={{fontSize:8,color:"#7A7060",letterSpacing:2}}>{l.toUpperCase()}</div>
              </div>
            ))}
          </div>
          <div style={{maxWidth:440,margin:"10px auto 3px",background:"rgba(255,255,255,0.07)",borderRadius:99,height:8,overflow:"hidden"}}>
            <div style={{height:8,borderRadius:99,background:`linear-gradient(90deg,${GOLD},${GOLD_L})`,width:`${ramzanPct}%`,transition:"width .8s cubic-bezier(.4,0,.2,1)"}}/>
          </div>
          <div style={{fontSize:10,color:"#7A7060"}}>Day {dn_safe} of 30 · {ramzanPct.toFixed(0)}% complete</div>
        </div>

        {/* LAYLATUL QADR */}
        {isLastTen&&<div style={{background:isQadr?"rgba(200,151,58,0.18)":"rgba(45,143,111,0.08)",border:`1px solid ${isQadr?"rgba(200,151,58,0.5)":"rgba(45,143,111,0.25)"}`,borderRadius:12,padding:"10px 16px",textAlign:"center",marginBottom:12}}>
          {isQadr
            ?<><span style={{fontSize:16}}>✨ لَيْلَةُ الْقَدْرِ ✨ </span><span style={{color:GOLD_L,fontSize:13,fontWeight:"bold"}}> Tonight could be Laylatul Qadr!</span></>
            :<span style={{color:"#7EC8A0",fontSize:12}}>🌙 Last 10 nights — seek Laylatul Qadr on odd nights (21, 23, 25, 27, 29)</span>
          }
        </div>}

        {/* DUA OF THE DAY */}
        <div style={{background:"rgba(45,143,111,0.07)",border:"1px solid rgba(45,143,111,0.22)",borderRadius:12,padding:"10px 16px",textAlign:"center",marginBottom:14}}>
          <div style={{fontSize:8,color:"#7A7060",letterSpacing:2,marginBottom:5}}>DUA OF THE DAY · DAY {dn_safe}</div>
          <div style={{fontSize:17,color:"#7EC8A0",marginBottom:4,fontFamily:"Georgia,serif"}}>{duaA}</div>
          <div style={{fontSize:11,color:"#7A7060",fontStyle:"italic"}}>{duaT}</div>
        </div>

        {/* BUDGET RING + STATS ROW */}
        {budget>0
          ?<div className="rt-card" style={{...card,padding:14,marginBottom:14,display:"flex",alignItems:"center",gap:16,flexWrap:"wrap",justifyContent:"center"}}>
            <BudgetRing pct={budPct} total={total} budget={budget} fmt={fmt}/>
            <div style={{flex:1,minWidth:150}}>
              {topCat&&<div style={{marginBottom:10}}>
                <div style={{fontSize:8,color:"#7A7060",letterSpacing:2,marginBottom:3}}>TOP CATEGORY</div>
                <div style={{fontSize:15,color:GOLD_L,fontWeight:"bold"}}>{topCat[0]}</div>
                <div style={{fontSize:12,color:"#aaa"}}>{fmt(topCat[1])} · {total>0?((topCat[1]/total)*100).toFixed(0):0}%</div>
              </div>}
              {dayBudget>0&&<div>
                <div style={{fontSize:8,color:"#7A7060",letterSpacing:2,marginBottom:3}}>TODAY</div>
                <div style={{fontSize:14,color:todaySp>dayBudget?"#ff8080":"#7EC8A0",fontWeight:"bold"}}>{fmt(todaySp)} <span style={{fontSize:10,fontWeight:"normal",color:"#7A7060"}}>/ {fmt(dayBudget)}</span></div>
                <div style={{background:"rgba(255,255,255,0.06)",borderRadius:99,height:5,overflow:"hidden",marginTop:4,maxWidth:160}}>
                  <div style={{height:5,borderRadius:99,width:`${Math.min(dayBudget>0?todaySp/dayBudget*100:0,100)}%`,background:todaySp>dayBudget?"#e06060":"#5ecfa0"}}/>
                </div>
              </div>}
            </div>
          </div>
          :<div className="rt-card" style={{...card,padding:"10px 16px",marginBottom:14,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
            <span style={{fontSize:12,color:"#7A7060"}}>💡 Set a budget to track your spending goal</span>
            <button onClick={()=>setShowBudget(true)} className="rt-btn" style={{...gs.btn,padding:"6px 14px",fontSize:11}}>Set Budget</button>
          </div>
        }

        {/* SUMMARY CARDS */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(90px,1fr))",gap:8,marginBottom:16}}>
          {[["💰",fmt(total),"Total",GOLD],["🌙",fmt(sehriT),"Sehri","#7EC8E0"],["🌅",fmt(iftarT),"Iftar","#5ecfa0"],["🤲",fmt(zakatT),"Zakat","#C8A07A"],["📅",fmt(avgDay),"Avg/Day","#C25A9E"]].map(([icon,val,lbl,color])=>(
            <div key={lbl} className="rt-card" style={{...card,padding:"12px 8px",textAlign:"center",transition:"transform .2s ease,box-shadow .2s ease",cursor:"default"}}>
              <div style={{fontSize:16,marginBottom:4}}>{icon}</div>
              <div style={{fontSize:12,fontWeight:"bold",color,wordBreak:"break-all"}}>{val}</div>
              <div style={{fontSize:8,letterSpacing:2,color:"#7A7060",marginTop:2}}>{lbl.toUpperCase()}</div>
            </div>
          ))}
        </div>

        {/* CHARTS ROW */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:12,marginBottom:16}}>
          <div className="rt-card" style={{...card,padding:14}}>
            <div style={gs.secTitle}>DAILY SPENDING</div>
            {barData.length>0
              ?<ResponsiveContainer width="100%" height={160}>
                <BarChart data={barData} barSize={14}>
                  <XAxis dataKey="name" tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false} tickFormatter={v=>"₹"+v}/>
                  <Tooltip contentStyle={{background:NAVY,border:`1px solid ${GOLD}40`,borderRadius:7,fontSize:10,color:"#E0D8C8"}} itemStyle={{color:"#E0D8C8"}} formatter={v=>`₹${v}`}/>
                  <Bar dataKey="Sehri" stackId="a" fill="rgba(126,200,224,0.8)"/>
                  <Bar dataKey="Iftar" stackId="a" fill="rgba(200,151,58,0.85)"/>
                  <Bar dataKey="Other" stackId="a" fill="rgba(45,143,111,0.8)" radius={[3,3,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
              :<div style={{height:160,display:"flex",alignItems:"center",justifyContent:"center",color:"#7A7060",fontSize:12,fontStyle:"italic"}}>Add expenses to see chart</div>
            }
            <div style={{display:"flex",gap:12,marginTop:6,fontSize:10}}>
              {[["Sehri","#7EC8E0"],["Iftar",GOLD],["Other","#5ecfa0"]].map(([l,c])=><span key={l} style={{color:c}}>● {l}</span>)}
            </div>
          </div>

          <div className="rt-card" style={{...card,padding:14}}>
            <div style={gs.secTitle}>BY CATEGORY</div>
            {pieData.length>0
              ?<>
                <ResponsiveContainer width="100%" height={130}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={36} outerRadius={56} dataKey="value" paddingAngle={3} stroke="none">
                      {pieData.map((_,i)=><Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]} stroke="none"/>)}
                    </Pie>
                    <Tooltip contentStyle={{background:"#0D1729",border:`1px solid ${GOLD}`,borderRadius:7,fontSize:10,color:"#E0D8C8"}} labelStyle={{color:"#E0D8C8"}} itemStyle={{color:"#E0D8C8"}} formatter={(v,n)=>[`₹${Number(v).toLocaleString()}`,n]}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{display:"flex",flexWrap:"wrap",gap:"3px 8px",justifyContent:"center",marginTop:6}}>
                  {pieData.map((p,i)=>(
                    <span key={i} style={{fontSize:9,color:"#E0D8C8",display:"flex",alignItems:"center",gap:3}}>
                      <span style={{width:7,height:7,borderRadius:"50%",background:PIE_COLORS[i%PIE_COLORS.length],flexShrink:0,display:"inline-block"}}/>
                      {p.name}
                    </span>
                  ))}
                </div>
              </>
              :<div style={{height:160,display:"flex",alignItems:"center",justifyContent:"center",color:"#7A7060",fontSize:12,fontStyle:"italic"}}>No data yet</div>
            }
          </div>
        </div>

        {/* TREND */}
        {trendData.length>=2&&<div className="rt-card" style={{...card,padding:14,marginBottom:16}}>
          <div style={gs.secTitle}>SPENDING TREND</div>
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={trendData} margin={{top:4,right:8,bottom:4,left:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false}/>
              <XAxis dataKey="name" tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false} tickFormatter={v=>"₹"+v}/>
              <Tooltip contentStyle={{background:"#0D1729",border:`1px solid ${GOLD}`,borderRadius:7,fontSize:10,color:"#E0D8C8"}} itemStyle={{color:"#E0D8C8"}} formatter={(v,n)=>[`₹${Number(v).toLocaleString()}`,n==="dayTotal"?"Daily":"3d Avg"]}/>
              <Line type="monotone" dataKey="dayTotal" stroke={GOLD} strokeWidth={2} dot={{fill:GOLD,r:2,strokeWidth:0}} activeDot={{r:4}}/>
              <Line type="monotone" dataKey="avg" stroke="#7EC8E0" strokeWidth={1.5} strokeDasharray="4 3" dot={false}/>
            </LineChart>
          </ResponsiveContainer>
          <div style={{display:"flex",gap:16,marginTop:6,fontSize:10}}>
            <span style={{color:GOLD}}>── Daily</span>
            <span style={{color:"#7EC8E0"}}>╌╌ 3-Day Avg</span>
          </div>
        </div>}

        {/* INSIGHTS */}
        {expenses.length>0&&(()=>{
          const insights=generateInsights(expenses,total,sehriT,iftarT,zakatT,avgDay);
          const iColors={positive:{bg:"rgba(45,143,111,0.1)",border:"rgba(45,143,111,0.35)",title:"#7EC8A0",body:"rgba(126,200,160,0.8)"},warning:{bg:"rgba(224,123,84,0.1)",border:"rgba(224,123,84,0.35)",title:"#E07B54",body:"rgba(224,160,120,0.8)"},info:{bg:"rgba(200,151,58,0.07)",border:"rgba(200,151,58,0.3)",title:GOLD_L,body:"rgba(200,180,120,0.8)"}};
          return (
            <div style={{marginBottom:16}}>
              <button onClick={()=>setShowInsights(s=>!s)}
                style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",background:showInsights?"rgba(200,151,58,0.1)":"rgba(200,151,58,0.05)",border:`1px solid rgba(200,151,58,${showInsights?".4":".2"})`,borderRadius:showInsights?"12px 12px 0 0":12,padding:"11px 16px",cursor:"pointer",transition:"all .2s ease"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:15}}>🔍</span>
                  <span style={{fontSize:12,fontWeight:"bold",color:GOLD_L,letterSpacing:1}}>SPENDING INSIGHTS</span>
                  <span style={{background:GOLD,color:NAVY,borderRadius:99,fontSize:10,fontWeight:"bold",padding:"1px 8px"}}>{insights.length}</span>
                </div>
                <span style={{color:GOLD,fontSize:14,transition:"transform .25s ease",display:"inline-block",transform:showInsights?"rotate(180deg)":"rotate(0deg)"}}>▾</span>
              </button>
              {showInsights&&<div style={{border:"1px solid rgba(200,151,58,0.2)",borderTop:"none",borderRadius:"0 0 12px 12px",padding:"4px 12px 12px",background:"rgba(200,151,58,0.03)"}}>
                {insights.map((ins,i)=>{
                  const cl=iColors[ins.type]||iColors.info;
                  return (
                    <div key={i} style={{background:cl.bg,border:`1px solid ${cl.border}`,borderRadius:10,padding:"12px 14px",marginTop:8,display:"flex",gap:12,alignItems:"flex-start",animation:`slideUp .3s ease ${i*0.06}s both`}}>
                      <span style={{fontSize:20,lineHeight:1,flexShrink:0,marginTop:1}}>{ins.icon}</span>
                      <div>
                        <div style={{fontSize:12,fontWeight:"bold",color:cl.title,marginBottom:3}}>{ins.title}</div>
                        <div style={{fontSize:11,color:cl.body,lineHeight:1.6}}>{ins.body}</div>
                      </div>
                    </div>
                  );
                })}
                <div style={{textAlign:"center",fontSize:10,color:"rgba(200,151,58,0.35)",marginTop:10,letterSpacing:1}}>
                  💡 {insights.length} insight{insights.length!==1?"s":""} generated from {expenses.length} expense{expenses.length!==1?"s":""}
                </div>
              </div>}
            </div>
          );
        })()}

        {/* DETAILED CHARTS */}
        {expenses.length>0&&(()=>{
          // ── Chart 1: Budget vs Actual by Category ──
          const byCatAmt={};
          expenses.forEach(e=>{byCatAmt[e.category]=(byCatAmt[e.category]||0)+e.amount;});
          const budgetPerCat = budget>0 ? budget/CATEGORIES.length : 0;
          const budgetVsActual = CATEGORIES.map(cat=>({
            cat:cat.length>12?cat.slice(0,11)+"…":cat,
            actual:Math.round(byCatAmt[cat]||0),
            budget:Math.round(budgetPerCat),
          })).filter(d=>d.actual>0||d.budget>0);

          // ── Chart 2: Spending Heatmap (day-of-week × week-of-ramzan) ──
          const heatmap={}; // key: "week-dow" → amount
          expenses.forEach(e=>{
            const d=new Date(e.date);
            const dn=Math.round((d-RAMZAN_START)/86400000);
            const week=Math.floor(dn/7)+1;
            const dow=d.getDay(); // 0=Sun
            const key=`${week}-${dow}`;
            heatmap[key]=(heatmap[key]||0)+e.amount;
          });
          const maxHeat=Math.max(1,...Object.values(heatmap));
          const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
          const WEEKS=[1,2,3,4];

          // ── Chart 3: Category trend over time ──
          const catDays={};
          expenses.forEach(e=>{
            if(!catDays[e.date])catDays[e.date]={date:e.date};
            catDays[e.date][e.category]=(catDays[e.date][e.category]||0)+e.amount;
          });
          const catTrendData=Object.values(catDays).sort((a,b)=>a.date.localeCompare(b.date)).map(d=>({...d,name:rDay(d.date)}));
          const activeCats=Object.keys(byCatAmt).sort((a,b)=>byCatAmt[b]-byCatAmt[a]).slice(0,4);
          const CAT_COLORS=["#C8973A","#2D8F6F","#E07B54","#5B8DD9","#C25A9E","#7EC8A0"];

          // ── Chart 4: Cumulative spend vs budget ──
          let running=0;
          const cumulData=Object.values(
            expenses.reduce((acc,e)=>{
              if(!acc[e.date])acc[e.date]={date:e.date,day:Math.round((new Date(e.date)-RAMZAN_START)/86400000)+1,amt:0};
              acc[e.date].amt+=e.amount; return acc;
            },{})
          ).sort((a,b)=>a.date.localeCompare(b.date)).map(d=>{
            running+=d.amt;
            return {name:`D${d.day}`,cumul:Math.round(running),budget:budget||undefined};
          });

          return (
            <div style={{marginBottom:16}}>
              <button onClick={()=>setShowDetailedCharts(s=>!s)}
                style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",background:showDetailedCharts?"rgba(91,141,217,0.12)":"rgba(91,141,217,0.05)",border:`1px solid rgba(91,141,217,${showDetailedCharts?".4":".2"})`,borderRadius:showDetailedCharts?"12px 12px 0 0":12,padding:"11px 16px",cursor:"pointer",transition:"all .2s ease"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:15}}>📊</span>
                  <span style={{fontSize:12,fontWeight:"bold",color:"#7EC8E0",letterSpacing:1}}>DETAILED ANALYTICS</span>
                  <span style={{background:"#5B8DD9",color:"#fff",borderRadius:99,fontSize:10,fontWeight:"bold",padding:"1px 8px"}}>4 charts</span>
                </div>
                <span style={{color:"#7EC8E0",fontSize:14,transition:"transform .25s ease",display:"inline-block",transform:showDetailedCharts?"rotate(180deg)":"rotate(0deg)"}}>▾</span>
              </button>

              {showDetailedCharts&&<div style={{border:"1px solid rgba(91,141,217,0.2)",borderTop:"none",borderRadius:"0 0 12px 12px",padding:"12px",background:"rgba(91,141,217,0.03)",display:"flex",flexDirection:"column",gap:12,animation:"fadeIn .2s ease"}}>

                {/* Chart 1: Budget vs Actual */}
                <div className="rt-card" style={{...card,padding:14}}>
                  <div style={gs.secTitle}>BUDGET VS ACTUAL — BY CATEGORY</div>
                  <div style={{fontSize:10,color:"#7A7060",marginBottom:8}}>{budget>0?"Budget split evenly across categories":"Set a budget (💰) to see budget comparison"}</div>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={budgetVsActual} layout="vertical" margin={{left:0,right:16}}>
                      <XAxis type="number" tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false} tickFormatter={v=>`₹${v}`}/>
                      <YAxis type="category" dataKey="cat" tick={{fill:"#E0D8C8",fontSize:10}} axisLine={false} tickLine={false} width={72}/>
                      <Tooltip
                        content={({active,payload,label})=>{
                          if(!active||!payload||!payload.length) return null;
                          const actual   = payload.find(p=>p.dataKey==="actual")?.value||0;
                          const bdg      = payload.find(p=>p.dataKey==="budget")?.value||0;
                          const over     = budget>0 && actual>bdg;
                          const under    = budget>0 && actual<=bdg;
                          const diff     = Math.abs(actual-bdg);
                          return (
                            <div style={{background:"#0D1729",border:`1px solid ${over?"#e06060":GOLD}`,borderRadius:9,padding:"10px 13px",fontSize:11,minWidth:160,boxShadow:"0 4px 16px rgba(0,0,0,0.4)"}}>
                              <div style={{fontWeight:"bold",color:"#E0D8C8",marginBottom:6,fontSize:12}}>{label}</div>
                              <div style={{display:"flex",justifyContent:"space-between",gap:16,marginBottom:3}}>
                                <span style={{color:"#7A7060"}}>Actual</span>
                                <span style={{color:"#fff",fontWeight:"bold"}}>₹{actual.toLocaleString()}</span>
                              </div>
                              {budget>0&&<div style={{display:"flex",justifyContent:"space-between",gap:16,marginBottom:6}}>
                                <span style={{color:"#7A7060"}}>Budget</span>
                                <span style={{color:"rgba(200,151,58,0.7)"}}>₹{bdg.toLocaleString()}</span>
                              </div>}
                              {budget>0&&<div style={{borderTop:"1px solid rgba(255,255,255,0.08)",paddingTop:6,fontSize:10,color:over?"#e06060":"#5ecfa0",fontWeight:"bold"}}>
                                {over?`▲ ₹${diff.toLocaleString()} over budget`:`▼ ₹${diff.toLocaleString()} under budget`}
                              </div>}
                            </div>
                          );
                        }}
                      />
                      {budget>0&&<Bar dataKey="budget" fill="rgba(200,151,58,0.15)" radius={[0,3,3,0]} name="Budget"/>}
                      <Bar dataKey="actual" radius={[0,3,3,0]} name="Actual">
                        {budgetVsActual.map((d,i)=><Cell key={i} fill={budget>0&&d.actual>d.budget?"#e06060":PIE_COLORS[i%PIE_COLORS.length]}/>)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div style={{display:"flex",gap:14,fontSize:10,marginTop:4}}>
                    {budget>0&&<span style={{color:"rgba(200,151,58,0.5)"}}>▬ Budget</span>}
                    <span style={{color:"#5ecfa0"}}>▬ Actual</span>
                    {budget>0&&<span style={{color:"#e06060"}}>▬ Over budget</span>}
                  </div>
                </div>

                {/* Chart 2: Heatmap */}
                <div className="rt-card" style={{...card,padding:14}}>
                  <div style={gs.secTitle}>SPENDING HEATMAP — DAY OF WEEK</div>
                  <div style={{fontSize:10,color:"#7A7060",marginBottom:12}}>Darker = more spent · Each cell = one day</div>
                  <div style={{overflowX:"auto"}}>
                    <div style={{display:"grid",gridTemplateColumns:`44px repeat(7,1fr)`,gap:3,minWidth:280}}>
                      <div/>
                      {DAYS.map(d=><div key={d} style={{textAlign:"center",fontSize:9,color:"#7A7060",fontWeight:"bold",padding:"2px 0"}}>{d}</div>)}
                      {WEEKS.map(w=>(
                        [
                          <div key={`wl-${w}`} style={{fontSize:9,color:GOLD_L,display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:6,fontWeight:"bold"}}>Wk{w}</div>,
                          ...DAYS.map((_,di)=>{
                            const key=`${w}-${di}`;
                            const val=heatmap[key]||0;
                            const intensity=val/maxHeat;
                            const hasData=val>0;
                            return (
                              <div key={key} title={hasData?`₹${val.toLocaleString()}`:"No data"}
                                style={{aspectRatio:"1",borderRadius:4,cursor:hasData?"default":"default",
                                  background:hasData?`rgba(200,151,58,${0.1+intensity*0.85})`:"rgba(255,255,255,0.03)",
                                  border:`1px solid ${hasData?"rgba(200,151,58,0.3)":"rgba(255,255,255,0.05)"}`,
                                  display:"flex",alignItems:"center",justifyContent:"center",transition:"transform .15s ease"
                                }}>
                                {hasData&&intensity>0.5&&<span style={{fontSize:8,color:"#fff",fontWeight:"bold",opacity:.9}}>₹{val>=1000?Math.round(val/100)/10+"k":val}</span>}
                              </div>
                            );
                          })
                        ]
                      ))}
                    </div>
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:4,marginTop:10,fontSize:9,color:"#7A7060"}}>
                    <span>Low</span>
                    {[0.1,0.3,0.5,0.7,0.9].map(o=><div key={o} style={{width:14,height:14,borderRadius:3,background:`rgba(200,151,58,${o})`}}/>)}
                    <span>High</span>
                  </div>
                </div>

                {/* Chart 3: Category trend */}
                <div className="rt-card" style={{...card,padding:14}}>
                  <div style={gs.secTitle}>CATEGORY TREND OVER TIME</div>
                  <div style={{fontSize:10,color:"#7A7060",marginBottom:8}}>Top {activeCats.length} categories · daily spend</div>
                  {catTrendData.length>=2
                    ?<ResponsiveContainer width="100%" height={160}>
                      <LineChart data={catTrendData} margin={{top:4,right:8,bottom:0,left:0}}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false}/>
                        <XAxis dataKey="name" tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false}/>
                        <YAxis tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false} tickFormatter={v=>"₹"+v}/>
                        <Tooltip contentStyle={{background:"#0D1729",border:`1px solid ${GOLD}`,borderRadius:7,fontSize:10,color:"#E0D8C8"}} formatter={(v,n)=>[`₹${Number(v).toLocaleString()}`,n]}/>
                        {activeCats.map((cat,i)=>(
                          <Line key={cat} type="monotone" dataKey={cat} stroke={CAT_COLORS[i]} strokeWidth={2} dot={{r:2,fill:CAT_COLORS[i],strokeWidth:0}} activeDot={{r:4}} connectNulls/>
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                    :<div style={{height:160,display:"flex",alignItems:"center",justifyContent:"center",color:"#7A7060",fontSize:12,fontStyle:"italic"}}>Need data across multiple days</div>
                  }
                  <div style={{display:"flex",flexWrap:"wrap",gap:"4px 12px",marginTop:6}}>
                    {activeCats.map((cat,i)=><span key={cat} style={{fontSize:10,color:CAT_COLORS[i],display:"flex",alignItems:"center",gap:4}}>● {cat}</span>)}
                  </div>
                </div>

                {/* Chart 4: Cumulative vs Budget */}
                <div className="rt-card" style={{...card,padding:14}}>
                  <div style={gs.secTitle}>CUMULATIVE SPEND VS BUDGET</div>
                  <div style={{fontSize:10,color:"#7A7060",marginBottom:8}}>{budget>0?"Red zone = over budget":"Set a budget to see the budget ceiling line"}</div>
                  <ResponsiveContainer width="100%" height={160}>
                    <AreaChart data={cumulData} margin={{top:4,right:8,bottom:0,left:0}}>
                      <defs>
                        <linearGradient id="cumulGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={GOLD} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={GOLD} stopOpacity={0.02}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false}/>
                      <XAxis dataKey="name" tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false}/>
                      <YAxis tick={{fill:"#7A7060",fontSize:8}} axisLine={false} tickLine={false} tickFormatter={v=>"₹"+v}/>
                      <Tooltip contentStyle={{background:"#0D1729",border:`1px solid ${GOLD}`,borderRadius:7,fontSize:10,color:"#E0D8C8"}} formatter={(v,n)=>[`₹${Number(v).toLocaleString()}`,n==="cumul"?"Cumulative":"Budget"]}/>
                      <Area type="monotone" dataKey="cumul" stroke={GOLD} strokeWidth={2} fill="url(#cumulGrad)" dot={{r:2,fill:GOLD,strokeWidth:0}} activeDot={{r:4}} name="cumul"/>
                      {budget>0&&<ReferenceLine y={budget} stroke="#e06060" strokeDasharray="6 3" strokeWidth={1.5} label={{value:`Budget ₹${Math.round(budget).toLocaleString()}`,fill:"#e06060",fontSize:9,position:"insideTopRight"}}/>}
                    </AreaChart>
                  </ResponsiveContainer>
                  <div style={{display:"flex",gap:14,fontSize:10,marginTop:4}}>
                    <span style={{color:GOLD}}>── Cumulative spend</span>
                    {budget>0&&<span style={{color:"#e06060"}}>╌╌ Budget ceiling</span>}
                  </div>
                </div>

              </div>}
            </div>
          );
        })()}

        {/* SEARCH + FILTER */}
        <div style={{display:"flex",gap:7,marginBottom:12,flexWrap:"wrap"}}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search…" className="rt-input" style={{...gs.input,flex:1,minWidth:120}}/>
          <select value={filterCat} onChange={e=>setFilterCat(e.target.value)} className="rt-input" style={{...gs.input,width:"auto"}}>
            <option value="All">All Categories</option>
            {CATEGORIES.map(c=><option key={c}>{c}</option>)}
          </select>
          {(search||filterCat!=="All")&&<button onClick={()=>{setSearch("");setFilterCat("All");}} className="rt-ghost" style={{...gs.btnGhost,padding:"7px 11px",fontSize:11}}>✕</button>}
        </div>

        {/* LOG TOOLBAR */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10,flexWrap:"wrap",gap:7}}>
          <div style={gs.secTitle}>EXPENSE LOG {filtered.length!==expenses.length&&<span style={{color:"#7A7060"}}>({filtered.length}/{expenses.length})</span>}</div>
          <button onClick={()=>{setShowForm(!showForm);setEditId(null);setForm({date:"",timeOfDay:"Iftar",category:"Food",amount:"",notes:"",isGift:false});}}
            style={{...showForm&&!editId?gs.btnGhost:gs.btn,padding:"6px 14px",fontSize:11}}>
            {showForm&&!editId?"✕ Cancel":"＋ Add Expense"}
          </button>
        </div>

        {/* ADD / EDIT FORM */}
        {(showForm||editId)&&<div style={{background:"rgba(200,151,58,0.05)",border:"1px solid rgba(200,151,58,0.3)",borderRadius:12,padding:14,marginBottom:14}}>
          <div style={{...gs.secTitle,marginBottom:12}}>{editId?"✏️ EDIT EXPENSE":"➕ NEW EXPENSE"}</div>
          <div style={{marginBottom:12}}>
            <div style={{fontSize:8,color:GOLD,letterSpacing:2,marginBottom:6}}>RAMZAN DAY</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(10,1fr)",gap:3}}>
              {allDayOpts.map(opt=>{
                const sel=form.date===opt.value;
                const fut=new Date(opt.value)>today;
                return <button key={opt.value} onClick={()=>setForm(f=>({...f,date:opt.value}))}
                  style={{padding:"5px 0",borderRadius:6,fontSize:11,cursor:"pointer",transition:"all .15s ease",
                    border:`1px solid ${sel?GOLD:fut?"rgba(200,151,58,0.1)":"rgba(200,151,58,0.2)"}`,
                    background:sel?`linear-gradient(135deg,${GOLD},${GOLD_L})`:fut?"rgba(200,151,58,0.02)":"rgba(200,151,58,0.07)",
                    color:sel?NAVY:fut?"rgba(200,151,58,0.35)":GOLD_L,fontWeight:sel?"bold":"normal"}}>
                  {opt.idx}
                </button>;
              })}
            </div>
            {form.date&&<div style={{fontSize:10,color:"#7A7060",marginTop:5}}>
              📅 {new Date(form.date).toLocaleDateString("en-IN",{weekday:"long",day:"2-digit",month:"long"})} — {rDay(form.date)}
              {new Date(form.date)>today&&<span style={{color:GOLD_L,marginLeft:6}}>📌 Future plan</span>}
            </div>}
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10,marginBottom:10}}>
            <div>
              <div style={{fontSize:8,color:GOLD,letterSpacing:2,marginBottom:5}}>TIME</div>
              <div style={{display:"flex",gap:4}}>
                {TIMES.map(t=><button key={t} onClick={()=>setForm(f=>({...f,timeOfDay:t}))}
                  style={{flex:1,padding:"6px 3px",fontSize:10,cursor:"pointer",borderRadius:6,transition:"all .15s ease",
                    background:form.timeOfDay===t?(t==="Sehri"?"rgba(126,200,224,0.2)":t==="Iftar"?"rgba(200,151,58,0.2)":"rgba(45,143,111,0.2)"):"rgba(8,15,30,0.6)",
                    color:form.timeOfDay===t?(t==="Sehri"?"#7EC8E0":t==="Iftar"?GOLD_L:"#7EC8A0"):"#7A7060",
                    border:`1px solid ${form.timeOfDay===t?(t==="Sehri"?"rgba(126,200,224,0.4)":t==="Iftar"?"rgba(200,151,58,0.4)":"rgba(45,143,111,0.4)"):"rgba(200,151,58,0.12)"}`,
                    fontWeight:form.timeOfDay===t?"bold":"normal"}}>
                  {t==="Sehri"?"🌙":t==="Iftar"?"🌅":"📋"} {t}
                </button>)}
              </div>
            </div>
            <div>
              <div style={{fontSize:8,color:GOLD,letterSpacing:2,marginBottom:5}}>CATEGORY</div>
              <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} className="rt-input" style={gs.input}>
                {CATEGORIES.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 2fr",gap:10,marginBottom:10}}>
            <div><div style={{fontSize:8,color:GOLD,letterSpacing:2,marginBottom:5}}>AMOUNT (₹)</div><input type="number" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} placeholder="0" min="0" className="rt-input" style={gs.input}/></div>
            <div><div style={{fontSize:8,color:GOLD,letterSpacing:2,marginBottom:5}}>NOTES</div><input type="text" value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Home-Made, Restaurant…" className="rt-input" style={gs.input}/></div>
          </div>
          <label style={{display:"flex",alignItems:"center",gap:7,cursor:"pointer",fontSize:12,color:GOLD_L,marginBottom:12}}>
            <input type="checkbox" checked={form.isGift} onChange={e=>setForm(f=>({...f,isGift:e.target.checked}))} style={{width:14,height:14,accentColor:GOLD}}/> 🎁 Mark as Gift
          </label>
          <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
            <button onClick={addOrUpdate} disabled={!form.date} className="rt-btn" style={{...gs.btn,opacity:form.date?1:0.4,cursor:form.date?"pointer":"not-allowed",fontSize:12,padding:"8px 16px"}}>{editId?"✓ Update":"✓ Save"}</button>
            {editId&&<button onClick={()=>{setEditId(null);setShowForm(false);}} className="rt-ghost" style={{...gs.btnGhost,fontSize:12,padding:"8px 14px"}}>Cancel</button>}
            {!form.date&&<span style={{color:"#E07B54",fontSize:11,alignSelf:"center"}}>← Pick a day above</span>}
          </div>
        </div>}

        {/* EXPENSE TABLE */}
        {sortedExp.length===0
          ?<div style={{textAlign:"center",padding:32,color:"#7A7060",fontStyle:"italic",fontSize:13}}>
            {expenses.length===0?"No expenses yet — click ＋ Add Expense to get started!":"No results found."}
          </div>
          :<div className="rt-card" style={{...card,overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12,minWidth:460}}>
              <thead><tr style={{borderBottom:"1px solid rgba(200,151,58,0.2)"}}>
                {["DAY","DATE","TIME","CATEGORY","AMOUNT","NOTES","",""].map((h,i)=><th key={i} style={{padding:"8px",textAlign:"left",fontSize:8,letterSpacing:2,color:GOLD,fontWeight:400}}>{h}</th>)}
              </tr></thead>
              <tbody>{sortedExp.map((e,i)=>(
                <tr key={e.id} className="rt-row" style={{borderBottom:"1px solid rgba(255,255,255,0.04)",transition:"background .15s ease",background:editId===e.id?"rgba(200,151,58,0.08)":i%2?"rgba(255,255,255,0.015)":"transparent"}}>
                  <td style={{padding:"8px",color:GOLD_L,fontSize:10,whiteSpace:"nowrap"}}>{rDay(e.date)}{new Date(e.date)>today?" 📌":""}</td>
                  <td style={{padding:"8px",color:"#aaa",fontSize:11,whiteSpace:"nowrap"}}>{fmtDate(e.date)}</td>
                  <td style={{padding:"8px"}}><span style={tagStyle(e.timeOfDay)}>{e.timeOfDay}</span></td>
                  <td style={{padding:"8px",color:"#ccc"}}>{e.category}{e.isGift?" 🎁":""}</td>
                  <td style={{padding:"4px 8px",whiteSpace:"nowrap"}}>
                    {inlineEdit?.id===e.id&&inlineEdit.field==="amount"
                      ?<input autoFocus type="number" min="0"
                          value={inlineEdit.value}
                          onChange={ev=>setInlineEdit(s=>({...s,value:ev.target.value}))}
                          onBlur={()=>saveInline(e.id,"amount",inlineEdit.value)}
                          onKeyDown={ev=>{if(ev.key==="Enter")saveInline(e.id,"amount",inlineEdit.value);if(ev.key==="Escape")setInlineEdit(null);}}
                          style={{width:80,background:"rgba(200,151,58,0.12)",border:`1px solid ${GOLD}`,borderRadius:5,padding:"3px 6px",color:"#fff",fontSize:12,fontWeight:"bold",outline:"none"}}/>
                      :<span onClick={()=>setInlineEdit({id:e.id,field:"amount",value:String(e.amount)})}
                          title="Click to edit"
                          style={{cursor:"text",color:e.amount===0?"#7A7060":"#fff",fontWeight:e.amount>0?"bold":"normal",borderBottom:`1px dashed rgba(200,151,58,0.35)`,paddingBottom:1}}>
                          {e.amount===0?"—":fmt(e.amount)}
                        </span>
                    }
                  </td>
                  <td style={{padding:"4px 8px",maxWidth:130}}>
                    {inlineEdit?.id===e.id&&inlineEdit.field==="notes"
                      ?<input autoFocus type="text"
                          value={inlineEdit.value}
                          onChange={ev=>setInlineEdit(s=>({...s,value:ev.target.value}))}
                          onBlur={()=>saveInline(e.id,"notes",inlineEdit.value)}
                          onKeyDown={ev=>{if(ev.key==="Enter")saveInline(e.id,"notes",inlineEdit.value);if(ev.key==="Escape")setInlineEdit(null);}}
                          style={{width:"100%",background:"rgba(200,151,58,0.08)",border:`1px solid ${GOLD}`,borderRadius:5,padding:"3px 6px",color:"#E0D8C8",fontSize:11,outline:"none"}}/>
                      :<span onClick={()=>setInlineEdit({id:e.id,field:"notes",value:e.notes||""})}
                          title="Click to edit"
                          style={{cursor:"text",color:"#7A7060",fontStyle:"italic",borderBottom:"1px dashed rgba(200,151,58,0.25)",paddingBottom:1,display:"block",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                          {e.notes||<span style={{color:"rgba(200,151,58,0.25)"}}>add note…</span>}
                        </span>
                    }
                  </td>
                  <td style={{padding:"8px 4px"}}><button onClick={()=>startEdit(e)} style={{background:"rgba(200,151,58,0.1)",border:"1px solid rgba(200,151,58,0.25)",borderRadius:4,padding:"2px 6px",color:GOLD_L,cursor:"pointer",fontSize:11}}>✏️</button></td>
                  <td style={{padding:"8px 4px"}}><button onClick={()=>setConfirmId(e.id)} style={{background:"rgba(220,60,60,0.1)",border:"1px solid rgba(220,60,60,0.25)",borderRadius:4,padding:"2px 6px",color:"#e06060",cursor:"pointer",fontSize:11}}>🗑</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        }

        <div style={{textAlign:"center",color:"rgba(200,151,58,0.2)",fontSize:9,letterSpacing:3,padding:"20px 0"}}>✦ RAMZAN MUBARAK ✦ BLESSINGS THIS HOLY MONTH ✦</div>
      </div>
    </div>
  );
}
