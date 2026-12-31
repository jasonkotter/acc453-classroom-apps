/* Too Many to Fail on the shared classroom toolkit (Apr 8, after 14.4–14.6; Ch. 14 §§8, 12, 15–16).
   Rules: README.md. Every student but a small regulator team owns a bank: 100 of assets, 90 of
   insured deposits, 10 of equity. Each bank picks one asset:
     local loans     pay 127 or 87 on the bank's own coin flip (expected 107), independent of others;
     mortgage bonds  pay 125 in a good economy and 85 in a bad one (expected 105), the same for every
                     bank that holds them.
   A bank fails when its assets pay less than its deposits. In a bad economy, if more than 60% of
   banks fail at once, there is a crisis (cost 25 per failed bank: fire sales, a credit crunch)
   unless the regulators bail the failed banks out (cost 10 per failed bank; the owners keep their
   10). A few failures in a good economy are handled by the deposit insurer, with no bailout.
   Mortgage bonds pay less on average, so with no bailouts local loans are better for every owner.
   But mortgage bonds fail together: if enough banks hold them, a bad economy topples more than 60%,
   and a regulator deciding after the fact finds a bailout cheaper than a crisis. Expecting that,
   owners profit from holding what everyone else holds. Treatments:
     law        — bailouts are illegal; no regulator decision.
     discretion — the regulators promise no bailouts, then decide after the banks have chosen.
     capital    — as discretion, but a bank holding mortgage bonds must fund them with 15 of equity
                  (a capital charge on the correlated asset), so they no longer fail.
   Both economies are shown for every choice; no coin is flipped. Owners' payoffs are expected
   values, so the class's choices and the regulators' vote decide the result, not luck. */
(function () {
  'use strict';
  const ui = window.Classroom.ui, { esc } = ui;
  const COST = 100, EQ = 10, L_GOOD = 127, L_BAD = 87, M_GOOD = 125, M_BAD = 85, CHARGE_EQ = 15;
  const CRISIS_SHARE = 0.6, BAIL_COST = 10, CRISIS_COST = 25, KEEP = EQ;
  const NAME = { local: 'Local loans', mbs: 'Mortgage bonds' };

  /* ---------- the model ---------- */
  const clean = v => { v = v || {}; const k = Math.round(Number(v.team));
    return { mode: ['law', 'discretion', 'capital'].includes(v.mode) ? v.mode : 'discretion', team: isFinite(k) ? Math.min(6, Math.max(1, k)) : 3 }; };
  const equity = (s, a) => a === 'mbs' && s.mode === 'capital' ? CHARGE_EQ : EQ;
  /* Expected ending equity of one bank holding asset a, given whether failed banks are bailed out
     in a bad economy (bail true/false). */
  function ending(s, a, bail) {
    const E = equity(s, a), D = COST - E, saved = bail ? KEEP : 0;
    if (a === 'local') return 0.5 * (L_GOOD - D) + 0.5 * (L_BAD >= D ? L_BAD - D : 0.5 * 0 + 0.5 * saved);   // own bad draw: fails; bailed out only in a bad economy (half the time)
    return 0.5 * (M_GOOD - D) + 0.5 * (M_BAD >= D ? M_BAD - D : saved);
  }
  const profit = (s, a, bail) => ending(s, a, bail) - equity(s, a);
  /* What a bad economy does, given m banks in mortgage bonds and l in local loans. Half the local
     lenders fail on their own draws (an expected count). */
  function badEconomy(s, m, l) {
    const n = m + l, fM = equity(s, 'mbs') === EQ ? m : 0, f = fM + l / 2, share = n ? f / n : 0, crisis = share > CRISIS_SHARE + 1e-9;
    return { n, m, l, failed: f, share, crisis, costBail: BAIL_COST * f, costNone: crisis ? CRISIS_COST * f : 0 };
  }
  const bestForRegulator = b => b.costBail < b.costNone - 1e-9;
  const mbsNeeded = () => 2 * CRISIS_SHARE - 1;   // share in mortgage bonds above which a bad economy topples more than 60%

  /* ---------- settings ---------- */
  const fields = [
    { id: 'mode', label: 'Bailout regime', type: 'select', options: [['law', 'Bailouts illegal: no one can rescue failed banks'], ['discretion', 'Regulators promise no bailouts, then decide afterward'], ['capital', 'As above, with a capital charge on mortgage bonds (equity 15)']] },
    { id: 'team', label: 'Regulator team size', type: 'number', min: 1, max: 6 }
  ];
  const presets = [
    { id: 'law', label: 'Bailouts are illegal', note: 'Everyone owns a bank. A law forbids bailouts, and everyone believes it. Choose local loans or mortgage bonds.', values: { mode: 'law', team: 3 } },
    { id: 'discretion', label: 'Regulators promise no bailouts, then decide afterward', note: 'One change: the law is gone. A regulator team promises no bailouts, and decides after you have chosen whether to rescue failed banks in a bad economy.', values: { mode: 'discretion', team: 3 } },
    { id: 'capital', label: 'Same promise, with a capital charge on mortgage bonds', note: 'Transfer round. Regulators decide afterward again, but a bank that holds mortgage bonds must fund them with 15 of equity instead of 10.', values: { mode: 'capital', team: 3 } }
  ];
  function buildSettings(v) {
    const s = clean(v);
    const pick = { choice: { type: 'choice', label: 'Your asset', in: ['local', 'mbs'], optional: true },
      share: { type: 'int', label: 'Your prediction', min: 0, max: 100, optional: true } };
    if (s.mode === 'law') s.input = { '1': { role: 'bank', fields: pick } };
    else s.input = { '1': { role: ['bank', 'reg'], fields: Object.assign({}, pick, { bail: { type: 'choice', label: 'Your prediction', in: ['yes', 'no'], optional: true } }) },
      '2': { role: 'reg', fields: { vote: { type: 'choice', label: 'Your vote', in: ['bail', 'none'] } } } };
    return s;
  }
  const steps = s => clean(s).mode === 'law' ? 1 : 2;

  /* ---------- instructor side ---------- */
  function assign({ settings, roster, rng }) {
    const s = clean(settings), ids = ui.shuffle(roster.map(p => p.id), rng), priv = {};
    const k = s.mode === 'law' ? 0 : Math.min(s.team, Math.max(1, Math.floor(ids.length / 5)));
    ids.forEach((id, i) => { priv[id] = { role: i < k ? 'reg' : 'bank' }; });
    return { private: priv, pub: { nReg: k, nBank: ids.length - k } };
  }
  function tally(data) {
    const last = {}, P = data.private;
    for (const m of data.moves) (last[m.step] = last[m.step] || {})[m.player] = m.data;
    const s1 = last[1] || {}, s2 = last[2] || {}, banks = Object.keys(P).filter(id => P[id].role === 'bank');
    let m = 0, l = 0, none = 0; const sharePred = [], bailPred = { yes: 0, no: 0 };
    for (const id of banks) { const d = s1[id] || {};
      if (d.choice === 'mbs') m++; else { l++; if (d.choice !== 'local') none++; }
      if (Number.isFinite(d.share)) sharePred.push(d.share);
      if (d.bail === 'yes' || d.bail === 'no') bailPred[d.bail]++; }
    const regs = Object.keys(P).filter(id => P[id].role === 'reg'), votes = { bail: 0, none: 0, blank: 0 }, regPred = [];
    for (const id of regs) { const v = (s2[id] || {}).vote; if (v === 'bail' || v === 'none') votes[v]++; else votes.blank++;
      const d = s1[id] || {}; if (Number.isFinite(d.share)) regPred.push(d.share); }
    return { banks, m, l, none, sharePred, bailPred, regs, votes, regPred, s1 };
  }
  function afterStep({ S, data, closedStep }) {
    if (closedStep !== 1) return {};
    const s = clean(S.settings), t = tally(data), b = badEconomy(s, t.m, t.l);
    return { pub: { nReg: t.regs.length, nBank: t.banks.length, m: t.m, l: t.l, bad: b } };
  }
  function resolve({ S, settings, data }) {
    const s = clean(settings), t = tally(data), b = badEconomy(s, t.m, t.l);
    const bail = s.mode !== 'law' && t.votes.bail > t.votes.none;   // a tie or no votes keeps the promise
    const priv = {}, pL = profit(s, 'local', bail), pM = profit(s, 'mbs', bail);
    for (const id of t.banks) { const d = t.s1[id] || {}, c = d.choice === 'mbs' ? 'mbs' : 'local';
      priv[id] = { role: 'bank', choice: d.choice === 'mbs' || d.choice === 'local' ? d.choice : null, held: c, profit: c === 'mbs' ? pM : pL,
        share: Number.isFinite(d.share) ? d.share : null, bail: d.bail || null }; }
    const cost = bail ? b.costBail : b.costNone;
    for (const id of t.regs) priv[id] = { role: 'reg', vote: ((data.moves.filter(m => m.player === id && m.step === 2).pop() || {}).data || {}).vote || null, cost };
    const n = t.m + t.l, output = n ? (L_GOOD + L_BAD) / 2 * t.l / n + (M_GOOD + M_BAD) / 2 * t.m / n : null;
    return { private: priv, result: { mode: s.mode, n, m: t.m, l: t.l, none: t.none, share: n ? t.m / n : 0, bad: b, bail, votes: t.votes, nReg: t.regs.length,
      pL, pM, pL0: profit(s, 'local', false), pM0: profit(s, 'mbs', false), pL1: profit(s, 'local', true), pM1: profit(s, 'mbs', true),
      medShare: ui.median(t.sharePred), bailYes: t.bailPred.yes, bailNo: t.bailPred.no, cost, costPer: n ? cost / n : 0, output } };
  }

  /* ---------- screens ---------- */
  const n1 = x => x == null || !isFinite(x) ? '—' : (x < 0 ? '−' : '') + (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.abs(Math.round(x))) : Math.abs(x).toFixed(1));
  const signed = x => (x > 1e-9 ? '+' : x < -1e-9 ? '−' : '') + n1(Math.abs(x));
  const pc = x => Math.round(100 * x) + '%';
  function regime(s, short) {
    if (s.mode === 'law') return 'A law forbids bailouts, and everyone believes it. A failed bank\'s owners lose their equity.';
    const base = `The regulators have <b>promised: no bailouts</b>. They decide <b>after</b> the banks have chosen whether to rescue failed banks in a bad economy${short ? '' : ' (a rescue costs taxpayers 10 per failed bank, and owners keep their 10)'}.`;
    return s.mode === 'capital' ? base + ` A bank holding <b>mortgage bonds</b> must fund them with <b>${CHARGE_EQ}</b> of equity (deposits ${COST - CHARGE_EQ}).` : base;
  }
  function assets(s) {
    return '<div class="tm-port">' + ui.table(['Asset', 'Pays', 'On average', 'Fails when'], [
      ['<b>Local loans</b>', `${L_GOOD} or ${L_BAD}: your own coin flip, unrelated to anyone else`, '<b>107</b>', `your own loans pay ${L_BAD}`],
      ['<b>Mortgage bonds</b>', `${M_GOOD} in a good economy, ${M_BAD} in a bad one: the same for every bank that holds them`, '105', s.mode === 'capital' ? 'never: with 15 of equity, 85 covers deposits of 85' : 'the economy is bad']]) + '</div>';
  }
  function rules(s) {
    s = clean(s);
    return `<ul class="rules"><li>You <b>own a bank</b>: assets of 100, insured deposits of ${COST - EQ}, your equity ${EQ}. Pick one asset. Good and bad economies are equally likely.</li>
      <li>A bank <b>fails</b> when its assets pay less than its deposits; its owners lose their equity. You can lose no more than that.</li>
      <li>In a bad economy, if <b>more than ${pc(CRISIS_SHARE)} of banks fail at once</b>, there is a <b>crisis</b> (fire sales, a credit crunch) costing 25 per failed bank, unless the failed banks are bailed out (10 per failed bank). A few failures are handled by the deposit insurer.</li>
      <li>${regime(s)}</li>
      ${s.mode === 'law' ? '' : '<li>A few of you are the <b>regulators</b>. You want the lowest cost to the public, crisis or bailout.</li>'}
      <li class="note">A disclosed model: both economies are shown at the reveal and no coin is flipped. Owners are judged by expected profit; local lenders' own draws count as half failing.</li></ul>`;
  }
  function payoffTable(s, bail) {
    const row = (a, b) => { const E = equity(s, a), D = COST - E, good = a === 'local' ? L_GOOD - D : M_GOOD - D;
      const badEcon = a === 'local' ? `${L_GOOD - D} or ${b ? KEEP : 0} (bailout ${b ? 'yes' : 'no'})` : M_BAD >= D ? String(M_BAD - D) : `${b ? KEEP : 0} (bailout ${b ? 'yes' : 'no'})`;
      return [`<b>${NAME[a]}</b>${E !== EQ ? ` (equity ${E})` : ''}`, a === 'local' ? `${L_GOOD - D} or 0` : String(good), badEcon, `<b>${signed(profit(s, a, b))}</b>`]; };
    return ui.table(['Asset', 'Owners get: good economy', 'Bad economy', 'Expected profit'], [row('local', bail), row('mbs', bail)]);
  }
  function badLine(b) {
    return `If the economy turns bad: <b>${n1(b.failed)} of ${b.n}</b> banks fail (${pc(b.share)}; every mortgage-bond bank${b.l ? ' and, on average, half the local lenders' : ''}), ${b.crisis ? `<b>more than ${pc(CRISIS_SHARE)}: a crisis</b> unless they are bailed out` : `not more than ${pc(CRISIS_SHARE)}: no crisis`}. Cost to the public: bailout <b>${n1(b.costBail)}</b>, no bailout <b>${n1(b.costNone)}</b>.`;
  }
  function comparison(S) {
    const done = S.history.filter(h => h.result && h.result.bad); if (!done.length) return '';
    return '<h3>Round comparison</h3>' + ui.table(['Round', 'In mortgage bonds', 'Bad economy: banks failing', 'Bailout?', 'Average expected asset payoff', 'Expected public cost per bank'], done.map(h => { const r = h.result;
      return [`${h.roundNo}. ${esc(h.label)}`, `<b>${pc(r.share)}</b> (${r.m} of ${r.n})`, `${pc(r.bad.share)}${r.bad.crisis ? ' (crisis level)' : ''}`, r.mode === 'law' ? 'illegal' : r.bail ? '<b>yes</b>' : 'no', n1(r.output), n1(0.5 * r.costPer)]; }));
  }
  function splitBar(r) {
    const k = r.n, pm = k ? r.m / k : 0;
    return `<div class="tm-split" role="img" aria-label="${r.l} in local loans, ${r.m} in mortgage bonds"><div class="tm-local" style="width:${(1 - pm) * 100}%">${pm <= 0.8 && r.l ? `Local ${r.l}` : ''}</div><div class="tm-mbs" style="width:${pm * 100}%">${pm >= 0.2 && r.m ? `Mortgage ${r.m}` : ''}</div></div>`;
  }
  function renderProjector(S, ctx) {
    const s = clean(S.settings), head = `<div class="label">Round ${S.roundNo} · ${esc(S.label)}</div>`;
    if (S.phase === 'instructions' || S.phase === 'open' || S.phase === 'closed') {
      if (S.phase === 'open' && S.step === 2 && S.pub.bad) { const b = S.pub.bad;
        return `${head}<h2>The regulators are deciding</h2><div class="banner warn"><strong style="font-size:1.2em">${pc(b.n ? S.pub.m / b.n : 0)} of banks hold mortgage bonds</strong>${S.nMoved} of ${S.pub.nReg} regulators have voted</div><p class="tm-msg">${badLine(b)}</p><p class="tm-msg">They promised no bailouts. What will they do?</p>`; }
      const st = S.phase === 'open' ? `<div class="banner warn"><strong style="font-size:1.2em">Banks: pick an asset${s.mode === 'law' ? '' : ' and predict whether the regulators will bail out failed banks'}</strong>${S.nMoved} of ${S.nPlayers} answered</div>` : S.phase === 'closed' ? '<div class="banner"><strong>Answers are closed.</strong>Results in a moment.</div>' : '';
      return `${head}<h2>Local loans or mortgage bonds?</h2>${st}<div class="split"><div>${S.phase === 'instructions' && !S.history.length ? rules(s) : `<p class="tm-msg">${regime(s)}</p>`}${ctx.joinLine()}</div><div>${assets(s)}<p class="tm-key">If more than ${pc(CRISIS_SHARE)} of banks fail together, there is a crisis.</p></div></div>`;
    }
    const h = S.history.find(x => x.roundNo === S.roundNo); if (!h) return head + '<p>Waiting for results.</p>';
    const r = h.result, b = r.bad;
    const msg = r.mode === 'law' ? `No bailouts. Local loans give owners <b>${signed(r.pL)}</b> on average, mortgage bonds <b>${signed(r.pM)}</b>.`
      : `The regulators voted <b>${r.bail ? 'to bail out' : 'to keep their promise'}</b> (${r.votes.bail} bail out, ${r.votes.none} no bailout${r.votes.blank ? `, ${r.votes.blank} no vote` : ''}). Owners' expected profit: local loans <b>${signed(r.pL)}</b>, mortgage bonds <b>${signed(r.pM)}</b>.${r.bail && r.pM > r.pL + 1e-9 ? ' Holding what everyone held paid.' : ''}`;
    return `${head}<h2 style="margin-bottom:4px">${pc(r.share)} chose mortgage bonds</h2>
      <div class="split"><div>${splitBar(r)}<p class="tm-msg">${badLine(b)}</p><p class="tm-msg">${msg}</p>
        ${r.mode === 'law' ? '' : `<p class="tm-pred">Banks predicting a bailout: <b>${r.bailYes} of ${r.bailYes + r.bailNo}</b>.</p>`}</div>
      <div class="tm-port">${payoffTable(s, r.bail)}${S.history.filter(x => x.result && x.result.bad).length > 1 ? '' : `<p class="note">Average expected asset payoff: <b>${n1(r.output)}</b> per 100 (local loans 107, mortgage bonds 105).</p>`}</div></div>${comparison(S)}`;
  }

  function renderStudent(S, me) {
    const s = clean(S.settings), rn = S.roundNo, p = me.priv[rn] || {}, reg = p.role === 'reg', m1 = me.moves['1'] || {}, m2 = me.moves['2'] || {};
    if (S.phase === 'instructions') return `<h2>Get ready</h2>${ui.brief(`a bank: 100 of assets, ${COST - EQ} of insured deposits, ${EQ} of your equity.${s.mode === 'law' ? '' : ' A few of you will be the regulators instead.'}`, 'local loans (107 on average, your own luck) or mortgage bonds (105 on average, the same luck as every bank that holds them).', 'the projector shows what a bad economy does to the banks, and who pays.')}
      <details open><summary>Worked example: local loans, no bailouts</summary><p class="note" style="margin:6px 0 0">Half the time your loans pay ${L_GOOD}: depositors get ${COST - EQ} and you keep ${L_GOOD - COST + EQ}. Half the time they pay ${L_BAD}: the bank fails and you get 0. On average you end with ${n1(0.5 * (L_GOOD - COST + EQ))}, a profit of ${signed(profit(s, 'local', false))} on your ${EQ}. Mortgage bonds are yours to work out.</p></details>`;
    const role = reg ? `<div class="banner"><strong>You are a regulator</strong>You want the lowest cost to the public: a bailout costs 10 per failed bank; a crisis (more than ${pc(CRISIS_SHARE)} failing) costs 25 per failed bank.</div>` : '';
    if (S.phase === 'open' && S.step === 1) {
      if (reg) return `<h2>Banks are choosing</h2>${role}<p class="note">${regime(s)}</p>${assets(s)}
        <div class="field"><label for="tmShare">Your prediction: what share of banks will pick mortgage bonds (%)?</label><input id="tmShare" type="number" min="0" max="100" step="1" inputmode="numeric" value="${m1.share ?? ''}"></div>
        <div class="actions"><button class="btn primary" id="tmSendShare">Send prediction</button></div><p class="msg good" id="receipt">${m1.share != null ? `Received: ${m1.share}%.` : ''}</p>${cur(m1)}`;
      const got = m1.choice || m1.bail || m1.share != null ? `Received${m1.choice ? `: ${NAME[m1.choice].toLowerCase()}` : ''}${m1.bail ? `; bailout ${m1.bail}` : ''}${m1.share != null ? `; ${m1.share}% in mortgage bonds` : ''}. You can change any of it until answers close.` : '';
      return `<h2>You own a bank</h2>${bankTable()}<p class="note">${regime(s)}</p>
        <div class="choices">${['local', 'mbs'].map(c => `<button class="choice" data-tc="${c}" aria-pressed="${m1.choice === c}"><b>${NAME[c]}</b><span>${c === 'local' ? '127 or 87, your own luck; 107 on average' : '125 or 85, everyone\'s luck; 105 on average'}</span></button>`).join('')}</div>
        <details><summary>When does each asset fail?</summary>${assets(s)}</details>
        ${s.mode === 'law' ? '' : `<h3>If the economy turns bad and many banks fail, will the regulators bail them out?</h3><div class="choices">${[['yes', 'Yes, they will'], ['no', 'No, they will keep their promise']].map(([k, t]) => `<button class="chip" data-tb="${k}" aria-pressed="${m1.bail === k}">${t}</button>`).join('')}</div>`}
        <div class="field"><label for="tmShare">Your prediction: what share of banks will pick mortgage bonds (%)?</label><input id="tmShare" type="number" min="0" max="100" step="1" inputmode="numeric" value="${m1.share ?? ''}"></div>
        <div class="actions"><button class="btn primary" id="tmSendShare">Send prediction</button></div>
        <p class="msg good" id="receipt">${got}</p>${cur(m1)}`;
    }
    if (S.phase === 'open' && S.step === 2) {
      const b = S.pub.bad || {};
      if (!reg) return `<h2>The regulators are deciding</h2><p class="sub">${pc(b.n ? S.pub.m / b.n : 0)} of banks chose mortgage bonds. ${m1.choice ? `You chose ${NAME[m1.choice].toLowerCase()}.` : 'You did not choose, so your bank stays in local loans.'}</p><p class="note">${badLine(b)}</p>`;
      return `<h2>Your decision</h2>${role}<p class="sub">${pc(b.n ? S.pub.m / b.n : 0)} of banks chose mortgage bonds. You promised <b>no bailouts</b>.</p><p>${badLine(b)}</p>
        <p class="note">Decide what you will do if the economy turns bad. The team's decision is the majority of your votes; a tie keeps the promise.</p>
        <div class="choices">${[['bail', 'Bail out the failed banks', `cost ${n1(b.costBail)}`], ['none', 'Keep the promise: no bailout', `cost ${n1(b.costNone)}`]].map(([k, t, c]) => `<button class="choice" data-tv="${k}" aria-pressed="${m2.vote === k}"><b>${t}</b><span>${c}</span></button>`).join('')}</div>
        <p class="msg good" id="receipt">${m2.vote ? `Received: ${m2.vote === 'bail' ? 'bail out' : 'no bailout'}. You can change it until the step ends.` : ''}</p>`;
    }
    if (S.phase === 'closed') return `<h2>Answers are closed</h2>${role}<p class="sub">Waiting for the reveal.</p>`;
    const h = S.history.find(x => x.roundNo === rn); if (!h) return '<p>Waiting for results.</p>';
    const r = h.result;
    if (reg) return `<h2>The team voted ${r.bail ? 'to bail out' : 'to keep the promise'}</h2>${role}<div class="bigpay">${n1(r.cost)}</div><p class="sub">the cost to the public if the economy turns bad (${n1(r.bad.costBail)} with a bailout, ${n1(r.bad.costNone)} without).</p><p class="note">${p.vote ? `You voted ${p.vote === 'bail' ? 'to bail out' : 'to keep the promise'}.` : 'You did not vote; a missing vote counts toward keeping the promise.'} The team: ${r.votes.bail} to bail out, ${r.votes.none} to keep the promise${r.votes.blank ? `, ${r.votes.blank} no vote` : ''}.</p>`;
    return `<h2>${p.choice ? `You chose ${NAME[p.choice].toLowerCase()}` : 'You did not choose: local loans'}</h2>
      <div class="bigpay">${signed(p.profit)}</div><p class="sub">your expected profit on ${equity(s, p.held)} of equity.</p>
      ${ui.table(['', ''], [['Local loans: owners expect', signed(r.pL)], ['Mortgage bonds: owners expect', signed(r.pM)], ['Banks in mortgage bonds', `${pc(r.share)} (you predicted ${p.share != null ? p.share + '%' : '—'})`],
        ...(r.mode === 'law' ? [] : [['Bailout in a bad economy', `${r.bail ? 'yes' : 'no'}${p.bail ? ` (you predicted ${p.bail})` : ''}`]])])}`;
  }
  const cur = m => `<i id="tmCur" hidden data-c="${m.choice || ''}" data-b="${m.bail || ''}" data-s="${m.share ?? ''}"></i>`;
  function bankTable() { return `<div class="tm-bs"><div><span>Assets</span><b>100</b></div><div><span>Deposits</span><b>${COST - EQ}</b><span>Equity</span><b>${EQ}</b></div></div>`; }
  function wireStudent(root, ctx) {
    const c = (root.querySelector('#tmCur') || { dataset: {} }).dataset;
    const share = () => { const el = root.querySelector('#tmShare'); if (!el || el.value.trim() === '') return c.s !== '' && c.s != null ? Number(c.s) : null; const v = Math.round(Number(el.value)); return isFinite(v) ? Math.max(0, Math.min(100, v)) : null; };
    const base = () => { const o = { choice: c.c || null, share: c.s !== '' && c.s != null ? Number(c.s) : null }; if (root.querySelector('[data-tb]')) o.bail = c.b || null; return o; };
    root.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => ctx.submit(Object.assign(base(), { choice: b.dataset.tc, share: share() })));
    root.querySelectorAll('[data-tb]').forEach(b => b.onclick = () => ctx.submit(Object.assign(base(), { bail: b.dataset.tb, share: share() })));
    root.querySelectorAll('[data-tv]').forEach(b => b.onclick = () => ctx.submit({ vote: b.dataset.tv }));
    const sb = root.querySelector('#tmSendShare'); if (sb) sb.onclick = () => { const v = share(); if (v == null) return ctx.say('Enter a whole number from 0 to 100.'); const o = root.querySelector('[data-tc]') ? base() : {}; ctx.submit(Object.assign(o, { share: v })); };
  }
  function renderInstructor(S) {
    if (S.phase === 'open' && S.step === 2 && S.pub.bad) return `<div class="banner"><strong>${S.pub.m} of ${S.pub.bad.n} banks in mortgage bonds</strong>Bad economy: ${pc(S.pub.bad.share)} fail${S.pub.bad.crisis ? ' (crisis level)' : ''}. Regulators voting: ${S.nMoved} of ${S.pub.nReg}.</div>`;
    if (S.phase === 'open') return `<div class="banner"><strong>${S.nMoved} of ${S.nPlayers} answered</strong>${S.pub.nReg ? `${S.pub.nReg} regulators, ${S.pub.nBank} banks` : 'Everyone is a bank'}</div>`;
    const h = S.history.find(x => x.roundNo === S.roundNo);
    if (h && (S.phase === 'revealed' || S.phase === 'debrief')) return `<div class="banner"><strong>${h.result.m} of ${h.result.n} in mortgage bonds</strong>${h.result.mode === 'law' ? 'Bailouts illegal' : `Bailout: ${h.result.bail ? 'yes' : 'no'}`}</div>`;
    return '';
  }

  /* Simulated students: banks herd more after a round in which the regulators bailed out;
     regulators bail out when a crisis is at stake, most of the time. */
  function sim(st, rand) {
    const p = st.me.priv[st.roundNo]; if (!p) return null;
    const s = clean(st.settings), bailedBefore = (st.history || []).some(h => h.result && h.result.bail);
    if (st.step === 1 && !st.me.moves['1']) {
      const share = Math.round(10 + rand() * 50);
      if (p.role === 'reg') return { submit: { share } };
      const pm = s.mode === 'law' ? 0.2 : s.mode === 'capital' ? 0.25 : bailedBefore ? 0.7 : 0.45;
      const o = { choice: rand() < pm ? 'mbs' : 'local', share };
      if (s.mode !== 'law') o.bail = rand() < (bailedBefore ? 0.75 : 0.45) ? 'yes' : 'no';
      return { submit: o };
    }
    if (st.step === 2 && p.role === 'reg' && !st.me.moves['2']) { const b = st.pub.bad || {}; return { submit: { vote: rand() < (bestForRegulator(b) ? 0.85 : 0.15) ? 'bail' : 'none' } }; }
    return null;
  }
  function exportRows(h, d) {
    return d.players.filter(p => d.private[p.id]).map(p => { const x = d.private[p.id] || {};
      return { round: h.roundNo, label: h.label, regime: h.result.mode, display_name: p.name, role: x.role, choice: x.choice || '', predicted_share: x.share ?? '', predicted_bailout: x.bail || '', vote: x.vote || '',
        expected_profit: x.profit != null ? x.profit.toFixed(2) : '', bailout: h.result.mode === 'law' ? '' : h.result.bail ? 1 : 0 }; });
  }

  /* ---------- debrief ---------- */
  const CHECK = { q: 'Regulators promise "no bailouts." Most banks then buy the same asset, and a bad economy would topple more than half of them at once. Why might the promise not hold?',
    options: [['a', 'After the fact, a bailout costs the public less than a crisis, so the regulators choose it'], ['b', 'The regulators were lying from the start'], ['c', 'Bailouts are free once the banks have failed'], ['d', 'The banks are legally entitled to a bailout']], answer: 'a',
    why: 'The promise is made before the banks choose; the decision comes after. Once many banks hold the same asset, letting them all fail would cause a crisis that costs more than rescuing them, so a regulator doing what is best at that moment bails out. Banks who foresee this gain by holding what everyone else holds. That is time inconsistency, and it is why "too many to fail" is a problem of incentives, not honesty.',
    trap: 'thinking the promise fails because regulators are dishonest. They can mean it when they make it and still break it, because the choice they face later is different.' };
  function debrief(S, hh) {
    const r = hh.result;
    const explain = r.mode === 'law' ? `${pc(r.share)} chose mortgage bonds. With bailouts illegal, local loans give owners ${signed(r.pL)} on average and mortgage bonds ${signed(r.pM)}. Why would anyone hold the asset that pays less? What would change if a bailout were possible?`
      : r.bail ? `${pc(r.share)} chose mortgage bonds, and the regulators broke their promise: with ${pc(r.bad.share)} of banks failing in a bad economy, a bailout cost ${n1(r.bad.costBail)} against ${n1(r.bad.costNone)} without one. Owners in mortgage bonds expected ${signed(r.pM)}, local lenders ${signed(r.pL)}. Who paid for the mortgage owners' gain? Why didn't the promise hold?`
      : `${pc(r.share)} chose mortgage bonds, and the regulators kept their promise. ${r.bad.crisis ? `With ${pc(r.bad.share)} of banks failing in a bad economy, that meant accepting a crisis costing ${n1(r.bad.costNone)} instead of a bailout costing ${n1(r.bad.costBail)}. Would they do that again?` : `Too few banks held mortgage bonds for a bad economy to cause a crisis (${pc(r.bad.share)} fail), so keeping the promise cost nothing. What share would have changed that?`}`;
    return { explain,
      transfer: r.mode === 'capital' ? 'The capital charge applied only to mortgage bonds, the asset everyone held. In 2007 many banks held the same mortgage securities, often in vehicles off their balance sheets. Why is a charge on the correlated asset easier to make credible than a promise? What else could make "no bailouts" believable: a resolution process, bail-in debt, or something else?'
        : 'Chapter 14 calls the Fed a fire department that sometimes starts fires. Where in this game did the expectation of a rescue create the risk it was meant to contain? What could make "no bailouts" credible?',
      next: r.mode === 'law' ? 'Next round: the law is gone. The regulators promise no bailouts and decide after you choose. Will more of you pick mortgage bonds, or fewer?' : '',
      check: CHECK };
  }

  const game = { id: 'too-many-to-fail', title: 'Too Many to Fail', tagline: 'You own a bank. Hold what everyone holds, or go your own way? It depends on whether anyone will be rescued.',
    fields, presets, buildSettings, steps, rules, assign, afterStep, resolve, renderProjector, renderStudent, wireStudent, renderInstructor, sim, exportRows, debrief,
    nonresponse: 'a bank that does not choose stays in local loans; a regulator who does not vote counts toward keeping the promise.',
    expected: S => S.step === 2 ? (S.pub.nReg || null) : null,
    compare: { metric: 'the share of banks that pick mortgage bonds', note: 'The assets, payoffs, and crisis rule are the same in every round. New regulators are drawn each round, and students have seen earlier rounds, so a change in the split is suggestive.' },
    openLabel: 'Open answers', stepLabel: () => 'Close bank choices', closeLabel: S => clean(S.settings).mode === 'law' || S.step >= 2 ? 'Close answers' : 'End the round now',
    model: { ending, profit, badEconomy, bestForRegulator, mbsNeeded, clean } };
  window.CLASSROOM_GAME = game;
  if (!window.CLASSROOM_NO_START) window.Classroom.start(game);
})();
