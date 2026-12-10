// (async () => {
//   const $ = s => document.querySelector(s);
//   const msg = $('#msg');
//   const say = t => msg.textContent = t;

//   // Kirgan foydalanuvchini roliga qarab kerakli panelga yo'naltirish
//   const redirectByRole = async session => {
//     try {
//       const { data: profile, error } = await db.from('profiles')
//         .select('role').eq('id', session.user.id).single();
//       if (error) { say("Foydalanuvchi rolini tekshirib bo'lmadi: " + error.message); return; }
//       location.replace(profile.role === 'admin' ? 'admin.html' : 'dashboard.html');
//     } catch (error) {
//       say("Foydalanuvchi rolini tekshirib bo'lmadi: " + error.message);
//     }
//   };
//   try {
//     const { data: { session }, error } = await db.auth.getSession();
//     if (error) say("Sessiyani tekshirib bo'lmadi: " + error.message);
//     else if (session) return redirectByRole(session);
//   } catch (error) {
//     say("Sessiyani tekshirib bo'lmadi: " + error.message);
//   }

//   // Telefon: "90 123 45 67" ko'rinishida formatlash
//   const phone = $('#phone');
//   phone.addEventListener('input', () => {
//     const d = phone.value.replace(/\D/g, '').slice(0, 9);
//     phone.value = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
//   });
//   const phoneDigits = () => '998' + phone.value.replace(/\D/g, '');

//   // Parolni ko'rsatish
//   $('#toggle').onclick = e => {
//     const p = $('#password'), show = p.type === 'password';
//     p.type = show ? 'text' : 'password';
//     e.target.textContent = show ? 'Yashirish' : "Ko'rsatish";
//   };

//   const errText = m => ({
//     'Invalid login credentials': "Raqam yoki parol noto'g'ri.",
//     'User already registered': "Bu raqam allaqachon ro'yxatdan o'tgan. Kirishni sinang.",
//   }[m] || 'Xatolik yuz berdi: ' + m);

//   const bad = (el, on = true) => el.classList.toggle('bad', on);
//   const busy = on => { const b = $('.submit'); b.disabled = on; };

//   /* ---------- LOGIN ---------- */
//   const login = $('#loginForm');
//   if (login) login.addEventListener('submit', async e => {
//     e.preventDefault(); say('');
//     if (phone.value.replace(/\D/g, '').length !== 9) { bad(phone); return say("Telefon raqamni to'liq kiriting."); }
//     bad(phone, false);
//     busy(true);
//     let result;
//     try {
//       result = await db.auth.signInWithPassword({ email: phoneToEmail(phoneDigits()), password: $('#password').value });
//     } catch (error) {
//       busy(false);
//       return say("Kirishda xatolik yuz berdi: " + error.message);
//     }
//     busy(false);
//     if (result.error) return say(errText(result.error.message));
//     await redirectByRole(result.data.session);
//   });

//   /* ---------- REGISTER ---------- */
//   const reg = $('#registerForm');
//   if (!reg) return;

//   // Sana selectlari
//   const months = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
//   const fill = (el, ph, items) => el.innerHTML = `<option value="">${ph}</option>` + items.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
//   const y = new Date().getFullYear();
//   fill($('#day'), 'Kun', Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]));
//   fill($('#month'), 'Oy', months.map((m, i) => [i + 1, m]));
//   fill($('#year'), 'Yil', Array.from({ length: 100 }, (_, i) => [y - 3 - i, y - 3 - i]));

//   // Til tanlash
//   const langs = [['en','English'],['ru','Русский'],['de','Deutsch'],['ko','한국어'],['ja','日本語'],['es','Español'],['fr','Français'],['zh','中文'],['tr','Türkçe'],['ar','العربية']];
//   $('#langs').insertAdjacentHTML('beforeend', langs.map(([c, n]) =>
//     `<label><input type="radio" name="lang" value="${c}"><span>${n}</span></label>`).join(''));

//   reg.addEventListener('submit', async e => {
//     e.preventDefault(); say('');
//     const v = id => $(id).value.trim();
//     const first = v('#firstName'), last = v('#lastName');
//     const d = +v('#day'), m = +v('#month'), yr = +v('#year');
//     const lang = (document.querySelector('input[name=lang]:checked') || {}).value;
//     const pass = $('#password').value;

//     ['#firstName','#lastName','#day','#month','#year','#phone','#password'].forEach(s => bad($(s), false));
//     if (first.length < 2) { bad($('#firstName')); return say('Ismni kiriting.'); }
//     if (last.length < 2) { bad($('#lastName')); return say('Familiyani kiriting.'); }
//     const dt = new Date(yr, m - 1, d);
//     if (!d || !m || !yr || dt.getDate() !== d || dt.getMonth() !== m - 1) {
//       ['#day','#month','#year'].forEach(s => bad($(s))); return say("Tug'ilgan sanani to'g'ri tanlang.");
//     }
//     if (phone.value.replace(/\D/g, '').length !== 9) { bad(phone); return say("Telefon raqamni to'liq kiriting."); }
//     if (!lang) return say("O'rganmoqchi bo'lgan tilni tanlang.");
//     if (pass.length < 8) { bad($('#password')); return say("Parol kamida 8 belgidan iborat bo'lsin."); }

//     busy(true);
//     const { error } = await db.auth.signUp({
//       email: phoneToEmail(phoneDigits()),
//       password: pass,
//       options: { data: {
//         first_name: first, last_name: last,
//         birth_date: `${yr}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
//         phone: phoneDigits(), target_language: lang
//       } }
//     });
//     busy(false);
//     if (error) return say(errText(error.message));
//     location.href = 'dashboard.html';
//   });
// })();



(async () => {
  const $ = s => document.querySelector(s);
  const msg = $('#msg');
  const say = t => msg.textContent = t;

  // Akkaunt allaqachon ochiq bo'lsa, o'zboshimchalik bilan kirib ketmaymiz — tanlov ko'rsatamiz
  async function showAccount(session) {
    const { data: prof } = await db.from('profiles').select('first_name,last_name,role').eq('id', session.user.id).single();
    const dest = prof && prof.role === 'admin' ? 'admin.html' : 'dashboard.html';
    const name = prof ? `${prof.first_name} ${prof.last_name}` : 'Akkaunt';
    const form = document.querySelector('form'); form.hidden = true;
    const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const box = mk('div', 'acc');
    const cont = mk('button', 'submit', 'Davom etish'), other = mk('button', 'ghost wide', 'Boshqa akkauntga kirish');
    box.append(mk('i', 'av2', prof ? (prof.first_name[0] + prof.last_name[0]).toUpperCase() : '?'), mk('h1', '', 'Akkauntingiz ochiq'), mk('p', 'sub', name), cont, other);
    cont.onclick = () => { top.location.href = dest; };
    other.onclick = async () => { await db.auth.signOut(); location.reload(); };
    form.after(box);
  }

  // Kirgan foydalanuvchi qayta login sahifasini ko'rmaydi
  // Admin bo'lsa admin panelga, aks holda o'quvchi dashboardiga
  const home = async uid => {
    const { data } = await db.from('profiles').select('role').eq('id', uid).single();
    return data && data.role === 'admin' ? 'admin.html' : 'dashboard.html';
  };
  const { data: { session } } = await db.auth.getSession();
  if (session) return showAccount(session);

  // Telefon: "90 123 45 67" ko'rinishida formatlash
  const phone = $('#phone');
  phone.addEventListener('input', () => {
    const d = phone.value.replace(/\D/g, '').slice(0, 9);
    phone.value = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
  });
  const phoneDigits = () => '998' + phone.value.replace(/\D/g, '');

  // Parolni ko'rsatish
  $('#toggle').onclick = e => {
    const p = $('#password'), show = p.type === 'password';
    p.type = show ? 'text' : 'password';
    e.target.textContent = show ? 'Yashirish' : "Ko'rsatish";
  };

  const errText = m => ({
    'Invalid login credentials': "Raqam yoki parol noto'g'ri.",
    'User already registered': "Bu raqam allaqachon ro'yxatdan o'tgan. Kirishni sinang.",
  }[m] || 'Xatolik yuz berdi: ' + m);

  const bad = (el, on = true) => el.classList.toggle('bad', on);
  const busy = on => { const b = $('.submit'); b.disabled = on; };

  /* ---------- LOGIN ---------- */
  const login = $('#loginForm');
  if (login) login.addEventListener('submit', async e => {
    e.preventDefault(); say('');
    if (phone.value.replace(/\D/g, '').length !== 9) { bad(phone); return say("Telefon raqamni to'liq kiriting."); }
    bad(phone, false);
    busy(true);
    const { data, error } = await db.auth.signInWithPassword({ email: phoneToEmail(phoneDigits()), password: $('#password').value });
    if (error) { busy(false); return say(errText(error.message)); }
    top.location.href = await home(data.user.id);
  });

  /* ---------- REGISTER ---------- */
  const reg = $('#registerForm');
  if (!reg) return;

  // Sana selectlari
  const months = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
  const fill = (el, ph, items) => el.innerHTML = `<option value="">${ph}</option>` + items.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
  const y = new Date().getFullYear();
  fill($('#day'), 'Kun', Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]));
  fill($('#month'), 'Oy', months.map((m, i) => [i + 1, m]));
  fill($('#year'), 'Yil', Array.from({ length: 100 }, (_, i) => [y - 3 - i, y - 3 - i]));

  // Til tanlash
  const langs = [['en','English'],['ru','Русский'],['de','Deutsch'],['ko','한국어'],['ja','日本語'],['es','Español'],['fr','Français'],['zh','中文'],['tr','Türkçe'],['ar','العربية']];
  $('#langs').insertAdjacentHTML('beforeend', langs.map(([c, n]) =>
    `<label><input type="radio" name="lang" value="${c}"><span>${n}</span></label>`).join(''));

  reg.addEventListener('submit', async e => {
    e.preventDefault(); say('');
    const v = id => $(id).value.trim();
    const first = v('#firstName'), last = v('#lastName');
    const d = +v('#day'), m = +v('#month'), yr = +v('#year');
    const lang = (document.querySelector('input[name=lang]:checked') || {}).value;
    const pass = $('#password').value;

    ['#firstName','#lastName','#day','#month','#year','#phone','#password'].forEach(s => bad($(s), false));
    if (first.length < 2) { bad($('#firstName')); return say('Ismni kiriting.'); }
    if (last.length < 2) { bad($('#lastName')); return say('Familiyani kiriting.'); }
    const dt = new Date(yr, m - 1, d);
    if (!d || !m || !yr || dt.getDate() !== d || dt.getMonth() !== m - 1) {
      ['#day','#month','#year'].forEach(s => bad($(s))); return say("Tug'ilgan sanani to'g'ri tanlang.");
    }
    if (phone.value.replace(/\D/g, '').length !== 9) { bad(phone); return say("Telefon raqamni to'liq kiriting."); }
    if (!lang) return say("O'rganmoqchi bo'lgan tilni tanlang.");
    if (pass.length < 8) { bad($('#password')); return say("Parol kamida 8 belgidan iborat bo'lsin."); }

    busy(true);
    const { error } = await db.auth.signUp({
      email: phoneToEmail(phoneDigits()),
      password: pass,
      options: { data: {
        first_name: first, last_name: last,
        birth_date: `${yr}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        phone: phoneDigits(), target_language: lang
      } }
    });
    busy(false);
    if (error) return say(errText(error.message));
    top.location.href = 'dashboard.html?welcome=1';
  });
})();