  // ======================================================================================================
  // Wiring and start-up
  // ======================================================================================================
  function step(d) { const ps = pages(), i = ps.findIndex((p) => p.id === curPage().id); const j = i + d; if (j >= 0 && j < ps.length) go(ps[j].id); }
  $('#btnBack').addEventListener('click', () => step(-1));
  $('#btnNext').addEventListener('click', () => step(1));
  $('#btnOpen').addEventListener('click', () => $('#openFile').click());
  $('#openFile').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); });
  $('#btnNew').addEventListener('click', async () => {
    if (hasContent() && !confirm('Start a new brief? The current brief is removed from this device. Download it first if you still need it.')) return;
    await resetAll(); seedFloors(true); renderPage(); toast('New brief started.');
  });
  $('#issueChip').addEventListener('click', issuePanel);
  $('#btnNav').addEventListener('click', () => { const open = !document.body.classList.contains('navopen'); document.body.classList.toggle('navopen', open); $('#btnNav').setAttribute('aria-expanded', String(open)); });
  const closeNav = () => { document.body.classList.remove('navopen'); $('#btnNav').setAttribute('aria-expanded', 'false'); };
  $('#railTree').addEventListener('click', (e) => { if (e.target.closest('.node')) closeNav(); });
  document.addEventListener('click', (e) => { if (document.body.classList.contains('navopen') && !e.target.closest('#rail') && !e.target.closest('#btnNav')) closeNav(); });
  window.addEventListener('scroll', hideTip, { passive: true });
  $('#rail').addEventListener('scroll', hideTip, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hideTip(); const p = $('#issuePanel'); if (!p.hidden) issuePanel(); } });
  window.__intake = {
    state: () => S, go, pages, set: (k, v) => setVal(k, v), issues: allIssues, issuesFor: (id) => issuesFor(pages().find((p) => p.id === id)),
    addRoom: (fid, type, name) => addRoom(fid, type, name).id, setRoom: (rid, k, v) => setRv(roomById(rid), k, v),
    detect: (fid, opt) => runDetection(floorById(fid), opt || {}), metres: (fid) => layoutMetres(floorById(fid)), createRooms: (fid) => createRoomsFromAreas(floorById(fid)),
    makeBrief, makeBriefMd: () => makeBriefMd(makeBrief()), handoff: () => makeHandoff(makeBrief()), prompt: () => makePrompt(makeBrief()),
    buildPackage, importFile, render: (o) => renderPage(o), version: APP_VERSION, config: CFG
  };
  (async () => {
    await DB.open();
    for (const f of S.files) { const rec = await DB.get(f.id); if (rec && rec.blob) { BLOBS.set(f.id, rec.blob); f.missing = false; } else f.missing = true; }
    if (!S.floors.length) seedFloors(true);
    renderPage();
    if (hasContent()) toast('Welcome back. Your answers are restored.');
    window.__intakeReady = true;
  })();
