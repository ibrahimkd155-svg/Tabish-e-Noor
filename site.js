const dbLang = localStorage.getItem('tn-language') || 'fa';
const dict = {
 fa:{change:'تغییر زبان',welcome:'معلومات رسمی مکتب',intro:'لطفاً شعبه مورد نظر خود را انتخاب کنید.',details:'مشاهده معلومات ←',contact:'تماس و شبکه‌های اجتماعی',school:'لیسه عالی خصوصی تابش نور',branches:['شعبه اول','شعبه دوم','شعبه سوم']},
 ps:{change:'ژبه بدلول',welcome:'د ښوونځي رسمي معلومات',intro:'مهرباني وکړئ خپله څانګه وټاکئ.',details:'معلومات وګورئ ←',contact:'اړیکه او ټولنیزې رسنۍ',school:'د تابش نور خصوصي عالي لېسه',branches:['لومړۍ څانګه','دوهمه څانګه','درېیمه څانګه']},
 en:{change:'Change language',welcome:'Official school information',intro:'Please select a branch.',details:'View details →',contact:'Contact & Social Media',school:'Tabish-e-Noor Private High School',branches:['Branch One','Branch Two','Branch Three']}
};
const t = dict[dbLang] || dict.fa;
document.documentElement.lang = dbLang; document.documentElement.dir = dbLang === 'en' ? 'ltr' : 'rtl';
document.getElementById('year').textContent = new Date().getFullYear();
document.title = t.school + ' | ' + (dbLang === 'en' ? 'Branches' : dbLang === 'ps' ? 'څانګې' : 'شعبه‌ها');
document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t[el.dataset.t] || el.textContent; });
document.querySelectorAll('[data-school]').forEach(el => { el.textContent = t.school; });
document.querySelectorAll('[data-branch]').forEach(el => { el.textContent = t.branches[Number(el.dataset.branch)-1]; });
