// admin-tgads.js: Admin tab "Telegram ads". Lists each user's pending ad points per day, with Approve / Reject.
// Wired into app.js the same way as admin-review.js and admin-batch.js.
export function createAdminTgAds({ $, app, esc, pts, note, err, call }) {
  const html = () => `<h1>Telegram ads</h1>
    <p class="mute">Points users earned by watching ads in the Telegram app. They stay pending until you approve them. Compare with your Monetag Statistics first, and approve only what the ads really earned.</p>
    <div id="tgbox"><p class="mute">Loading…</p></div>`;

  async function load() {
    const box = $('#tgbox'); if (!box) return;
    try {
      const rows = (await call('adminListAdDays')()).rows.sort((a, b) => a.day < b.day ? 1 : a.day > b.day ? -1 : a.name.localeCompare(b.name));
      if (!rows.length) { box.innerHTML = note('No pending Telegram ad points.'); return; }
      const total = rows.reduce((s, r) => s + r.pending, 0);
      box.innerHTML = `<div class="grid kpis"><div class="card kpi"><div class="mute">Pending points</div><div class="kv">${pts(total)}</div></div>
        <div class="card kpi"><div class="mute">Users and days</div><div class="kv">${rows.length}</div></div></div>
        <p><button id="tgall" type="button">Approve all ${rows.length}</button></p>
        <div class="scroll"><table><tr><th>Day</th><th>User</th><th>Phone</th><th>Ads</th><th>Pending</th><th>Flags</th><th></th></tr>
        ${rows.map(r => `<tr><td class="nw">${esc(r.day)}</td><td>${esc(r.name)}</td><td>${esc(r.phone)}</td><td>${r.count}</td><td>${pts(r.pending)}</td>
          <td class="${r.status === 'active' ? '' : 'suspended'}">${esc([r.status !== 'active' ? r.status : '', ...r.flags].filter(Boolean).join(', '))}</td>
          <td class="nw"><button type="button" data-id="${esc(r.id)}" data-d="approve">Approve</button> <button type="button" class="bad" data-id="${esc(r.id)}" data-d="reject">Reject</button></td></tr>`).join('')}</table></div>`;

      box.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => {
        if (b.dataset.d === 'reject' && !confirm('Reject these points? They will be removed from the user.')) return;
        b.disabled = true;
        try { await call('adminReviewAdDay')({ id: b.dataset.id, decision: b.dataset.d }); load(); } catch (e) { b.disabled = false; alert(err(e)); }
      });
      const all = $('#tgall');
      if (all) all.onclick = async () => {
        if (!confirm(`Approve all ${rows.length} entries? Flagged or suspended accounts are listed above, so check them first.`)) return;
        all.disabled = true; let ok = 0, fail = 0;
        for (const r of rows) { try { await call('adminReviewAdDay')({ id: r.id, decision: 'approve' }); ok++; } catch (e) { fail++; } }
        alert(`Approved ${ok}${fail ? `, ${fail} skipped (suspended or your own account)` : ''}.`); load();
      };
    } catch (e) { box.innerHTML = note(err(e)); }
  }
  const bind = () => { load(); };
  return { html, bind };
}
