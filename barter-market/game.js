/* Barter Market on the shared classroom toolkit. Rules: archive/classroom/specs/barter-market.md.
   Trades run on the server (cls_trade in _shared/schema.sql), so two students' goods are
   swapped in one step and the same good can never be traded twice. */
(function () {
  'use strict';
  const ui = window.Classroom.ui, { esc } = ui;
  const GOODS = [['bread', '🍞', 'Bread'], ['fish', '🐟', 'Fish'], ['wool', '🧶', 'Wool'], ['salt', '🧂', 'Salt'], ['eggs', '🥚', 'Eggs'], ['milk', '🥛', 'Milk'], ['wood', '🪵', 'Wood'], ['pots', '🏺', 'Pots'], ['apples', '🍎', 'Apples'], ['cheese', '🧀', 'Cheese']];
  const G = Object.fromEntries(GOODS.map(g => [g[0], g]));
  const good = id => G[id] ? `${G[id][1]} ${G[id][2]}` : esc(id);

  const fields = [
    { id: 'nGoods', label: 'Kinds of goods', type: 'number', min: 3, max: 10 },
    { id: 'minutes', label: 'Minutes to trade', type: 'number', min: 1, max: 15, step: 0.5 },
    { id: 'money', label: 'Money: one token each; any good sells for a token', type: 'checkbox' },
    { id: 'staple', label: 'Widely wanted good (none for an even market)', type: 'select', options: [['', 'None: every good wanted equally'], ...GOODS.map(g => [g[0], `${g[1]} ${g[2]}`])] },
    { id: 'stapleShare', label: 'Share of the class that holds it, and that wants it (%)', type: 'number', min: 10, max: 40, step: 5 }
  ];
  const presets = [
    { id: 'barter', label: 'Barter', note: 'Goods for goods only. You may accept a good you do not want, if you think you can trade it on.', values: { nGoods: 8, minutes: 3, money: false, staple: '', stapleShare: 25 } },
    { id: 'money', label: 'Money', note: 'Same goods and wants, new random draw. Everyone also gets one token, and any good can be sold for a token or bought with one.', values: { nGoods: 8, minutes: 3, money: true, staple: '', stapleShare: 25 } },
    { id: 'staple', label: 'Barter: one good is wanted by many', note: 'Still no money: goods for goods only. New draw, and one change: a quarter of you hold the same good and a quarter want it. Nobody is told which good. Watch what people accept to trade on.', values: { nGoods: 8, minutes: 3, money: false, staple: 'salt', stapleShare: 25 } }
  ];
  const clean = v => { const nGoods = Math.max(3, Math.min(10, Math.round(Number(v.nGoods) || 8))), ids = GOODS.slice(0, nGoods).map(g => g[0]);
    return { nGoods, minutes: Math.max(1, Math.min(15, Number(v.minutes) || 3)), money: !!v.money, staple: ids.includes(v.staple) ? v.staple : '', stapleShare: Math.max(10, Math.min(40, Math.round(Number(v.stapleShare) || 25))) }; };
  function buildSettings(v) {
    const s = clean(v), ids = GOODS.slice(0, s.nGoods).map(g => g[0]);
    s.goods = ids; s.price = 1;
    s.input = { '*': { required: ['to', 'kind'], fields: {
      to: { type: 'tag', label: 'Partner tag' },
      kind: { type: 'choice', label: 'Kind of offer', in: s.money ? ['swap', 'sell', 'buy'] : ['swap'] },
      give: { type: 'privItem', label: 'What you give', from: 'goods', optional: true },
      get: { type: 'choice', label: 'What you get', in: ids, optional: true }
    } } };
    return s;
  }
  function rules(s) {
    s = clean(s);
    const out = [
      'You hold one good and want a different one. Your phone shows both, and your <b>trading tag</b>.',
      '<b>Walk around the room</b> and talk: call out what you have and what you want.',
      'To trade, enter your partner\'s tag and the goods, and send the offer. Your partner accepts it on their phone, and the goods change hands at once.',
      'When you hold the good you want, you consume it and you are <b>done</b>. Keep helping others if you like.',
      s.staple && !s.money ? `One good in this market is held by about ${s.stapleShare}% of you and wanted by about ${s.stapleShare}%. Nobody is told which: you find out by talking.` : '',
      s.money ? 'You also have <b>one token</b>. Anyone will take a token for a good: you can <b>sell</b> your good for a token, then <b>buy</b> the good you want with it.' : 'There is no money: a trade is goods for goods. You may accept a good you do not want, if you think you can trade it on.',
      `You have ${s.minutes} minutes.`,
      'Rather not walk around? Trade from your seat: call out across the room, or pair with a neighbor who carries your offers. Tags work from anywhere.'
    ];
    return '<ul class="rules">' + out.filter(Boolean).map(x => `<li>${x}</li>`).join('') + '</ul>';
  }

  const EXAMPLE = `<details open><summary>Two ways to trade</summary><p class="note" style="margin:6px 0 0"><b>Direct:</b> Ana has 🍞 and wants 🐟; Ben has 🐟 and wants 🍞. They swap and both are done.<br>
    <b>Indirect:</b> Ana has 🍞 and wants 🐟, but Ben, who has 🐟, wants 🧂. Cy has 🧂 and wants 🍞. Ana takes Cy's 🧂 for her 🍞 (Cy is done), then gives the 🧂 to Ben for his 🐟. Two trades, and Ana had to hold salt she did not want.</p></details>`;

  /* ---------- assignments: every good is held as often as it is wanted ---------- */
  function assign({ S, settings, roster, rng }) {
    const s = settings, ids = s.goods, n = roster.length, priv = {};
    const people = ui.shuffle(roster.map(p => p.id), rng);
    /* With a staple, about stapleShare% hold it and the same share want it; the other goods are
       dealt round-robin over the rest. Every good is still wanted exactly as often as it is held. */
    const k = s.staple && n >= 4 ? Math.max(1, Math.min(Math.floor(n / 2), Math.round(n * s.stapleShare / 100))) : 0, rest = ids.filter(g => g !== s.staple);
    const has = people.map((_, i) => i < k ? s.staple : (k ? rest : ids)[(i - k) % (k ? rest : ids).length]);
    let want = ui.shuffle(has, rng);
    for (let i = 0; i < n; i++) if (want[i] === has[i]) {   // nobody may want what they hold: swap with someone it suits
      const j = want.findIndex((w, k) => k !== i && w !== has[i] && want[i] !== has[k]);
      if (j >= 0) [want[i], want[j]] = [want[j], want[i]];
      else want[i] = ids.find(x => x !== has[i]);
    }
    people.forEach((id, i) => { priv[id] = { goods: [has[i]], want: want[i], tokens: s.money ? 1 : 0, done: false, trades: 0, start: has[i] }; });
    const endsAt = S.now + s.minutes * 60000;
    return { private: priv, pub: { openedAt: S.now, endsAt, n } };
  }

  function resolve({ S, settings, data }) {
    const P = data.private, ids = Object.keys(P), t0 = S.pub.openedAt;
    const done = ids.filter(id => P[id].done), times = done.map(id => Math.max(0, (P[id].doneAt - t0) / 1000)).sort((a, b) => a - b);
    const trades = ui.sum(ids.map(id => P[id].trades || 0)) / 2;
    const holding = ids.filter(id => !P[id].done && (P[id].goods || []).some(g => g !== P[id].start)).length;   // took a good they did not want
    const timeline = [[0, 0], ...times.map((t, i) => [Math.round(t), i + 1])];
    /* Goods held at the close by someone who neither started with them nor wants them: goods taken only to trade on. */
    const onward = {}; for (const id of ids) for (const g of P[id].goods || []) if (g !== P[id].start && (P[id].done || g !== P[id].want)) onward[g] = (onward[g] || 0) + 1;
    return { result: { n: ids.length, done: done.length, trades, holding, median: ui.median(times), timeline, money: !!settings.money, seconds: settings.minutes * 60, staple: settings.staple || '', indirect: done.filter(id => (P[id].trades || 0) >= 2).length, onward } };
  }

  /* ---------- projector ---------- */
  function comparison(S) {
    const done = S.history.filter(h => h.result && h.result.n != null);
    if (!done.length) return '';
    const colors = ['#2a78d6', '#087d75', '#eb6834', '#9d3c35'];
    const chart = ui.lines(done.map((h, i) => ({ label: `${h.roundNo}. ${esc(h.label)}`, color: colors[i % 4], points: h.result.timeline.map(([t, k]) => [t, k / h.result.n * 100]).concat([[h.result.seconds, h.result.done / h.result.n * 100]]) })),
      { xLabel: 'Seconds since trading opened', yLabel: 'Share done (%)', yMax: 100, xMin: 0, yFmt: y => Math.round(y) + '%', xFmt: x => Math.round(x), aria: 'Share of students done over time, by round' });
    return `<h3 style="margin-top:0">Barter against money</h3>` + ui.table(['Round', 'Done', 'Share done', 'Trades', 'Trades per student done', 'Half of those done by'],
      done.map(h => { const r = h.result; return [`${h.roundNo}. ${esc(h.label)}`, `${r.done} of ${r.n}`, `<b>${ui.pct(r.done / Math.max(1, r.n))}</b>`, r.trades, r.done ? (r.trades / r.done).toFixed(1) : '—', r.median != null ? Math.round(r.median) + ' s' : '—']; })) + chart;
  }
  function onwardBars(r, s) {
    const on = r.onward || {}, tot = ui.sum(Object.values(on));
    return `<p class="note" style="margin:8px 0 0"><b>${r.indirect ?? 0}</b> of ${r.done} done went through two or more trades. Snapshot at the close: goods already passed along do not show.</p><h3 style="margin:6px 0 0">Goods held at the close only to trade on</h3>${tot ? ui.bars(s.goods.map(g => ({ label: good(g), parts: [{ n: on[g] || 0, color: g === r.staple ? '#eb6834' : '#2a78d6' }], mark: g === r.staple ? 'wanted by many' : '' })), { height: 78, aria: 'Goods held only to trade on, by good' }) : '<p class="note">Nobody was holding a good only to trade on at the close.</p>'}`;
  }
  function renderProjector(S, ctx) {
    const s = S.settings, head = `<div class="label">Round ${S.roundNo} · ${esc(S.label)}</div>`;
    if (S.phase === 'instructions')
      return `${head}<h2>${s.money ? 'Now with money' : s.staple ? 'Barter again: one good is wanted by many' : 'Trade by barter'}</h2><div class="split"><div>${rules(s)}${s.money ? '' : EXAMPLE}${ctx.joinLine()}</div><div>${comparison(S) || `<p class="sub">Goods in this market: ${s.goods.map(good).join(' · ')}</p>`}</div></div>`;
    if (S.phase === 'open' || S.phase === 'closed') {
      const pts = ctx.live.history.map(x => [Math.max(0, (x.t - S.pub.openedAt) / 1000), x.nDone / Math.max(1, S.nPlayers) * 100]);
      return `${head}<div class="split"><div><h2>${S.phase === 'open' ? 'Trading is open' : 'Trading is closed'}</h2>
          ${S.phase === 'open' ? `<div class="label">Time left</div>${ui.countdown(S.pub.endsAt)}` : ''}
          ${ui.tiles([['Students done', `${S.nDone} of ${S.nPlayers}`, 'hi'], ['Share done', ui.pct(S.nDone / Math.max(1, S.nPlayers))]], 'two')}
          <div class="banner warn"><strong style="font-size:1.25em">Walk, talk, trade.</strong>Call out what you have and what you want. Offers go by trading tag.</div>${ctx.joinLine()}</div>
        <div>${ui.lines([{ points: pts.length ? pts : [[0, 0]], color: s.money ? '#087d75' : '#2a78d6', label: 'Share done' }], { xLabel: 'Seconds since trading opened', yLabel: 'Share done (%)', yMax: 100, xMin: 0, xMax: s.minutes * 60, yFmt: y => Math.round(y) + '%', xFmt: x => Math.round(x), aria: 'Share of students done so far' })}</div></div>`;
    }
    const h = S.history.find(x => x.roundNo === S.roundNo); if (!h) return head + '<p>Waiting for results.</p>';
    const r = h.result;
    return `${head}<div class="split"><div><div class="label">${r.money ? 'With money' : 'By barter'}</div><div class="lead">${ui.pct(r.done / Math.max(1, r.n))} got what they wanted</div>
      ${ui.tiles([['Students done', `${r.done} of ${r.n}`], ['Trades made', r.trades], ['Trades per student done', r.done ? (r.trades / r.done).toFixed(1) : '—'], ['Holding a good they took to trade on', r.holding]], 'two')}
      ${r.staple ? onwardBars(r, S.settings) : ''}</div><div>${comparison(S)}</div></div>`;
  }

  /* ---------- student ---------- */
  function offerText(o, from) {
    if (o.kind === 'sell') return `${from} sells you ${good(o.give)} for 1 token`;
    if (o.kind === 'buy') return `${from} buys your ${good(o.get)} for 1 token`;
    return `${from} gives ${good(o.give)} for your ${good(o.get)}`;
  }
  function renderStudent(S, me, ctx) {
    const s = S.settings, p = me.priv[S.roundNo] || {}, mine = me.moves[String(S.step)];
    const status = `<div class="row" style="justify-content:space-between;align-items:center"><div><div class="label">Your trading tag</div><div class="tagbig">${esc(me.tag)}</div></div>${S.phase === 'open' ? `<div style="text-align:right"><div class="label">Time left</div>${ui.countdown(S.pub.endsAt)}</div>` : ''}</div>`;
    const holdings = `${ui.tiles([['You have', (p.goods || []).length ? p.goods.map(good).join(', ') : 'nothing'], ['You want', p.done ? '✔ done' : good(p.want)], ...(s.money ? [['Tokens', p.tokens || 0]] : [])], s.money ? 'three' : 'two')}`;
    if (S.phase === 'instructions') return `<h2>Get ready to trade</h2>${status}${ui.brief('one good, and a want for a different good. Both appear when trading opens.' + (s.money ? ' You also get one token.' : ''), s.money ? 'whom to trade with: swap goods, sell your good for a token, or buy the good you want with a token.' : 'whom to trade with, and whether to accept a good you do not want so you can trade it on.', 'when you hold the good you want, you are done. The screen counts how many are done.')}${EXAMPLE}`;
    if (S.phase === 'closed' || S.phase === 'revealed' || S.phase === 'debrief') {
      const h = S.history.find(x => x.roundNo === S.roundNo);
      return `<h2>${p.done ? '✔ You got what you wanted' : 'Trading is over'}</h2>${holdings}${h ? `<p class="sub">${h.result.done} of ${h.result.n} students got what they wanted, in ${h.result.trades} trades.</p>` : '<p class="sub">Waiting for the results.</p>'}`;
    }
    const inbox = me.inbox.map((o, i) => {
      const d = o.data, can = d.kind === 'sell' ? (p.tokens || 0) >= 1 : (p.goods || []).includes(d.get);
      const why = can ? '' : d.kind === 'sell' ? 'You have no token.' : `You don't have ${good(d.get)}.`;
      return `<div class="banner" style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span><b>${offerText(d, esc(o.tag) + ' (' + esc(o.name) + ')')}</b>${why ? `<br><span class="note">${why}</span>` : ''}</span><button class="btn primary" data-accept="${esc(o.tag)}" ${can ? '' : 'disabled'}>Accept</button></div>`;
    }).join('');
    const goodsOpts = (ids, sel) => ids.map(g => `<option value="${g}" ${g === sel ? 'selected' : ''}>${good(g)}</option>`).join('');
    const kinds = s.money ? `<div class="field"><label for="bKind">Offer</label><select id="bKind"><option value="swap">Swap goods</option><option value="sell">Sell my good for a token</option><option value="buy">Buy their good with a token</option></select></div>` : '';
    return `${status}${p.done ? '<div class="banner"><strong>✔ Done: you got what you wanted.</strong>You can still trade to help others.</div>' : ''}${holdings}
      ${me.inbox.length ? `<h3>Offers to you</h3>${inbox}` : ''}
      <h3>Make an offer</h3>
      ${mine ? `<div class="banner warn"><strong>Your offer to ${esc(mine.to)}</strong>${offerText(mine, 'You').replace('You gives', 'You give').replace('You sells you', 'You sell').replace('You buys your', 'You buy their')}. Waiting for them to accept.<div class="actions"><button class="btn secondary" id="bWithdraw">Withdraw offer</button></div></div>` : ''}
      <div class="row"><div class="field" style="max-width:120px"><label for="bTo">Partner's tag</label><input id="bTo" maxlength="3" autocapitalize="characters" autocomplete="off" placeholder="AB2"></div>${kinds}</div>
      <div class="row" style="margin-top:8px"><div class="field" id="giveField"><label for="bGive">You give</label><select id="bGive">${goodsOpts(p.goods || [])}</select></div>
        <div class="field" id="getField"><label for="bGet">You get</label><select id="bGet">${goodsOpts(s.goods, p.done ? null : p.want)}</select></div></div>
      <div class="actions"><button class="btn primary" id="bSend">Send offer</button></div>
      <p class="msg" id="receipt"></p>`;
  }
  function wireStudent(root, ctx) {
    root.querySelectorAll('[data-accept]').forEach(b => b.onclick = async () => { if (await ctx.trade(b.dataset.accept)) ctx.say('Traded!', true); });
    const kind = root.querySelector('#bKind'), send = root.querySelector('#bSend'); if (!send) return;
    const show = () => { const k = kind ? kind.value : 'swap'; root.querySelector('#giveField').classList.toggle('hidden', k === 'buy'); root.querySelector('#getField').classList.toggle('hidden', k === 'sell'); };
    if (kind) { kind.onchange = show; show(); }
    send.onclick = async () => {
      const k = kind ? kind.value : 'swap', to = root.querySelector('#bTo').value.trim().toUpperCase();
      if (!to) return ctx.say('Enter your partner\'s tag.');
      const d = { to, kind: k };
      if (k !== 'buy') { const g = root.querySelector('#bGive').value; if (!g) return ctx.say('You have nothing to give.'); d.give = g; }
      if (k !== 'sell') d.get = root.querySelector('#bGet').value;
      if (await ctx.submit(d)) ctx.say(`Offer sent to ${to}. Ask them to accept it on their phone.`, true);
    };
    const w = root.querySelector('#bWithdraw'); if (w) w.onclick = () => ctx.submit(null);
  }
  function renderInstructor(S) {
    if (S.phase === 'open') return `<div class="banner"><strong>${S.nDone} of ${S.nPlayers} done</strong>Time left: ${ui.countdown(S.pub.endsAt)}. Close trading when time is up.</div>`;
    const h = S.history.find(x => x.roundNo === S.roundNo);
    return h ? `<div class="banner"><strong>${h.result.done} of ${h.result.n} done</strong>${h.result.trades} trades</div>` : '';
  }

  /* Simulated students hear only a few others at a time (`world` is the other simulated
     students; each tick a student "hears" five of them). */
  function sim(st, rand, world) {
    const s = st.settings, p = st.me.priv[st.roundNo]; if (!p) return null;
    const goods = p.goods || [];
    for (const o of st.me.inbox) {   // accept anything that gets me what I want; sometimes take a good to trade on
      const d = o.data;
      const popular = world.length ? world.filter(x => x.want === d.give).length / world.length : 0;   // how widely the offered good seems wanted
      if (d.kind === 'swap' && goods.includes(d.get) && (d.give === p.want && !p.done || d.get !== p.want && rand() < 0.15 + Math.max(0, popular - 0.15))) return { trade: o.tag };
      if (d.kind === 'sell' && d.give === p.want && !p.done && (p.tokens || 0) >= 1) return { trade: o.tag };
      if (d.kind === 'buy' && goods.includes(d.get) && (d.get !== p.want || p.done)) return { trade: o.tag };
    }
    if (st.me.moves[String(st.step)] && rand() < 0.75) return null;   // give an offer time
    if (rand() < 0.4) return null;                                    // still walking around
    const heard = ui.shuffle(world, rand).slice(0, 5), mine = goods.filter(g => g !== p.want || p.done);
    if (!p.done) {
      if (s.money && (p.tokens || 0) >= 1) { const w = heard.find(x => (x.goods || []).includes(p.want)); if (w) return { submit: { to: w.tag, kind: 'buy', get: p.want } }; }
      for (const w of heard) { const g = mine.find(x => x === w.want); if (g && (w.goods || []).includes(p.want)) return { submit: { to: w.tag, kind: 'swap', give: g, get: p.want } }; }
      /* No double coincidence heard: give someone the good they want, and take back a good to trade
         on, more readily when that good seems widely wanted. */
      const pop = g => heard.filter(x => x.want === g).length / heard.length;
      for (const w of heard) { const g = mine.find(x => x === w.want), h = (w.goods || []).find(x => x !== p.want && x !== g);
        if (g && h && rand() < pop(h) - 0.1) return { submit: { to: w.tag, kind: 'swap', give: g, get: h } }; }
    }
    if (s.money && mine.length) { const w = heard.find(x => x.want === mine[0] && !x.done && (x.tokens || 0) >= 1); if (w) return { submit: { to: w.tag, kind: 'sell', give: mine[0] } }; }
    return null;
  }
  function exportRows(h, d) {
    return d.players.filter(p => d.private[p.id]).map(p => { const x = d.private[p.id]; return { round: h.roundNo, label: h.label, money: !!h.settings.money, display_name: p.name, tag: p.tag, started_with: x.start, wanted: x.want, done: !!x.done, seconds_to_done: x.done ? Math.round((x.doneAt - h.pub.openedAt) / 1000) : '', trades: x.trades || 0, tokens_left: x.tokens || 0, holding: (x.goods || []).join(' ') }; });
  }

  function debrief(S, hh) {
    const r = hh.result, per = r.done ? (r.trades / r.done).toFixed(1) : '—';
    return {
      explain: !r.trades ? `Nobody traded this round. What made it so hard to find a partner? What would have to be true about two people for a single swap to happen${r.money ? ', and why did the token not help' : ''}?` : `${r.done} of ${r.n} got what they wanted, in ${r.trades} trades (${per} per student done)${r.money ? '' : `, and ${r.holding} ended up holding a good they took only to trade on`}. ${r.money ? 'Compare with the barter round: what did the token let you do that no good could?' : 'Reconstruct one chain of trades someone used. Where did the double coincidence of wants fail, and how did people get around it?'}`,
      ...(r.staple && !r.money ? { explain: `${r.done} of ${r.n} got what they wanted, in ${r.trades} trades; ${r.indirect ?? 0} of them by an indirect route (two or more trades). ${good(r.staple)} was held and wanted by about ${(hh.settings || {}).stapleShare || 25}% of you. Who accepted a good they did not want, to trade it on? Which good, and how did you find out it would be easy to pass along? At the close, ${ui.sum(Object.values(r.onward || {}))} goods were still being held only to trade on (${(r.onward || {})[r.staple] || 0} of them ${G[r.staple] ? G[r.staple][2].toLowerCase() : r.staple}); goods already passed along do not show.` } : {}),
      transfer: 'Cigarettes worked as money in prisoner-of-war camps, and phone airtime has worked as money in parts of Africa. What made each one acceptable? What could make people stop taking it, and what keeps people accepting dollars?',
      check: { q: 'Ana has bread and wants fish. Ben has fish and wants salt. Cy has salt and wants bread. There is no money, and trades are between two people. What is the fewest trades that gets all three what they want?',
        options: [['a', 'One'], ['b', 'Two'], ['c', 'Three'], ['d', 'It cannot be done without money']], answer: 'b',
        why: 'No pair wants each other\'s good, so there is no double coincidence. Ana gives Cy bread for salt (Cy is done), then gives Ben the salt for fish (both done). It works only because Ana accepts salt she does not want and passes it on: for that moment, salt is doing the job of money.',
        trap: 'thinking barter is impossible without a double coincidence. It is possible, but it takes search and a willingness to hold goods you do not want. Money is the good everyone will take.' }
    };
  }

  const game = { id: 'barter', title: 'Barter Market', tagline: 'You have one thing and want another. Find someone to trade with, first by barter, then with money.',
    fields, presets, buildSettings, rules, assign, resolve, renderProjector, renderStudent, wireStudent, renderInstructor, sim, exportRows,
    showTag: true, broadcastStudentActions: true, openLabel: 'Open trading', closeLabel: () => 'Close trading', debrief,
    expected: () => null,
    compare: { metric: 'the share of the class who get what they want', note: 'The money round uses a new random draw of goods and wants, and comes after a round of practice, so some of any gain may be practice or the luck of the draw.' } };
  window.CLASSROOM_GAME = game;
  if (!window.CLASSROOM_NO_START) window.Classroom.start(game);
})();
