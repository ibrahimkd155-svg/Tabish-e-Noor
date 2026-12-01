import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './supabase-config.js';

const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
const msg = (id, value) => { const el = $(id); if (el) el.textContent = value; };
let branchId = null;
const selectedSlot = () => Number($('branch-select').value);
const localized = prefix => ({ fa: $(prefix+'-fa').value.trim(), ps: $(prefix+'-ps').value.trim(), en: $(prefix+'-en').value.trim() });
const fillLocalized = (prefix, value) => {
  const v = value && typeof value === 'object' ? value : {};
  $(''+prefix+'-fa').value = v.fa || '';
  $(''+prefix+'-ps').value = v.ps || '';
  $(''+prefix+'-en').value = v.en || '';
};

async function verifyAdmin(user) {
  const { data, error } = await db.from('admins').select('role').eq('user_id', user.id).maybeSingle();
  return !error && !!data;
}
function showDashboard() { $('login-panel').hidden = true; $('dashboard').hidden = false; $('logout').hidden = false; }

$('login-form').addEventListener('submit', async e => {
  e.preventDefault(); msg('login-message', 'در حال ورود...');
  const { data, error } = await db.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
  if (error) { msg('login-message', 'ورود ناموفق بود: ' + error.message); return; }
  if (!await verifyAdmin(data.user)) { await db.auth.signOut(); msg('login-message', 'این حساب اجازه مدیریت ندارد.'); return; }
  showDashboard(); await loadAdmin();
});
$('logout').onclick = async () => { await db.auth.signOut(); location.reload(); };
$('branch-select').addEventListener('change', loadAdmin);

async function ensureSession() {
  const { data: { session } } = await db.auth.getSession();
  if (session && await verifyAdmin(session.user)) { showDashboard(); await loadAdmin(); }
}
async function loadAdmin() {
  await loadBranch();
  if (!branchId) { msg('admin-message', 'شعبه انتخاب‌شده در دیتابیس پیدا نشد.'); return; }
  await Promise.all([loadNews(), loadGallery()]);
}
async function loadBranch() {
  branchId = null;
  const slot = selectedSlot();
  const { data, error } = await db.from('branches').select('*').eq('sort_order', slot).maybeSingle();
  if (error) { msg('admin-message', 'خطا در دریافت معلومات شعبه: ' + error.message); return; }
  const defaults = [
    { fa: 'شعبه اول', ps: 'لومړۍ څانګه', en: 'Branch One' },
    { fa: 'شعبه دوم', ps: 'دوهمه څانګه', en: 'Branch Two' },
    { fa: 'شعبه سوم', ps: 'درېیمه څانګه', en: 'Branch Three' }
  ];
  fillLocalized('branch-name', data?.name || defaults[slot-1]);
  $('address').value = data?.address || ''; $('phone').value = data?.phone || '';
  $('morning').value = data?.morning_hours || ''; $('afternoon').value = data?.afternoon_hours || '';
  $('manager-morning').value = data?.manager_morning || ''; $('manager-afternoon').value = data?.manager_afternoon || '';
  $('grades').value = data?.grades || '';
  if (data) branchId = data.id;
}

$('branch-form').onsubmit = async e => {
  e.preventDefault(); const slot = selectedSlot();
  const payload = { name: localized('branch-name'), address: $('address').value.trim() || null, phone: $('phone').value.trim() || null,
    morning_hours: $('morning').value.trim() || null, afternoon_hours: $('afternoon').value.trim() || null,
    manager_morning: $('manager-morning').value.trim() || null, manager_afternoon: $('manager-afternoon').value.trim() || null,
    grades: $('grades').value.trim() || null, is_active: true, sort_order: slot };
  const result = branchId
    ? await db.from('branches').update(payload).eq('id', branchId).select('id').single()
    : await db.from('branches').insert(payload).select('id').single();
  if (result.error) { msg('admin-message', 'ذخیره نشد: ' + result.error.message + ' — ستون‌های مدیران را بررسی کنید.'); return; }
  branchId = result.data.id; msg('admin-message', 'معلومات شعبه ' + slot + ' ذخیره شد.');
};

$('news-form').onsubmit = async e => {
  e.preventDefault(); if (!branchId) { msg('admin-message', 'ابتدا شعبه را انتخاب کنید.'); return; }
  const { error } = await db.from('announcements').insert({ branch_id: branchId, title: localized('news-title'), content: localized('news-content'), is_published: $('news-published').checked });
  if (error) { msg('admin-message', 'خبر ثبت نشد: ' + error.message); return; }
  e.target.reset(); $('news-published').checked = true;
  ['fa','ps','en'].forEach(l => { $('news-title-'+l).value = ''; $('news-content-'+l).value = ''; });
  await loadNews(); msg('admin-message', 'خبر برای شعبه انتخاب‌شده ثبت شد.');
};
async function loadNews() {
  const box = $('admin-news'); box.innerHTML = '';
  const { data, error } = await db.from('announcements').select('*').eq('branch_id', branchId).order('created_at', { ascending: false });
  if (error) { msg('admin-message', 'دریافت خبرها ناموفق بود: ' + error.message); return; }
  (data || []).forEach(n => {
    const row = document.createElement('div'); row.className = 'admin-row';
    const span = document.createElement('span'); span.textContent = (n.is_published ? '● ' : '○ ') + (n.title?.fa || 'خبر');
    const b = document.createElement('button'); b.className = 'text-button'; b.type = 'button'; b.textContent = 'حذف';
    b.onclick = async () => { if (!confirm('این خبر حذف شود؟')) return; const { error: delError } = await db.from('announcements').delete().eq('id', n.id).eq('branch_id', branchId); if (delError) { msg('admin-message', delError.message); return; } await loadNews(); };
    row.append(span, b); box.append(row);
  });
}

$('media-form').onsubmit = async e => {
  e.preventDefault(); if (!branchId) { msg('admin-message', 'ابتدا شعبه را انتخاب کنید.'); return; }
  const file = $('media-file').files[0]; if (!file) return;
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
  const path = Date.now() + '-' + crypto.randomUUID() + '.' + ext;
  msg('admin-message', 'در حال آپلود...');
  const { error: uploadError } = await db.storage.from('school-media').upload(path, file, { upsert: false, contentType: file.type });
  if (uploadError) { msg('admin-message', 'آپلود ناموفق: ' + uploadError.message); return; }
  const { data: { publicUrl } } = db.storage.from('school-media').getPublicUrl(path);
  const { error } = await db.from('gallery').insert({ branch_id: branchId, media_url: publicUrl, media_type: file.type.startsWith('video/') ? 'video' : 'image', caption: localized('media-caption'), is_visible: true });
  if (error) { msg('admin-message', 'فایل آپلود شد اما ثبت گالری ناموفق بود: ' + error.message); return; }
  e.target.reset(); ['fa','ps','en'].forEach(l => { $('media-caption-'+l).value = ''; });
  await loadGallery(); msg('admin-message', 'فایل برای شعبه انتخاب‌شده به گالری اضافه شد.');
};
async function loadGallery() {
  const box = $('admin-gallery'); box.innerHTML = '';
  const { data, error } = await db.from('gallery').select('*').eq('branch_id', branchId).order('created_at', { ascending: false });
  if (error) { msg('admin-message', 'دریافت گالری ناموفق بود: ' + error.message); return; }
  (data || []).forEach(m => {
    const wrap = document.createElement('div'); wrap.className = 'admin-media';
    const el = m.media_type === 'video' ? document.createElement('video') : document.createElement('img');
    el.src = m.media_url; if (m.media_type === 'video') el.controls = true; else el.alt = m.caption?.fa || 'School media';
    wrap.append(el);
    const b = document.createElement('button'); b.className = 'text-button'; b.type = 'button'; b.textContent = 'حذف';
    b.onclick = async () => { if (!confirm('این مورد از گالری حذف شود؟')) return; const { error: delError } = await db.from('gallery').delete().eq('id', m.id).eq('branch_id', branchId); if (delError) { msg('admin-message', delError.message); return; } await loadGallery(); };
    wrap.append(b); box.append(wrap);
  });
}
ensureSession();
