(() => {
  const $ = (s, e = document) => e.querySelector(s);
  /* 1. 3D til halqasi (vaqt bo'yicha aylanadi, sichqoncha bilan egiladi) */
  const L = [['English','Hello'],['Русский','Привет'],['Deutsch','Hallo'],['한국어','안녕'],['日本語','こんにちは'],['Español','Hola'],['Français','Bonjour'],['中文','你好'],['Türkçe','Merhaba'],['العربية','مرحبا']];
  $('#ring').innerHTML = L.map(([n, g], i) => `<div class="rc" style="--a:${i * 36}deg;--h:${235 + i * 11};--h2:${275 + i * 11}"><b>${g}</b><span>${n}</span></div>`).join('');
  const sc = $('#scene');
  sc.addEventListener('pointermove', e => { const r = sc.getBoundingClientRect(); sc.style.setProperty('--ty', (((e.clientY - r.top) / r.height - .5) * -40).toFixed(1)); });
  /* 2. Hero'da suzuvchi 3D kublar (sichqoncha parallaksi) */
  const G = ['A', 'Я', 'あ', '字', 'ñ', '한'], hero = $('#hero');
  [['4%', '10%', 78, 38, 24], ['47%', '78%', 56, -30, 32], ['91%', '22%', 66, 55, 28]].forEach(([x, y, s, d, t]) => {
    const c = document.createElement('div'); c.className = 'cube'; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `--x:${x};--y:${y};--s:${s}px;--d:${d};--t:${t}s`;
    c.innerHTML = `<div class="cube-in">${G.map(g => `<i class="cf">${g}</i>`).join('')}</div>`;
    hero.append(c);
  });
  /* 3. Kartalar sichqoncha tomon 3D egiladi, yorug'lik izi bilan */
  document.querySelectorAll('.tile,.steps li,.stat').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(800px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(16px)`;
      el.style.setProperty('--gx', (x + .5) * 100 + '%'); el.style.setProperty('--gy', (y + .5) * 100 + '%');
    });
    el.addEventListener('pointerleave', () => el.style.transform = '');
  });
  /* 4. Skroll chuqurligi: sahifa aylantirilganda hero qatlamlari turli tezlikda siljiydi */
  const deep = [...document.querySelectorAll('.blob')];
  addEventListener('scroll', () => deep.forEach((b, i) => b.style.translate = `0 ${scrollY * (i ? -.12 : .2)}px`), { passive: true });
})();
