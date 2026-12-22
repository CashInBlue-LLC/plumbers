{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const store = { get(k) { try { return sessionStorage.getItem(k) } catch { return null } }, set(k, v) { try { sessionStorage.setItem(k, v) } catch {} } };
  const site = window.SITE || {};

  // Contact details appear only when config.js has them.
  const show = (key, href) => $$(`[data-c=${key}]`).forEach(a => { if (!site[key]) return; a.href = href; if (!a.dataset.keep) a.textContent = site[key]; (a.closest('[data-cwrap]') || a).hidden = false; });
  show('phone', 'tel:' + (site.phone || '').replace(/[^+\d]/g, ''));
  show('email', 'mailto:' + site.email);
  show('bookingUrl', site.bookingUrl);

  // Remember which service a visitor came from, so the audit form starts there.
  document.addEventListener('click', e => { const a = e.target.closest('a[data-need]'); if (a) { store.set('need', a.dataset.need); setNeed(); } });
  const need = $('#need');
  function setNeed() { const v = store.get('need'); if (need && v) need.value = v; }
  setNeed();

  // Home page: find the leak
  const pipe = $('.pipe');
  if (pipe) {
    const btns = $$('.fix', pipe), total = btns.length;
    const pick = b => {
      btns.forEach(x => x.classList.toggle('now', x === b));
      $$('.say [data-i]').forEach(d => d.hidden = d.dataset.i !== b.dataset.i);
    };
    btns.forEach(b => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on); b.textContent = on ? 'Fixed' : 'Fix';
      $(`.leak[data-i="${b.dataset.i}"]`, pipe).classList.toggle('ok', on);
      const n = btns.filter(x => x.getAttribute('aria-pressed') === 'true').length;
      $('#lvl').style.transform = `translateY(${84 - n / total * 84}px)`;
      $('#cnt').textContent = `${n} of ${total} fixed`;
      pick(b);
    }));
  }

  // Missed call estimate: calls x share who book x job value, 52 weeks over 12 months
  const calc = $('#calc');
  if (calc) {
    const num = id => Math.max(0, parseFloat($(id).value) || 0);
    const draw = () => { const m = num('#c-missed') * Math.min(num('#c-book'), 100) / 100 * num('#c-job') * 52 / 12; $('#c-out').textContent = '$' + Math.round(m).toLocaleString('en-US'); };
    calc.addEventListener('input', draw); draw();
  }

  // Audit form
  const form = $('#audit');
  if (form) {
    const fields = $$('input,select,textarea', form).filter(f => f.id !== 'need');
    fields.forEach(f => { const v = store.get('f-' + f.id); if (v) f.value = v; f.addEventListener('input', () => store.set('f-' + f.id, f.value)); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const out = $('#sent'), btn = $('button', form), other = [site.phone, site.email].filter(Boolean).join(' or ');
      if (!site.formEndpoint && site.email) {
        const text = $$('input,select', form).map(f => f.name + ': ' + (f.tagName === 'SELECT' ? f.selectedOptions[0].text : f.value)).join('\n');
        out.textContent = 'Your email app should open with your request filled in. Press Send there to finish. If it doesn’t open, contact ' + other + '.';
        location.href = 'mailto:' + site.email + '?subject=' + encodeURIComponent('Free audit request') + '&body=' + encodeURIComponent(text);
        return;
      }
      if (!site.formEndpoint) { out.textContent = 'This form isn’t connected yet, so nothing was sent.'; return; }
      btn.disabled = true; out.textContent = 'Sending…';
      try {
        const r = await fetch(site.formEndpoint, { method: 'POST', body: new URLSearchParams(new FormData(form)) });
        if (!r.ok) throw new Error(r.status);
        fields.forEach(f => store.set('f-' + f.id, ''));
        location.href = form.dataset.next;
      } catch { out.textContent = 'That didn’t go through. Please try again' + (other ? ', or contact ' + other : '') + '.'; btn.disabled = false; }
    });
  }
}
