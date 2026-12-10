(() => {
  const P = ['#FFD234', '#FF5FA2', '#19D3A2', '#46C8F5', '#8F7BFF'];
  window.lugatConfetti = () => {
    for (let n = 0; n < 70; n++) {
      const d = document.createElement('i');
      d.style.cssText = `position:fixed;left:50%;top:40%;width:${6 + Math.random() * 7}px;height:${10 + Math.random() * 8}px;background:${P[n % 5]};z-index:400;pointer-events:none;border-radius:2px`;
      document.body.append(d);
      const a = -Math.PI / 2 + (Math.random() - .5) * 1.8, s = 300 + Math.random() * 500, x = Math.cos(a) * s, y = Math.sin(a) * s;
      d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${x}px,${y}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: .45 },
        { transform: `translate(${x * 1.15}px,${y + 700}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 }],
        { duration: 1600 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => d.remove();
    }
  };
  // O'rganilayotgan tilga qarab aksent rang
  const code = document.querySelector('[data-f="langCode"]');
  const set = () => { if (code && code.textContent) document.documentElement.dataset.lang = code.textContent.toLowerCase(); };
  if (code) new MutationObserver(set).observe(code, { childList: true, characterData: true, subtree: true });
  set();
  // Dars tugaganda konfetti
  const pb = document.getElementById('pbody');
  if (pb) new MutationObserver(() => {
    const b = pb.querySelector('.done-box big');
    if (b && !b.dataset.c && b.textContent !== '✓') { b.dataset.c = 1; window.lugatConfetti(); }
  }).observe(pb, { childList: true });
})();
