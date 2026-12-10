(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* 1. Salom so'zi 10 tilda almashib turadi */
  const gr = ['Salom','Hello','Привет','你好','Hola','Bonjour','안녕','こんにちは','Merhaba','مرحبا'], roll = $('#roll');
  let gi = 0;
  setInterval(() => {
    roll.classList.add('out');
    setTimeout(() => {
      roll.style.transition = 'none'; roll.classList.replace('out', 'pre');
      roll.textContent = gr[gi = (gi + 1) % gr.length]; roll.offsetWidth;
      roll.style.transition = ''; roll.classList.remove('pre');
    }, 320);
  }, 2400);

  /* 2. Scroll progress + nav yashirinishi */
  const bar = $('#progress'), nav = $('#nav');
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY, h = document.body.scrollHeight - innerHeight;
    bar.style.width = (y / h * 100) + '%';
    nav.classList.toggle('hide', y > lastY && y > 300);
    lastY = y;
  }, { passive: true });

  /* 3. Hero: sichqoncha ortidan yoruglik */
  const hero = $('#hero');
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--x', (e.clientX - r.left) + 'px');
    hero.style.setProperty('--y', (e.clientY - r.top) + 'px');
    hero.style.setProperty('--mx', (e.clientX - r.left) / r.width - .5);
    hero.style.setProperty('--my', (e.clientY - r.top) / r.height - .5);
  });

  /* 4. Magnit tugmalar */
  $$('.magnetic').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`;
    });
    b.addEventListener('pointerleave', () => b.style.transform = '');
  });

  /* 5. Scroll reveal + raqamlar sanog'i */
  const count = el => {
    const to = +el.dataset.count, t0 = performance.now();
    const tick = t => {
      const p = Math.min((t - t0) / 1600, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    const n = $('[data-count]', e.target);
    if (n) count(n);
    io.unobserve(e.target);
  }), { threshold: .2 });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * .08 + 's'; io.observe(el); });

  /* 6. Mini o'yin */
  const words = [
    { q: 'Apple', o: ['Olma', 'Nok', 'Uzum'], a: 0 },
    { q: 'Thank you', o: ['Xayr', 'Rahmat', 'Salom'], a: 1 },
    { q: 'Book', o: ['Qalam', 'Kitob', 'Stol'], a: 1 },
    { q: 'Water', o: ['Suv', 'Non', 'Choy'], a: 0 },
    { q: 'Friend', o: ['Dushman', 'Qo\'shni', 'Do\'st'], a: 2 },
    { q: 'Good morning', o: ['Xayrli tun', 'Xayrli tong', 'Xush kelibsiz'], a: 1 }
  ];
  let i = 0, xp = 0, streak = 0, busy = false;
  const card = $('#game'), react = c => { card.classList.remove('happy','sad'); void card.offsetWidth; card.classList.add(c); };
  card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); card.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 8 + 'deg'); card.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -8 + 'deg'); });
  card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  const wordEl = $('#word'), optsEl = $('#opts'), msg = $('#msg');
  const praise = ['Zo\'r!', 'Ajoyib!', 'Aynan shunday!', 'Davom eting!'];

  const render = () => {
    const w = words[i % words.length];
    wordEl.textContent = w.q;
    optsEl.innerHTML = '';
    w.o.forEach((t, k) => {
      const b = document.createElement('button');
      b.className = 'opt'; b.textContent = t;
      b.onclick = () => answer(b, k === w.a, w);
      optsEl.append(b);
    });
    busy = false;
  };

  const burst = el => {
    const r = el.getBoundingClientRect();
    for (let n = 0; n < 14; n++) {
      const d = document.createElement('i');
      d.className = 'bit'; d.style.background = ['#FFD234','#FF5FA2','#19D3A2','#46C8F5','#fff'][n % 5];
      d.style.left = r.left + r.width / 2 + 'px';
      d.style.top = r.top + r.height / 2 + 'px';
      document.body.append(d);
      const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 90;
      d.animate([{ transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * s}px,${Math.sin(a) * s}px) scale(0)`, opacity: 0 }],
        { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => d.remove();
    }
  };

  function answer(btn, ok, w) {
    if (busy) return;
    busy = true;
    $$('.opt', optsEl).forEach(b => b.disabled = true);
    if (ok) {
      btn.classList.add('ok'); burst(btn); react('happy');
      xp = Math.min(xp + 20, 100); streak++;
      msg.textContent = praise[streak % praise.length] + ' +20 XP';
      if (xp >= 100) { msg.textContent = 'Daraja tugadi! Lugat\'da bunday darajalar yuzlab.'; xp = 0; }
    } else {
      btn.classList.add('no'); streak = 0; react('sad');
      msg.textContent = `To'g'risi: ${w.o[w.a]}. Xato — o'rganishning bir qismi.`;
    }
    $('#streak').textContent = streak; $('#streak').parentNode.classList.remove('hop'); void $('#streak').offsetWidth; $('#streak').parentNode.classList.add('hop');
    $('#xpBar').style.width = xp + '%';
    $('#xpText').textContent = xp + ' XP';
    i++;
    setTimeout(render, 1300);
  }
  render();

  /* 7. Kirish / ro'yxatdan o'tish — akkaunt oynasi ochiladi */
  const dlg = $('#authDlg'), fr = $('#authFrame');
  $$('[data-go]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); if (!dlg.showModal) return location.href = a.href; fr.src = a.getAttribute('href'); dlg.showModal();
  }));
  $('#authX').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => fr.src = 'about:blank');

  /* 8. Forma */
  const form = $('#form'), fm = $('#formMsg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#email').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(v)) { fm.textContent = 'Email manzilni to\'g\'ri kiriting.'; return; }
    // Bu yerga backend so'rovini qo'shasiz (fetch)
    fm.textContent = 'Rahmat! Ishga tushganda birinchilardan bo\'lib xabar beramiz.';
    form.reset();
  });
})();
