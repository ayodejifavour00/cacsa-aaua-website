// Shared script — runs on every page
document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', isOpen);
    });
  }

  // Escape CMS text before putting it into HTML, so content can never inject markup or scripts.
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Only allow normal web links (blocks javascript: and similar).
  const safeUrl = (v) => { const s = String(v || '').trim(); return /^(https?:\/\/|\/)/i.test(s) ? s : ''; };

  const load = (file) => fetch(file).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const message = (el, text) => { el.innerHTML = `<p class="empty-note">${esc(text)}</p>`; };
  const failText = "We couldn't load this right now. Please refresh the page or try again later.";

  const gradientClasses = ['g1','g2','g3','g4','g5','g6'];

  const devoGrid = document.getElementById('devotionalsGrid');
  if (devoGrid) {
    load('content/devotionals.json').then(data => {
      const items = data.devotionals || [];
      if (!items.length) return message(devoGrid, 'New devotionals are coming soon.');
      devoGrid.innerHTML = items.map(d => `
        <div class="devo-card">
          <div class="devo-date">${esc(d.date)}</div>
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.body)}</p>
        </div>`).join('');
    }).catch(() => message(devoGrid, failText));
  }

  const sermonList = document.getElementById('sermonList');
  if (sermonList) {
    load('content/sermons.json').then(data => {
      const items = data.sermons || [];
      if (!items.length) return message(sermonList, 'Sermons are coming soon.');
      sermonList.innerHTML = items.map(s => {
        const link = safeUrl(s.telegram_link);
        const play = link
          ? `<a href="${esc(link)}" class="sermon-play" target="_blank" rel="noopener" aria-label="Listen to ${esc(s.title)} on Telegram">▶</a>`
          : `<div class="sermon-play is-disabled" title="Audio coming soon" aria-hidden="true">▶</div>`;
        return `
        <div class="sermon-row">
          ${play}
          <div><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p></div>
          <div class="sermon-right">
            ${s.tag ? `<div class="sermon-tag">${esc(s.tag)}</div>` : ''}
            ${link
              ? `<a href="${esc(link)}" class="telegram-btn" target="_blank" rel="noopener">✈ Listen on Telegram</a>`
              : `<span class="sermon-soon">Audio coming soon</span>`}
          </div>
        </div>`;
      }).join('');
    }).catch(() => message(sermonList, failText));
  }

  const eventsList = document.getElementById('eventsList');
  if (eventsList) {
    load('content/events.json').then(data => {
      const items = data.events || [];
      if (!items.length) return message(eventsList, 'No upcoming events right now — check back soon.');
      eventsList.innerHTML = items.map(e => {
        const day = String(e.day || '').trim();
        // Day names ("SUN", "THURS") use a smaller size than day numbers ("27") so they fit the badge.
        const dayCls = /^\d+$/.test(day) ? 'num' : 'num is-word';
        const mon = String(e.month || '').trim().slice(0, 3);
        return `
        <div class="event-row">
          <div class="event-date"><span class="${dayCls}">${esc(day.slice(0, 4))}</span><span class="mon">${esc(mon)}</span></div>
          <div><h3>${esc(e.title)}</h3><p>${esc(e.description)}</p></div>
          <div class="event-time">${esc(e.time)}</div>
        </div>`;
      }).join('');
    }).catch(() => message(eventsList, failText));
  }

  const galleryGrid = document.getElementById('galleryGrid');
  if (galleryGrid) {
    load('content/gallery.json').then(data => {
      const items = data.gallery || [];
      if (!items.length) return message(galleryGrid, 'Photos are coming soon.');
      galleryGrid.innerHTML = items.map((g, i) => {
        const img = safeUrl(g.image);
        if (img) {
          return `<figure class="photo"><img src="${esc(img)}" alt="${esc(g.caption || 'CACSA AAUA photo')}" loading="lazy">${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}</figure>`;
        }
        return `<div class="${gradientClasses[i % gradientClasses.length]}">${esc(g.caption)}</div>`;
      }).join('');
    }).catch(() => message(galleryGrid, failText));
  }

  // About content and service times (service times appear on both the home and About pages)
  const aboutBody = document.getElementById('aboutBody');
  if (aboutBody || document.getElementById('tSunday')) {
    load('content/about.json').then(data => {
      const a = data.about || {};
      if (aboutBody && a.body) aboutBody.textContent = a.body;
      const email = document.getElementById('aboutEmail');
      if (email && a.email) { email.textContent = a.email; email.href = 'mailto:' + a.email; }
      const addr = document.getElementById('aboutAddress');
      if (addr && a.address) addr.textContent = a.address;
      const map = { tSunday: a.sunday_worship, tSchool: a.sunday_school, tBible: a.bible_study, tPrayer: a.prayer_meeting };
      Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el && val) el.textContent = val;
      });
      fillBulletin(a);
    }).catch(() => fillBulletin({}));
  }

  function fillBulletin(a) {
    const bulletinTrack = document.getElementById('bulletinTrack');
    if (!bulletinTrack) return;
    const items = [
      'Verse of the day: <b>"I can do all things through Christ."</b> — Philippians 4:13',
      `<b>Sunday Service</b> · ${esc(a.sunday_worship || '9:00 AM')}`,
      `<b>Bible Study</b> · ${esc(a.bible_study || 'Thu · 5:30 PM')}`,
      'Fresh devotionals to start your day grounded',
      `<b>Prayer Meeting</b> · ${esc(a.prayer_meeting || 'Tue · 5:30 PM')}`
    ];
    const html = items.map(i => `<span class="bulletin-item">${i}</span>`).join('');
    bulletinTrack.innerHTML = html + html;
  }
});
