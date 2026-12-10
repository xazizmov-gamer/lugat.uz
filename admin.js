(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2800); };
  const fmtPhone = s => s.length === 12 ? `+${s.slice(0, 3)} ${s.slice(3, 5)} ${s.slice(5, 8)} ${s.slice(8, 10)} ${s.slice(10)}` : s;
  const fmtDate = d => new Date(d).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short', year: 'numeric' });
  let me = null;
  async function fetchAll(table, columns, configure = query => query) {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await configure(db.from(table).select(columns)).range(from, from + 999);
      if (error) return { data: null, error };
      rows.push(...(data || []));
      if (!data || data.length < 1000) return { data: rows, error: null };
    }
  }

  /* ============ KIRISH TEKSHIRUVI ============ */
  $('#out').onclick = async () => { await db.auth.signOut(); location.href = 'index.html'; };
  $$('.side nav button[data-v]').forEach(b => b.onclick = () => go(b.dataset.v));
  (async () => {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return location.replace('login.html');
    const { data: p } = await db.from('profiles').select('*').eq('id', session.user.id).single();
    if (!p || p.role !== 'admin') return location.replace('dashboard.html');
    me = p; $('#app').hidden = false;
    $('#me').textContent = `${p.first_name} ${p.last_name}`;
    go('stats');
  })();

  function go(v) {
    $$('.side nav button[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    $('#view').innerHTML = '<p class="mut">Yuklanmoqda...</p>';
    ({ stats, users, questions, content: () => content(true), announce: () => content(true, 'announcements') })[v]();
  }

  /* ============ DIALOG ============ */
  function fieldHTML(f, v) {
    const r = f.opt ? '' : 'required';
    if (f.t === 'bool') return `<label class="chk"><input type="checkbox" name="${f.k}" ${v ? 'checked' : ''}> ${f.l}</label>`;
    if (f.t === 'select') return `<label class="f"><span>${f.l}</span><select name="${f.k}">${f.o.map(([a, b]) => `<option value="${a}" ${a == v ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
    if (f.t === 'area' || f.t === 'list') {
      const s = f.t === 'list' ? (v || []).join('\n') : (v ?? '');
      return `<label class="f"><span>${f.l}</span><textarea name="${f.k}" rows="3" ${r}>${esc(s)}</textarea></label>${f.h ? `<p class="hint">${f.h}</p>` : ''}`;
    }
    return `<label class="f"><span>${f.l}</span><input name="${f.k}" type="${f.t || 'text'}" value="${esc(v)}" ${f.ro ? 'readonly' : ''} ${r}></label>`;
  }
  const collect = (fields, form) => Object.fromEntries(fields.filter(f => !f.ro).map(f => {
    const el = form.elements[f.k]; let v;
    if (f.t === 'bool') v = el.checked;
    else if (f.t === 'number') v = Number(el.value);
    else if (f.t === 'list') v = el.value.split('\n').map(s => s.trim()).filter(Boolean);
    else { v = el.value.trim(); if (v === '' && f.opt) v = null; }
    return [f.k, v];
  }));
  function openForm(title, fields, values, save) {
    const form = $('#dform');
    form.innerHTML = `<h3>${title}</h3>${fields.map(f => fieldHTML(f, values[f.k])).join('')}
      <div class="acts"><button type="button" class="ghost" id="cx">Bekor qilish</button><button class="btn" id="sv">Saqlash</button></div>`;
    $('#cx').onclick = () => $('#dlg').close();
    form.onsubmit = async e => {
      e.preventDefault();
      const b = $('#sv'); b.disabled = true;
      const ok = await save(collect(fields, form));
      b.disabled = false;
      if (ok) $('#dlg').close();
    };
    $('#dlg').showModal();
  }

  /* ============ STATISTIKA ============ */
  async function stats() {
    const cnt = async (t, f) => {
      let q = db.from(t).select('*', { count: 'exact', head: true });
      if (f) q = f(q);
      const { count, error } = await q;
      if (error) throw error;
      return count ?? 0;
    };
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const w0 = new Date(t0 - 6 * 864e5);
    const monthStart = new Date(t0.getFullYear(), t0.getMonth(), 1);
    let results;
    try {
      results = await Promise.all([
        cnt('profiles'), cnt('profiles', q => q.eq('role', 'user')), cnt('profiles', q => q.gte('created_at', t0.toISOString())), cnt('profiles', q => q.eq('is_blocked', true)),
        cnt('user_progress'), cnt('units'), cnt('lessons'), cnt('exercises'),
        db.from('profiles').select('created_at').gte('created_at', w0.toISOString()),
        db.from('profiles').select('first_name,last_name,xp,streak').eq('role', 'user').order('xp', { ascending: false }).limit(5),
        fetchAll('profiles', 'xp,last_active_date,is_blocked,role')
      ]);
    } catch (error) {
      return $('#view').innerHTML = `<p>Xatolik: ${esc(error.message || String(error))}</p>`;
    }
    const [users, students, today, blocked, done, units, lessons, ex, recent, top, profiles] = results;
    if (profiles.error) return $('#view').innerHTML = `<p>Xatolik: ${esc(profiles.error.message)}</p>`;
    const failed = [recent, top].find(result => result.error);
    if (failed) return $('#view').innerHTML = `<p>Xatolik: ${esc(failed.error.message)}</p>`;
    const profileRows = profiles.data || [];
    const activeSince = date => profileRows.filter(u => u.role === 'user' && !u.is_blocked && u.last_active_date && u.last_active_date >= date.toISOString().slice(0, 10)).length;
    const activeWeek = activeSince(w0), activeMonth = activeSince(monthStart);
    const averageXp = profileRows.length ? Math.round(profileRows.reduce((sum, u) => sum + (u.xp || 0), 0) / profileRows.length) : 0;
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(w0.getTime() + i * 864e5); return { k: d.toDateString(), l: ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'][d.getDay()], n: 0 }; });
    (recent.data || []).forEach(r => { const x = days.find(d => d.k === new Date(r.created_at).toDateString()); if (x) x.n++; });
    const max = Math.max(1, ...days.map(d => d.n));
    const C = (n, l) => `<div class="card"><b>${n}</b><span>${l}</span></div>`;
    $('#view').innerHTML = `
      <div class="head"><h2>Statistika</h2></div>
      <div class="notice"><b>Coin va haftalik/oylik darslar tarixi mavjud emas.</b> Ko'rsatkichlar faqat hozirgi jadval va last_active_date ustunidan olinadi; coin balansi taxmin qilinmaydi.</div>
      <div class="cards">${C(users, 'Foydalanuvchilar')}${C(today, "Bugun ro'yxatdan o'tgan")}${C(activeWeek, "Faol o'quvchilar (7 kun)")}${C(Math.max(0, students - activeWeek), 'Faol emas (7 kun)')}${C(activeMonth, "Faol o'quvchilar (oy)")}${C(done, 'Tugatilgan darslar')}${C(averageXp, "O'rtacha XP")}${C(units, "Bo'limlar")}${C(lessons, 'Darslar')}${C(ex, 'Mashqlar')}${C(blocked, 'Bloklangan')}</div>
      <div class="two">
        <div class="panel"><h3>Oxirgi 7 kunda ro'yxatdan o'tganlar</h3>
          <div class="chart">${days.map(d => `<div><b>${d.n}</b><i style="height:${d.n / max * 100}%"></i>${d.l}</div>`).join('')}</div></div>
        <div class="panel"><h3>Eng ko'p XP to'plagan 5 o'quvchi</h3>
          <ul class="top">${(top.data || []).map(u => `<li><span>${esc(u.first_name + ' ' + u.last_name)}</span><b>${u.xp} XP</b></li>`).join('') || '<li class="mut">Hozircha yo\'q</li>'}</ul></div>
      </div>`;
  }

  /* ============ FOYDALANUVCHILAR ============ */
  async function users() {
    const [profiles, progress] = await Promise.all([
      fetchAll('profiles', '*', query => query.order('created_at', { ascending: false })),
      fetchAll('user_progress', 'user_id,lesson_id')
    ]);
    const { data, error } = profiles;
    if (error) return $('#view').innerHTML = `<p>Xatolik: ${esc(error.message)}</p>`;
    if (progress.error) return $('#view').innerHTML = `<p>Xatolik: ${esc(progress.error.message)}</p>`;
    const lessonsByUser = new Map();
    (progress.data || []).forEach(row => lessonsByUser.set(row.user_id, (lessonsByUser.get(row.user_id) || 0) + 1));
    $('#view').innerHTML = `<div class="head"><h2>Foydalanuvchilar <span class="mut">${data.length}</span></h2>
      <div class="user-filters"><input class="search" id="q" placeholder="Ism yoki telefon bo'yicha qidirish">
      <select id="userStatus" aria-label="Faollik bo'yicha filtrlash"><option value="all">Barcha holatlar</option><option value="active">Faol</option><option value="inactive">Nofaol</option></select>
      <select id="userSort" aria-label="Saralash"><option value="recent">Oxirgi faollik</option><option value="xp">XP bo'yicha</option><option value="lessons">Darslar bo'yicha</option></select></div></div>
      <div class="notice"><b>Coin boshqaruvi mavjud emas.</b> Joriy profiles jadvalida coin ustuni, coin tranzaksiyalari jadvali yoki balansni o'zgartiruvchi admin RPC mavjud emas. XP va streak mavjud admin funksiyasi orqali tahrirlanadi.</div><div id="ut"></div>`;
    const draw = () => {
      const q = $('#q').value.toLowerCase().replace(/\s/g, '');
      const active = u => !u.is_blocked && u.role !== 'admin' && u.last_active_date && u.last_active_date >= new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
      let rows = data.filter(u => {
        const matches = (u.first_name + u.last_name + u.phone).toLowerCase().replace(/\s/g, '').includes(q);
        const status = $('#userStatus').value;
        return matches && (status === 'all' || (u.role === 'user' && (status === 'active' ? active(u) : !active(u))));
      });
      const sort = $('#userSort').value;
      rows.sort((a, b) => sort === 'xp' ? b.xp - a.xp : sort === 'lessons'
        ? (lessonsByUser.get(b.id) || 0) - (lessonsByUser.get(a.id) || 0)
        : String(b.last_active_date || '').localeCompare(String(a.last_active_date || '')));
      $('#ut').innerHTML = rows.length ? `<div class="tw"><table class="tbl"><thead><tr><th>Ism</th><th>Telefon</th><th>Til</th><th>XP</th><th>Seriya</th><th>Darslar</th><th>Oxirgi faollik</th><th>Holat</th><th>Ro'yxat sanasi</th><th></th></tr></thead><tbody>
        ${rows.map(u => `<tr><td><b>${esc(u.first_name)} ${esc(u.last_name)}</b></td><td>${fmtPhone(u.phone)}</td><td>${u.target_language.toUpperCase()}</td><td>${u.xp}</td><td>${u.streak}</td>
        <td>${lessonsByUser.get(u.id) || 0}</td><td class="mut">${u.last_active_date ? fmtDate(u.last_active_date) : 'Qayd etilmagan'}</td>
        <td>${u.is_blocked ? '<span class="pill off">Bloklangan</span>' : u.role === 'admin' ? '<span class="pill inv">Admin</span>' : active(u) ? '<span class="pill">Faol</span>' : '<span class="pill off">Nofaol</span>'}</td>
        <td class="mut">${fmtDate(u.created_at)}</td><td class="act"><button class="ghost sm" data-id="${u.id}">Tahrirlash</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Hech narsa topilmadi</div>';
      $$('#ut [data-id]').forEach(b => b.onclick = () => editUser(data.find(u => u.id === b.dataset.id)));
    };
    $('#q').oninput = draw; $('#userStatus').onchange = draw; $('#userSort').onchange = draw; draw();
  }
  function editUser(u) {
    openForm(`${esc(u.first_name)} ${esc(u.last_name)}`, [
      { k: 'role', l: 'Rol', t: 'select', o: [['user', 'Oddiy foydalanuvchi'], ['admin', 'Admin']] },
      { k: 'xp', l: 'XP', t: 'number' }, { k: 'streak', l: 'Seriya (kun)', t: 'number' },
      { k: 'is_blocked', l: 'Hisobni bloklash', t: 'bool' }
    ], u, async v => {
      const { error } = await db.rpc('admin_update_user', { p_id: u.id, p_role: v.role, p_blocked: v.is_blocked, p_xp: v.xp, p_streak: v.streak });
      if (error) { toast(error.message); return false; }
      toast('Saqlandi'); users(); return true;
    });
  }


  /* ============ SAVOLLAR: barcha savollar bir joyda ============ */
  const qState = { lang: '', unit: '', lesson: '', q: '' };
  async function questions() {
    const [lg, un, ls, ex] = await Promise.all([
      db.from('languages').select('code,name').order('position'),
      db.from('units').select('id,title,language_code').order('position'),
      db.from('lessons').select('id,title,unit_id').order('position'),
      fetchAll('exercises', '*', query => query.order('position'))
    ]);
    const bad = [lg, un, ls, ex].find(r => r.error);
    if (bad) return $('#view').innerHTML = `<p>Xatolik: ${esc(bad.error.message)}</p>`;
    const langs = lg.data || [], units = un.data || [], lessons = ls.data || [], rows = ex.data || [];
    const unitOf = id => units.find(u => u.id === id);
    const lessonOf = id => lessons.find(l => l.id === id);
    const langName = code => (langs.find(l => l.code === code) || {}).name || code;
    const info = r => { const l = lessonOf(r.lesson_id), u = l && unitOf(l.unit_id); return { l, u, lang: u ? u.language_code : '' }; };
    const opt = (v, t, cur) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`;

    $('#view').innerHTML = `
      <div class="head"><h2>Savollar <span class="mut" id="qcount"></span></h2><button class="btn" id="qnew">+ Yangi savol</button></div>
      <div class="user-filters" style="margin-bottom:16px">
        <input class="search" id="qq" placeholder="Savol matni bo'yicha qidirish" value="${esc(qState.q)}">
        <select id="qlang"></select><select id="qunit"></select><select id="qlesson"></select>
      </div><div id="qt"></div>`;

    const fillFilters = () => {
      $('#qlang').innerHTML = opt('', 'Barcha tillar', qState.lang) + langs.map(l => opt(l.code, l.name, qState.lang)).join('');
      const us = units.filter(u => !qState.lang || u.language_code === qState.lang);
      if (!us.some(u => String(u.id) === qState.unit)) qState.unit = '';
      $('#qunit').innerHTML = opt('', "Barcha bo'limlar", qState.unit) + us.map(u => opt(u.id, u.title, qState.unit)).join('');
      const lsn = lessons.filter(l => us.some(u => u.id === l.unit_id) && (!qState.unit || String(l.unit_id) === qState.unit));
      if (!lsn.some(l => String(l.id) === qState.lesson)) qState.lesson = '';
      $('#qlesson').innerHTML = opt('', 'Barcha darslar', qState.lesson) + lsn.map(l => opt(l.id, l.title, qState.lesson)).join('');
    };
    const draw = () => {
      const q = qState.q.toLowerCase();
      const list = rows.filter(r => {
        const i = info(r);
        return (!qState.lang || i.lang === qState.lang) && (!qState.unit || (i.u && String(i.u.id) === qState.unit))
          && (!qState.lesson || String(r.lesson_id) === qState.lesson) && (!q || (r.question + ' ' + r.correct_answer).toLowerCase().includes(q));
      });
      $('#qcount').textContent = list.length;
      $('#qt').innerHTML = list.length ? `<div class="tw"><table class="tbl"><thead><tr><th>Til</th><th>Bo'lim / Dars</th><th>Turi</th><th>Savol</th><th>To'g'ri javob</th><th></th></tr></thead><tbody>
        ${list.map(r => { const i = info(r); return `<tr><td>${esc(i.lang.toUpperCase())}</td><td>${esc(i.u ? i.u.title : '—')} <span class="mut">/ ${esc(i.l ? i.l.title : '—')}</span></td>
          <td>${TYPE[r.type] || esc(r.type)}</td><td class="ell">${esc(r.question)}</td><td>${esc(String(r.correct_answer).split('|')[0])}</td>
          <td class="act"><button class="ghost sm" data-qe="${r.id}">Tahrirlash</button><button class="ghost sm danger" data-qd="${r.id}">O'chirish</button></td></tr>`; }).join('')}
        </tbody></table></div>` : '<div class="empty">Savol topilmadi</div>';
      $$('[data-qe]').forEach(b => b.onclick = () => editQ(rows.find(r => String(r.id) === b.dataset.qe)));
      $$('[data-qd]').forEach(b => b.onclick = async () => {
        if (!confirm("Bu savol o'chiriladi. Davom etasizmi?")) return;
        const { error } = await db.from('exercises').delete().eq('id', rows.find(r => String(r.id) === b.dataset.qd).id);
        if (error) return toast(error.message);
        toast("O'chirildi"); questions();
      });
    };
    fillFilters(); draw();
    $('#qq').oninput = e => { qState.q = e.target.value; draw(); };
    $('#qlang').onchange = e => { qState.lang = e.target.value; qState.unit = qState.lesson = ''; fillFilters(); draw(); };
    $('#qunit').onchange = e => { qState.unit = e.target.value; qState.lesson = ''; fillFilters(); draw(); };
    $('#qlesson').onchange = e => { qState.lesson = e.target.value; draw(); };
    $('#qnew').onclick = () => editQ(null);

    /* ---- Savol muharriri ---- */
    function editQ(row) {
      const isNew = !row;
      const startLesson = row ? lessonOf(row.lesson_id) : (lessonOf(+qState.lesson) || lessons.find(l => String(l.id) === qState.lesson));
      const startUnit = startLesson ? unitOf(startLesson.unit_id) : null;
      const cur = {
        lang: startUnit ? startUnit.language_code : (qState.lang || (langs[0] || {}).code || ''),
        unit: startUnit ? startUnit.id : '', lesson: startLesson ? startLesson.id : '',
        type: row ? row.type : 'choice', question: row ? row.question : '',
        correct: row ? String(row.correct_answer) : '',
        options: row && Array.isArray(row.options) ? [...row.options] : [],
        explanation: row ? row.explanation || '' : '',
        position: row ? row.position : rows.filter(r => startLesson && r.lesson_id === startLesson.id).length + 1
      };
      while (cur.options.length < 4) cur.options.push('');
      const first = cur.correct.split('|')[0].trim();
      let correctIdx = Math.max(0, cur.options.findIndex(o => o.trim() === first));

      const form = $('#dform');
      form.innerHTML = `<h3>${isNew ? 'Yangi savol' : 'Savolni tahrirlash'}</h3>
        <label class="f"><span>Til</span><select name="lang"></select></label>
        <label class="f"><span>Bo'lim</span><select name="unit"></select></label>
        <label class="f"><span>Dars</span><select name="lesson"></select></label>
        <label class="f"><span>Turi</span><select name="type">${Object.entries({ choice: 'Variantlardan tanlash', translate: 'Tarjima yozish', fill: "Bo'sh joyni to'ldirish" }).map(([k, v]) => opt(k, v, cur.type)).join('')}</select></label>
        <label class="f"><span>Savol</span><textarea name="question" rows="2" required>${esc(cur.question)}</textarea></label>
        <div id="qans"></div>
        <label class="f"><span>Tushuntirish (ixtiyoriy)</span><textarea name="explanation" rows="2">${esc(cur.explanation)}</textarea></label>
        <label class="f"><span>Tartib raqami</span><input name="position" type="number" value="${esc(cur.position)}" required></label>
        <div class="acts"><button type="button" class="ghost" id="cx">Bekor qilish</button><button class="btn" id="sv">Saqlash</button></div>`;

      const sel = n => form.elements[n];
      const fillSel = () => {
        sel('lang').innerHTML = langs.map(l => opt(l.code, l.name, cur.lang)).join('');
        const us = units.filter(u => u.language_code === cur.lang);
        if (!us.some(u => String(u.id) === String(cur.unit))) cur.unit = us.length ? us[0].id : '';
        sel('unit').innerHTML = us.length ? us.map(u => opt(u.id, u.title, cur.unit)).join('') : '<option value="">Bo\'lim yo\'q</option>';
        const ls2 = lessons.filter(l => String(l.unit_id) === String(cur.unit));
        if (!ls2.some(l => String(l.id) === String(cur.lesson))) cur.lesson = ls2.length ? ls2[0].id : '';
        sel('lesson').innerHTML = ls2.length ? ls2.map(l => opt(l.id, l.title, cur.lesson)).join('') : '<option value="">Dars yo\'q</option>';
      };
      const drawAns = () => {
        if (cur.type === 'choice') {
          $('#qans').innerHTML = `<p class="hint" style="margin:0 0 8px">4 ta variant yozing va to'g'ri javobni belgilang.</p>
            ${cur.options.slice(0, Math.max(4, cur.options.length)).map((o, i) => `<div class="optrow"><input type="radio" name="ok" value="${i}" ${i === correctIdx ? 'checked' : ''} aria-label="To'g'ri javob"><input class="oi" data-i="${i}" value="${esc(o)}" placeholder="${i + 1}-variant"></div>`).join('')}`;
          $$('#qans [name=ok]').forEach(r => r.onchange = () => correctIdx = +r.value);
          $$('#qans .oi').forEach(inp => inp.oninput = () => cur.options[+inp.dataset.i] = inp.value);
        } else {
          $('#qans').innerHTML = `<label class="f"><span>To'g'ri javob</span><input name="correct" value="${esc(cur.correct)}" required></label>
            <p class="hint">Bir nechta to'g'ri javob bo'lsa, ularni | belgisi bilan ajrating. Masalan: salom|assalomu alaykum</p>`;
          $('#qans [name=correct]').oninput = e => cur.correct = e.target.value;
        }
      };
      sel('lang').onchange = e => { cur.lang = e.target.value; cur.unit = ''; cur.lesson = ''; fillSel(); };
      sel('unit').onchange = e => { cur.unit = e.target.value; cur.lesson = ''; fillSel(); };
      sel('lesson').onchange = e => cur.lesson = e.target.value;
      sel('type').onchange = e => { cur.type = e.target.value; drawAns(); };
      fillSel(); drawAns();

      $('#cx').onclick = () => $('#dlg').close();
      form.onsubmit = async e => {
        e.preventDefault();
        if (!cur.lesson) return toast("Avval dars tanlang (kerak bo'lsa, Kontent bo'limida dars yarating).");
        const payload = {
          lesson_id: Number.isNaN(+cur.lesson) ? cur.lesson : +cur.lesson, type: cur.type,
          question: sel('question').value.trim(), explanation: sel('explanation').value.trim() || null,
          position: Number(sel('position').value)
        };
        if (!payload.question) return toast('Savol matnini kiriting.');
        if (cur.type === 'choice') {
          const all = cur.options.map(o => o.trim());
          const chosen = all[correctIdx];
          const opts = all.filter(Boolean);
          if (!chosen) return toast("To'g'ri deb belgilangan variant bo'sh.");
          if (opts.length !== 4) return toast("Tanlash turida aynan 4 ta variant bo'lishi kerak.");
          if (new Set(opts.map(o => o.toLowerCase())).size !== 4) return toast("Variantlar bir-biridan farq qilsin.");
          payload.options = opts; payload.correct_answer = chosen;
        } else {
          if (!cur.correct.trim()) return toast("To'g'ri javobni kiriting.");
          payload.options = []; payload.correct_answer = cur.correct.trim();
        }
        const b = $('#sv'); b.disabled = true;
        const res = isNew ? await db.from('exercises').insert(payload) : await db.from('exercises').update(payload).eq('id', row.id);
        b.disabled = false;
        if (res.error) return toast(res.error.message);
        toast('Saqlandi'); $('#dlg').close(); questions();
      };
      $('#dlg').showModal();
    }
  }

  /* ============ KONTENT: Til > Bo'lim > Dars > Mashq ============ */
  const pos = { k: 'position', l: 'Tartib raqami', t: 'number' };
  const CFG = {
    languages: {
      table: 'languages', pk: 'code', title: 'Tillar', one: 'til', child: 'units',
      fields: [{ k: 'code', l: 'Kod (en, ru, de...)' }, { k: 'name', l: 'Nomi' }, pos, { k: 'is_active', l: 'Foydalanuvchilarga ko\'rinadi', t: 'bool' }],
      cols: [['code', 'Kod'], ['name', 'Nomi'], ['position', 'Tartib'], ['is_active', 'Holat', 'Faol|Yashirin']], label: 'name'
    },
    units: {
      table: 'units', pk: 'id', parent: 'language_code', title: "Bo'limlar", one: "bo'lim", child: 'lessons',
      fields: [{ k: 'title', l: 'Nomi' }, { k: 'description', l: 'Tavsifi', t: 'area', opt: true }, pos, { k: 'is_published', l: "E'lon qilish (o'quvchilarga ko'rinadi)", t: 'bool' }],
      cols: [['position', 'Tartib'], ['title', 'Nomi'], ['is_published', 'Holat', "E'lon qilingan|Qoralama"]], label: 'title'
    },
    lessons: {
      table: 'lessons', pk: 'id', parent: 'unit_id', title: 'Darslar', one: 'dars', child: 'exercises',
      fields: [{ k: 'title', l: 'Nomi' }, { k: 'xp_reward', l: 'Dars uchun XP', t: 'number' }, pos, { k: 'is_published', l: "E'lon qilish (o'quvchilarga ko'rinadi)", t: 'bool' }],
      cols: [['position', 'Tartib'], ['title', 'Nomi'], ['xp_reward', 'XP'], ['is_published', 'Holat', "E'lon qilingan|Qoralama"]], label: 'title'
    },
    exercises: {
      table: 'exercises', pk: 'id', parent: 'lesson_id', title: 'Mashqlar', one: 'mashq',
      fields: [{ k: 'type', l: 'Turi', t: 'select', o: [['choice', 'Variantlardan tanlash'], ['translate', 'Tarjima yozish'], ['fill', "Bo'sh joyni to'ldirish"]] },
      { k: 'question', l: 'Savol', t: 'area' }, { k: 'correct_answer', l: "To'g'ri javob" },
      { k: 'options', l: 'Variantlar', t: 'list', opt: true, h: "Har qatorga bitta variant. To'g'ri javob ham shu ro'yxatda bo'lsin (faqat \"tanlash\" turi uchun)." },
      { k: 'explanation', l: 'Tushuntirish', t: 'area', opt: true }, pos],
      cols: [['position', 'Tartib'], ['type', 'Turi', 'tanlash'], ['question', 'Savol', null, 'ell'], ['correct_answer', "To'g'ri javob"]]
    }
  };
  CFG.announcements = {
    table: 'announcements', pk: 'id', title: "E'lonlar", one: "e'lon", order: 'created_at', desc: true,
    fields: [{ k: 'title', l: 'Sarlavha' }, { k: 'body', l: 'Matn', t: 'area' }, { k: 'is_active', l: "O'quvchilarga ko'rinadi", t: 'bool' }],
    cols: [['created_at', 'Sana'], ['title', 'Sarlavha'], ['is_active', 'Holat', "Faol|O'chiq"]]
  };
  const TYPE = { choice: 'Tanlash', translate: 'Tarjima', fill: "To'ldirish" };
  let stack = [];

  let rootKey = 'languages';
  async function content(reset, root) {
    if (reset) { stack = []; rootKey = root || 'languages'; }
    const cur = stack[stack.length - 1] || { lv: rootKey };
    const cfg = CFG[cur.lv];
    let q = db.from(cfg.table).select('*').order(cfg.order || 'position', { ascending: !cfg.desc });
    if (cfg.parent) q = q.eq(cfg.parent, cur.pid);
    const { data, error } = await q;
    if (error) return $('#view').innerHTML = `<p>Xatolik: ${esc(error.message)}</p>`;

    const crumbs = [`<button data-c="0">${CFG[rootKey].title}</button>`, ...stack.map((s, i) => i === stack.length - 1 ? `<b>${esc(s.label)}</b>` : `<button data-c="${i + 1}">${esc(s.label)}</button>`)];
    const cell = (r, [k, , pill, cls]) => {
      if (typeof r[k] === 'boolean') { const [a, b] = pill.split('|'); return `<span class="pill ${r[k] ? '' : 'off'}">${r[k] ? a : b}</span>`; }
      if (k === 'type') return TYPE[r[k]];
      if (k === 'created_at') return fmtDate(r[k]);
      return `<span class="${cls || ''}">${esc(r[k])}</span>`;
    };
    $('#view').innerHTML = `
      <div class="crumbs">${crumbs.join(' <span>/</span> ')}</div>
      <div class="head"><h2>${cfg.title}</h2><button class="btn" id="add">+ Yangi ${cfg.one}</button></div>
      ${data.length ? `<div class="tw"><table class="tbl"><thead><tr>${cfg.cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>
        ${data.map(r => `<tr>${cfg.cols.map(c => `<td class="${c[3] === 'ell' ? 'ell' : ''}">${cell(r, c)}</td>`).join('')}
          <td class="act">${cfg.child ? `<button class="btn sm" data-o="${r[cfg.pk]}">Ochish</button>` : ''}<button class="ghost sm" data-e="${r[cfg.pk]}">Tahrirlash</button><button class="ghost sm danger" data-d="${r[cfg.pk]}">O'chirish</button></td></tr>`).join('')}
        </tbody></table></div>` : `<div class="empty">Hali ${cfg.one} yo'q. "Yangi ${cfg.one}" tugmasini bosing.</div>`}`;

    const find = id => data.find(r => String(r[cfg.pk]) === id);
    $$('[data-c]').forEach(b => b.onclick = () => { stack = stack.slice(0, +b.dataset.c); content(); });
    $$('[data-o]').forEach(b => b.onclick = () => { const r = find(b.dataset.o); stack.push({ lv: cfg.child, pid: r[cfg.pk], label: r[cfg.label] }); content(); });
    $$('[data-e]').forEach(b => b.onclick = () => form(cfg, cur, find(b.dataset.e), data.length));
    $$('[data-d]').forEach(b => b.onclick = async () => {
      if (!confirm(`Bu ${cfg.one} va uning ichidagi barcha narsalar o'chiriladi. Davom etasizmi?`)) return;
      const { error } = await db.from(cfg.table).delete().eq(cfg.pk, find(b.dataset.d)[cfg.pk]);
      if (error) return toast(error.message);
      toast("O'chirildi"); content();
    });
    $('#add').onclick = () => form(cfg, cur, null, data.length);
  }

  function form(cfg, cur, row, count) {
    const isNew = !row;
    const fields = cfg.fields.map(f => f.k === cfg.pk && !isNew ? { ...f, ro: true } : f);
    const vals = row || { position: count + 1, is_active: true, xp_reward: 20, type: 'choice', options: [] };
    openForm(isNew ? `Yangi ${cfg.one}` : `${cfg.one[0].toUpperCase() + cfg.one.slice(1)}ni tahrirlash`, fields, vals, async v => {
      if (cfg.table === 'exercises' && v.type === 'choice') {
        const correct = v.correct_answer.split('|').map(answer => answer.trim());
        if (v.options.length !== 4) { toast("Tanlash turidagi savolda aynan 4 ta javob varianti bo'lishi kerak."); return false; }
        if (!correct.some(answer => v.options.includes(answer))) { toast("To'g'ri javob variantlar ichida bo'lishi kerak."); return false; }
      }
      let res;
      if (isNew) res = await db.from(cfg.table).insert(cfg.parent ? { ...v, [cfg.parent]: cur.pid } : v);
      else res = await db.from(cfg.table).update(v).eq(cfg.pk, row[cfg.pk]);
      if (res.error) { toast(res.error.message.includes('duplicate') ? 'Bu kod allaqachon mavjud.' : res.error.message); return false; }
      toast('Saqlandi'); content(); return true;
    });
  }
})();