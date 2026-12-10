(async () => {
    const $ = s => document.querySelector(s);
    const $$ = s => [...document.querySelectorAll(s)];
    const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

    /* --- Kirish tekshiruvi --- */
    const { data: { session } } = await db.auth.getSession();
    if (!session) return location.replace('login.html');
    const uid = session.user.id;
    let p;
    const loadProfile = async () => { const r = await db.from('profiles').select('*').eq('id', uid).single(); return r.data; };
    p = await loadProfile();
    if (!p || p.is_blocked) { await db.auth.signOut(); alert(p ? 'Hisobingiz bloklangan.' : 'Profil topilmadi.'); return location.replace('login.html'); }
    $('#app').hidden = false;
    if (p.role === 'admin') $('#adminLink').hidden = false;

    /* --- Yordamchilar --- */
    const LANGS = { en: 'English', ru: 'Русский', de: 'Deutsch', ko: '한국어', ja: '日本語', es: 'Español', fr: 'Français', zh: '中文', tr: 'Türkçe', ar: 'العربية' };
    const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
    const fmtDate = d => { const x = new Date(d); return `${x.getDate()} ${MON[x.getMonth()]} ${x.getFullYear()}`; };
    const fmtActivity = d => d ? new Date(`${d}T00:00:00`).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' }) : "Hozircha faollik qayd etilmagan";
    const age = d => { const b = new Date(d), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
    const fmtPhone = s => `+${s.slice(0, 3)} ${s.slice(3, 5)} ${s.slice(5, 8)} ${s.slice(8, 10)} ${s.slice(10)}`;
    const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); };
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };

    const setAvatar = () => $$('[data-avatar]').forEach(el => {
        el.innerHTML = '';
        if (p.avatar_url) { const i = new Image(); i.alt = ''; i.src = p.avatar_url; el.append(i); }
        else el.textContent = (p.first_name[0] + p.last_name[0]).toUpperCase();
    });
    const fillText = extra => {
        const f = {
            name: `${p.first_name} ${p.last_name}`, phone: fmtPhone(p.phone), xp: p.xp, streak: p.streak,
            langName: LANGS[p.target_language] || p.target_language, langCode: p.target_language.toUpperCase(),
            birth: `${fmtDate(p.birth_date)} (${age(p.birth_date)} yosh)`, joined: fmtDate(p.created_at), ...extra
        };
        $$('[data-f]').forEach(el => { if (f[el.dataset.f] !== undefined) el.textContent = f[el.dataset.f]; });
        $$('[data-greeting]').forEach(el => { el.textContent = `Yaxshi keldingiz, ${p.first_name}!`; });
    };

    /* --- Menyu --- */
    const show = v => {
        $$('.view').forEach(el => el.hidden = el.id !== 'v-' + v);
        $$('.menu button[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
        scrollTo(0, 0);
    };
    $$('[data-view]').forEach(b => b.onclick = () => show(b.dataset.view));
    $('#logout').onclick = async () => { await db.auth.signOut(); location.href = 'index.html'; };

    /* --- Ma'lumotlarni bazadan olish va xaritani chizish --- */
    const ICON = {
        done: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>',
        cur: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
        lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>'
    };
    let first = true;

    async function load() {
        p = await loadProfile();
        const [u, pr, an] = await Promise.all([
            db.from('units').select('id,title,position').eq('language_code', p.target_language).eq('is_published', true).order('position'),
            db.from('user_progress').select('lesson_id').eq('user_id', uid),
            db.from('announcements').select('title,body,created_at').eq('is_active', true).order('created_at', { ascending: false }).limit(3)
        ]);
        const failed = [u, pr, an].find(result => result.error);
        if (failed) {
            $('#path').textContent = `Ma'lumotlarni yuklashda xatolik: ${failed.error.message}`;
            return;
        }
        const units = u.data || [];
        let lessons = [];
        if (units.length) {
            const l = await db.from('lessons').select('id,unit_id,title,xp_reward,position').in('unit_id', units.map(x => x.id)).eq('is_published', true).order('position');
            if (l.error) {
                $('#path').textContent = `Darslarni yuklashda xatolik: ${l.error.message}`;
                return;
            }
            lessons = l.data || [];
        }
        const doneSet = new Set((pr.data || []).map(x => x.lesson_id));
        const ordered = units.flatMap(un => lessons.filter(l => l.unit_id === un.id).map(l => ({ ...l, unit: un })));
        const curIdx = ordered.findIndex(l => !doneSet.has(l.id));
        const doneCount = ordered.filter(l => doneSet.has(l.id)).length;

        fillText({ lessons: doneSet.size });
        setAvatar();
        $('#activityDate').textContent = fmtActivity(p.last_active_date);
        $('#lessonSummary').textContent = `${doneCount} / ${ordered.length} dars yakunlangan`;
        $('#questList').innerHTML = `
          <article class="quest-card ${p.last_active_date === new Date().toISOString().slice(0, 10) ? 'complete' : ''}">
            <span class="quest-mark">${p.last_active_date === new Date().toISOString().slice(0, 10) ? '✓' : '01'}</span>
            <div><h2>Bugun o'quvga vaqt ajrating</h2><p>${p.last_active_date === new Date().toISOString().slice(0, 10) ? 'Bugungi faollik profilga qayd etilgan.' : "Keyingi darsni boshlang va o'rganish odatini davom ettiring."}</p></div>
            <b>${p.last_active_date === new Date().toISOString().slice(0, 10) ? 'Bajarildi' : 'Kunlik maqsad'}</b>
          </article>
          <article class="quest-card">
            <span class="quest-mark">02</span>
            <div><h2>Kurs bo'yicha oldinga yuring</h2><p>${doneCount} ta dars yakunlangan. ${ordered.length ? `${ordered.length - doneCount} ta dars yo'lda kutmoqda.` : "Hozircha kurs darslari mavjud emas."}</p></div>
            <b>${ordered.length ? `${Math.round(doneCount / ordered.length * 100)}%` : '—'}</b>
          </article>`;

        // darslar kartalari
        const path = $('#path'); path.innerHTML = '';
        if (!ordered.length) path.append(mk('div', 'empty', "Bu til uchun darslar hali qo'shilmagan. Tez orada paydo bo'ladi."));
        else {
            let g = 0;
            units.forEach((un, ui) => {
                const ls = ordered.filter(l => l.unit.id === un.id); if (!ls.length) return;
                const head = mk('div', 'unit'); head.append(mk('small', '', `${ui + 1}-bo'lim`), mk('h2', '', un.title));
                const grid = mk('div', 'lgrid');
                ls.forEach(l => {
                    const st = doneSet.has(l.id) ? 'done' : g === curIdx ? 'cur' : 'lock';
                    const c = mk('button', 'lcard ' + st); c.style.setProperty('--i', g);
                    c.append(mk('b', '', String(g + 1).padStart(2, '0')), mk('h3', '', l.title),
                        mk('span', '', st === 'done' ? '✓ Tugatilgan' : st === 'cur' ? 'Boshlash →' : '🔒 Qulflangan'), mk('em', '', `+${l.xp_reward} XP`));
                    c.onclick = () => st === 'lock' ? toast('Avval oldingi darsni yakunlang.') : play(l, st === 'done');
                    grid.append(c); g++;
                });
                path.append(head, grid);
            });
        }
        if (first && curIdx >= 0) { first = false; setTimeout(() => document.querySelector('.cur')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 900); }

        // o'ng panel
        $('#goalText').textContent = `${doneCount} / ${ordered.length} dars`;
        requestAnimationFrame(() => $('#goalBar').style.width = (ordered.length ? doneCount / ordered.length * 100 : 0) + '%');
        const ann = $('#ann'); ann.innerHTML = '';
        (an.data || []).forEach(a => { const e = mk('p'); e.append(mk('b', '', a.title), mk('span', '', a.body)); ann.append(e); });
        $('#annCard').hidden = !(an.data || []).length;

        // Ro'yxatdan o'tgandan keyin birinchi dars savollari darhol chiqadi (Duolingo kabi)
        if (new URLSearchParams(location.search).get('welcome')) {
            history.replaceState(null, '', location.pathname);
            if (curIdx >= 0) intro(ordered[curIdx]);
        }
    }

    /* --- Boshlash ekrani: salomlashuv + 3-2-1 --- */
    function intro(lesson) {
        const ov = $('#player'), body = $('#pbody');
        ov.hidden = false; document.body.style.overflow = 'hidden';
        $('#pfoot').innerHTML = ''; $('#pbar').style.width = '0'; $('#pcount').textContent = '';
        $('#pclose').onclick = () => { ov.hidden = true; document.body.style.overflow = ''; };
        body.innerHTML = '';
        const box = mk('div', 'intro'), go = mk('button', 'nxt big', 'Boshlaymiz');
        box.append(mk('span', 'qtag', 'Xush kelibsiz'), mk('h2', '', `Salom, ${p.first_name}!`),
            mk('p', '', `Birinchi mini-viktorina: «${lesson.title}». Savollar kartalar bo'lib chiqadi, javobni bosing.`), go);
        go.onclick = () => {
            box.innerHTML = ''; const c = mk('div', 'count', '3'); box.append(c); let n = 3;
            const t = setInterval(() => {
                if (ov.hidden) return clearInterval(t);
                if (--n <= 0) { clearInterval(t); play(lesson, false); }
                else { c.textContent = n; c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; }
            }, 800);
        };
        body.append(box); go.focus();
    }

    /* --- Dars o'ynash --- */
    async function play(lesson, replay) {
        const { data: ex, error } = await db.from('exercises').select('*').eq('lesson_id', lesson.id).order('position');
        if (error) return toast('Mashqlarni yuklashda xatolik: ' + error.message);
        if (!ex || !ex.length) return toast("Bu darsda hali mashq yo'q.");
        const ov = $('#player'), body = $('#pbody'), foot = $('#pfoot');
        ov.hidden = false; document.body.style.overflow = 'hidden';
        const queue = [...ex], total = ex.length; let solved = 0, mistakes = 0;
        const norm = s => String(s).toLowerCase().normalize('NFC').replace(/[.,!?;:'’"«»]/g, '').replace(/\s+/g, ' ').trim();
        const right = (e, v) => e.correct_answer.split('|').some(a => norm(a) === norm(v));
        const close = () => { ov.hidden = true; document.body.style.overflow = ''; document.onkeydown = null; };
        $('#pclose').onclick = () => { if (confirm('Darsni tark etasizmi? Natija saqlanmaydi.')) close(); };

        let card, locked = false;
        function verdict(e, ok) {
            locked = true;
            const fb = mk('div', 'fb ' + (ok ? 'ok' : 'bad')), t = mk('div');
            t.append(mk('b', '', ok ? 'Ajoyib! 🎯' : 'Deyarli!'));
            if (!ok) t.append(mk('p', '', "To'g'ri javob: " + e.correct_answer.split('|')[0]));
            if (e.explanation) t.append(mk('p', 'mutp', e.explanation));
            const n = mk('button', 'nxt', 'Keyingi →');
            n.onclick = () => { queue.shift(); if (ok) solved++; else { mistakes++; queue.push(e); } step(); };
            fb.append(t, n); card.append(fb); setTimeout(() => n.focus(), 100);
        }
        function step() {
            if (!queue.length) return finish();
            locked = false; const e = queue[0];
            $('#pbar').style.width = (solved / total * 100) + '%';
            $('#pcount').textContent = `${Math.min(solved + 1, total)} / ${total}`;
            body.innerHTML = ''; foot.innerHTML = ''; foot.className = 'pfoot';
            card = mk('div', 'qcard');
            card.append(mk('span', 'qtag', { choice: 'Tanlang', translate: 'Tarjima', fill: "To'ldiring" }[e.type] || 'Savol'), mk('h2', 'pq', e.question));
            if (e.type === 'choice' && e.options && e.options.length) {
                const grid = mk('div', 'agrid');
                const btns = shuffle([...e.options]).map((o, i) => {
                    const b = mk('button', 'ans'); b.dataset.v = o; b.append(mk('i', '', 'ABCDEF'[i] || i + 1), mk('span', '', o));
                    b.onclick = () => {
                        if (locked) return; const ok = right(e, o);
                        btns.forEach(x => { x.disabled = true; if (x === b) x.classList.add(ok ? 'ok' : 'no'); else if (!ok && right(e, x.dataset.v)) x.classList.add('ok'); });
                        verdict(e, ok);
                    };
                    grid.append(b); return b;
                });
                card.append(grid);
                document.onkeydown = ev => { const k = 'abcdef'.indexOf(ev.key.toLowerCase()); const i = k >= 0 ? k : (/^[1-6]$/.test(ev.key) ? +ev.key - 1 : -1); if (!locked && btns[i]) btns[i].click(); };
            } else {
                document.onkeydown = null;
                const inp = mk('input', 'pin'); inp.placeholder = 'Javobingizni yozing...'; inp.autocomplete = 'off';
                const go = mk('button', 'nxt', 'Yuborish');
                const send = () => { if (locked || !inp.value.trim()) return; inp.disabled = true; go.remove(); verdict(e, right(e, inp.value)); };
                go.onclick = send; inp.onkeydown = ev => { if (ev.key === 'Enter') send(); };
                card.append(inp, go); setTimeout(() => inp.focus(), 50);
            }
            body.append(card);
        }

        async function finish() {
            $('#pbar').style.width = '100%'; foot.className = 'pfoot'; foot.innerHTML = '';
            body.innerHTML = ''; body.append(mk('h2', 'pq', 'Natija saqlanmoqda...'));
            const before = p.xp;
            const { data, error } = await db.rpc('complete_lesson', { p_lesson_id: lesson.id });
            body.innerHTML = '';
            const box = mk('div', 'done-box');
            if (error) { box.append(mk('h2', '', 'Xatolik'), mk('p', 'pl', error.message)); }
            else {
                const gained = data.xp - before;
                box.append(mk('h2', '', 'Dars tugadi!'), mk('big', '', gained > 0 ? `+${gained} XP` : '✓'),
                    mk('p', 'pl', gained > 0 ? `Xatolar: ${mistakes}. Seriya: ${data.streak} kun.` : `Bu darsni avval tugatgansiz, takrorlash uchun XP berilmaydi. Xatolar: ${mistakes}.`));
            }
            const b = mk('button', 'pbtn', 'Davom etish'); b.onclick = async () => { close(); await load(); };
            foot.append(b); body.append(box); b.focus();
        }
        step();
    }

    /* --- Avatar yuklash --- */
    $('#file').addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return toast('Faqat JPG, PNG yoki WebP rasm yuklang.');
        if (f.size > 2 * 1024 * 1024) return toast("Rasm hajmi 2 MB dan kichik bo'lsin.");
        toast('Yuklanmoqda...');
        const path = `${uid}/avatar`;
        const up = await db.storage.from('avatars').upload(path, f, { upsert: true, contentType: f.type, cacheControl: '3600' });
        if (up.error) return toast('Yuklashda xatolik: ' + up.error.message);
        const url = db.storage.from('avatars').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
        const { error } = await db.from('profiles').update({ avatar_url: url }).eq('id', uid);
        if (error) return toast('Saqlashda xatolik: ' + error.message);
        p.avatar_url = url; setAvatar(); toast('Rasm yangilandi.');
    });

    await load();
})();