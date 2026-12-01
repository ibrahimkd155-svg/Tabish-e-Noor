import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './supabase-config.js';
const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const lang = localStorage.getItem('tn-language') || 'fa';
const dict = {
 fa:{address:'آدرس',phone:'شماره تماس',grades:'صنف‌ها',morning:'تایم صبح',afternoon:'تایم بعد از ظهر',managerMorning:'مدیر تایم صبح',managerAfternoon:'مدیر تایم بعد از ظهر',general:'معلومات عمومی',notSet:'معلومات هنوز ثبت نشده است',back:'بازگشت به شعبه‌ها',news:'خبرها و اعلان‌ها',gallery:'گالری عکس و ویدیو',branchLabel:'معلومات رسمی شعبه',change:'تغییر زبان',school:'لیسه عالی خصوصی تابش نور'},
 ps:{address:'پته',phone:'د اړیکې شمېره',grades:'ټولګي',morning:'سهارنی وخت',afternoon:'ماسپښیننی وخت',managerMorning:'د سهار مدیر',managerAfternoon:'د ماسپښین مدیر',general:'عمومي معلومات',notSet:'معلومات لا نه دي ثبت شوي',back:'څانګو ته بېرته ستنېدل',news:'خبرونه او اعلانونه',gallery:'د عکسونو او ویډیوګانو ګالري',branchLabel:'د څانګې رسمي معلومات',change:'ژبه بدلول',school:'د تابش نور خصوصي عالي لېسه'},
 en:{address:'Address',phone:'Phone',grades:'Grades',morning:'Morning hours',afternoon:'Afternoon hours',managerMorning:'Morning manager',managerAfternoon:'Afternoon manager',general:'General information',notSet:'Information has not been added yet',back:'Back to branches',news:'News & Announcements',gallery:'Photo & Video Gallery',branchLabel:'Official branch information',change:'Change language',school:'Tabish-e-Noor Private High School'}
};
const t = dict[lang] || dict.fa;
document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
document.getElementById('year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-school]').forEach(el => { el.textContent = t.school; });
document.title = `${t.branchLabel} | ${t.school}`;
document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t[el.dataset.t] || el.textContent; });
const slot = Math.min(3, Math.max(1, Number(new URLSearchParams(location.search).get('slot') || 1)));
const title = o => o && typeof o === 'object' ? (o[lang] || o.fa || o.en || '') : String(o || '');
const names = {fa:['اول','دوم','سوم'],ps:['لومړۍ','دوهمه','درېیمه'],en:['One','Two','Three']};
document.getElementById('branch-label').textContent = `${t.branchLabel} ${names[lang]?.[slot-1] || names.fa[slot-1]}`;
async function load() {
 const { data, error } = await db.from('branches').select('*').eq('sort_order', slot).eq('is_active', true).maybeSingle();
 const heading = document.getElementById('branch-title');
 heading.textContent = lang === 'en' ? `Branch ${names.en[slot-1]}` : lang === 'ps' ? `${names.ps[slot-1]} څانګه` : `شعبه ${names.fa[slot-1]}`;
 const info = document.getElementById('branch-info'); info.innerHTML = '';
 if (error || !data) { const p = document.createElement('p'); p.className = 'placeholder-panel'; p.textContent = t.notSet; info.append(p); }
 else {
  heading.textContent = title(data.name) || heading.textContent;
  const rows = [[t.address,data.address],[t.phone,data.phone],[t.grades,data.grades],[t.morning,data.morning_hours],[t.managerMorning,data.manager_morning],[t.afternoon,data.afternoon_hours],[t.managerAfternoon,data.manager_afternoon]];
  rows.forEach(([label,value]) => { if (!value) return; const d=document.createElement('div'); d.className='info-item'; const b=document.createElement('strong'); b.textContent=label; const p=document.createElement('p'); p.textContent=value; d.append(b,p); info.append(d); });
  if (!info.children.length) { const p=document.createElement('p'); p.className='placeholder-panel'; p.textContent=t.notSet; info.append(p); }
 }
 const gallery = document.getElementById('branch-gallery'); gallery.innerHTML = '';
 const { data: media, error: mediaError } = await db.from('gallery').select('*').eq('branch_id', data?.id || '00000000-0000-0000-0000-000000000000').eq('is_visible', true).order('created_at',{ascending:false});
 if (!mediaError) (media||[]).forEach(m=>{const el=m.media_type==='video'?document.createElement('video'):document.createElement('img');el.src=m.media_url;if(m.media_type==='video')el.controls=true;else el.alt=title(m.caption)||'School gallery';el.className='gallery-media';gallery.append(el);});
 const newsBox = document.getElementById('branch-news'); newsBox.innerHTML = '';
 const { data: news, error: newsError } = await db.from('announcements').select('*').eq('branch_id', data?.id || '00000000-0000-0000-0000-000000000000').eq('is_published',true).order('created_at',{ascending:false});
 if (!newsError) (news||[]).forEach(n=>{const a=document.createElement('article');a.className='news-card';const h=document.createElement('h3');h.textContent=title(n.title);const p=document.createElement('p');p.textContent=title(n.content);a.append(h,p);newsBox.append(a);});
}
load().catch(e=>{document.getElementById('branch-title').textContent=t.notSet;console.error(e);});
