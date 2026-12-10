/* AttwoodBiology full revision pages: shared activities.
   Each page provides its own content in the HTML and in window.RQ (quiz questions).
   Activities:
   .dnd       drag labels onto numbered/definition slots (slot data-a = answer)
   .fillblk   fill-the-gap with a word bank (input data-a = answers separated by |)
   .mcqset    multiple choice from RQ[data-set] = [{q, o:[...], a:index, e:"explanation"}]
   .calc      calculation (data-ans, optional data-tol) with Check and Show working
   .examq     exam question: textarea, reveal mark scheme, tick points (data-max)
   .explore   step-through explanation with optional SVG hotspots (data-step)
   .sorter    sort items into categories (data-cats, items as <li data-c>)
   .orderer   put steps in the right order (list items in the correct order in the HTML)
   .final     final quiz: RQ[data-set] with s:"section id" builds a revision list */
(function(){
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = s => String(s).toLowerCase().replace(/[₀-₉]/g, d => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(d)]).replace(/[^a-z0-9.+−-]+/g, " ").trim();

  /* ---------- Chips that can be dragged or tapped (used by .dnd and .sorter) ---------- */
  function makeDraggable(root, onPlace){
    let sel = null, drag = null, suppress = false;
    const select = c => { if (sel) sel.classList.remove("sel"); sel = (sel === c) ? null : c; if (sel) sel.classList.add("sel"); };
    root.addEventListener("click", e => {
      const chip = e.target.closest(".chip");
      if (chip) {
        if (suppress) { suppress = false; return; }
        const holder = chip.parentElement.closest(".slot, .bin");
        if (sel && sel !== chip && holder) { onPlace(sel, holder); select(sel); return; }
        if (holder && !sel) { onPlace(chip, root.querySelector(".bank")); return; }
        select(chip); return;
      }
      const target = e.target.closest(".slot, .bin, .bank");
      if (target && sel) { onPlace(sel, target); select(sel); }
    });
    root.addEventListener("keydown", e => {
      const t = e.target.closest(".slot, .bin");
      if (t && e.target === t && (e.key === "Enter" || e.key === " ") && sel) { e.preventDefault(); onPlace(sel, t); select(sel); }
    });
    root.addEventListener("pointerdown", e => {
      const c = e.target.closest(".chip"); if (!c || e.button > 0) return;
      drag = {c, x: e.clientX, y: e.clientY, moved: false};
    });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
        drag.g = drag.c.cloneNode(true); drag.g.classList.add("ghost"); drag.g.classList.remove("sel");
        document.body.appendChild(drag.g); drag.c.classList.add("lift"); drag.moved = true;
      }
      drag.g.style.left = e.clientX + "px"; drag.g.style.top = e.clientY + "px";
      $$(".over", root).forEach(s => s.classList.remove("over"));
      const u = document.elementFromPoint(e.clientX, e.clientY), s = u && u.closest(".slot, .bin");
      if (s && root.contains(s)) s.classList.add("over");
    });
    const end = (e, drop) => {
      if (!drag) return; const d = drag; drag = null;
      if (!d.moved) return;
      suppress = true; setTimeout(() => suppress = false, 0);
      d.g.remove(); d.c.classList.remove("lift"); $$(".over", root).forEach(s => s.classList.remove("over"));
      if (!drop) return;
      const u = document.elementFromPoint(e.clientX, e.clientY), t = u && (u.closest(".slot, .bin") || u.closest(".bank"));
      if (t && root.contains(t)) onPlace(d.c, t);
    };
    window.addEventListener("pointerup", e => end(e, true));
    window.addEventListener("pointercancel", e => end(e, false));
  }

  /* ---------- .dnd: labels onto slots ---------- */
  $$(".dnd").forEach(root => {
    const slots = $$(".slot", root), bank = root.querySelector(".bank"), res = root.querySelector(".res");
    const answers = slots.map(s => s.dataset.a);
    const fill = () => {
      bank.innerHTML = ""; slots.forEach(s => { s.innerHTML = ""; s.classList.remove("ok", "no"); });
      shuffle([...answers]).forEach(a => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = a; bank.appendChild(b); });
      if (res) res.textContent = "";
    };
    const place = (chip, t) => {
      if (t.classList.contains("slot")) { const ex = t.querySelector(".chip"); if (ex && ex !== chip) bank.appendChild(ex); t.appendChild(chip); }
      else bank.appendChild(chip);
      slots.forEach(s => s.classList.remove("ok", "no")); if (res) res.textContent = "";
    };
    makeDraggable(root, place);
    root.querySelector(".chk")?.addEventListener("click", () => {
      let right = 0;
      slots.forEach(s => { const c = s.querySelector(".chip"); s.classList.remove("ok", "no"); if (!c) return;
        const ok = c.textContent === s.dataset.a; s.classList.add(ok ? "ok" : "no"); if (ok) right++; });
      const left = slots.filter(s => !s.querySelector(".chip")).length;
      res.textContent = right === slots.length ? `All ${right} correct!` : `${right} / ${slots.length} correct` + (left ? ` · ${left} still to place` : "");
    });
    root.querySelector(".show")?.addEventListener("click", () => {
      const chips = $$(".chip", root), used = new Set();
      slots.forEach(s => { const pick = chips.find(x => !used.has(x) && x.textContent === s.dataset.a); if (pick) { used.add(pick); s.appendChild(pick); } });
      chips.filter(x => !used.has(x)).forEach(x => bank.appendChild(x));
      slots.forEach(s => s.classList.add("ok")); res.textContent = "Answers shown.";
    });
    root.querySelector(".rst")?.addEventListener("click", fill);
    fill();
  });

  /* ---------- .sorter: items into categories ---------- */
  $$(".sorter").forEach(root => {
    const cats = root.dataset.cats.split("|"), items = $$("li", root.querySelector(".items")).map(li => ({t: li.innerHTML, c: li.dataset.c}));
    root.querySelector(".items").remove();
    const bank = document.createElement("div"); bank.className = "bank";
    const bins = document.createElement("div"); bins.className = "bins";
    bins.innerHTML = cats.map(c => `<div class="bin" tabindex="0" data-c="${esc(c)}"><h4>${esc(c)}</h4></div>`).join("");
    root.prepend(bins); root.prepend(bank);
    const res = root.querySelector(".res");
    const fill = () => { bank.innerHTML = ""; $$(".bin .chip", bins).forEach(c => c.remove()); $$(".bin", bins).forEach(b => b.classList.remove("ok", "no"));
      shuffle([...items]).forEach(it => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.dataset.c = it.c; b.innerHTML = it.t; bank.appendChild(b); });
      if (res) res.textContent = ""; };
    makeDraggable(root, (chip, t) => { (t.classList.contains("bin") ? t : bank).appendChild(chip); $$(".chip", root).forEach(c => c.classList.remove("ok", "no")); if (res) res.textContent = ""; });
    root.querySelector(".chk")?.addEventListener("click", () => {
      let right = 0; const placed = $$(".bin .chip", bins);
      placed.forEach(c => { const ok = c.dataset.c === c.parentElement.dataset.c; c.classList.toggle("ok", ok); c.classList.toggle("no", !ok); if (ok) right++; });
      res.textContent = right === items.length ? `All ${right} correct!` : `${right} / ${items.length} correct` + (placed.length < items.length ? ` · ${items.length - placed.length} still to sort` : "");
    });
    root.querySelector(".show")?.addEventListener("click", () => { $$(".chip", root).forEach(c => { bins.querySelector(`.bin[data-c="${CSS.escape(c.dataset.c)}"]`).appendChild(c); c.classList.add("ok"); c.classList.remove("no"); }); res.textContent = "Answers shown."; });
    root.querySelector(".rst")?.addEventListener("click", fill);
    fill();
  });

  /* ---------- .fillblk: gaps with a word bank ---------- */
  $$(".fillblk").forEach(root => {
    const inputs = $$("input[data-a]", root), wb = root.querySelector(".wb"), res = root.querySelector(".res");
    let cur = inputs[0];
    const words = wb.dataset.words ? wb.dataset.words.split("|") : inputs.map(i => i.dataset.a.split("|")[0]);
    wb.innerHTML = shuffle([...words]).map(w => `<button type="button">${esc(w)}</button>`).join("");
    inputs.forEach(i => { i.autocomplete = "off"; i.setAttribute("aria-label", "Gap"); i.addEventListener("focus", () => { cur = i; inputs.forEach(x => x.classList.toggle("cur", x === i)); }); i.addEventListener("input", () => i.classList.remove("ok", "no")); });
    wb.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !cur) return; cur.value = b.textContent; cur.classList.remove("ok", "no");
      const next = inputs[inputs.indexOf(cur) + 1]; if (next && !next.value) next.focus(); else cur.focus(); });
    root.querySelector(".chk")?.addEventListener("click", () => { let r = 0; inputs.forEach(i => { if (!i.value.trim()) { i.classList.remove("ok", "no"); return; }
      const ok = i.dataset.a.split("|").some(a => norm(a) === norm(i.value)); i.classList.toggle("ok", ok); i.classList.toggle("no", !ok); if (ok) r++; });
      res.textContent = r === inputs.length ? `All ${r} correct!` : `${r} / ${inputs.length} correct`; });
    root.querySelector(".show")?.addEventListener("click", () => { inputs.forEach(i => { i.value = i.dataset.a.split("|")[0]; i.classList.add("ok"); i.classList.remove("no"); }); res.textContent = "Answers shown."; });
    root.querySelector(".rst")?.addEventListener("click", () => { inputs.forEach(i => { i.value = ""; i.classList.remove("ok", "no"); }); res.textContent = ""; });
  });

  /* ---------- .mcqset ---------- */
  function renderMcq(root, qs, onDone){
    const L = "ABCDE";
    root.innerHTML = qs.map((q, qi) => `<fieldset class="mq" data-i="${qi}"><legend>${qi + 1}. ${q.hl ? '<span class="hlb">HL</span> ' : ""}${q.q}</legend><div class="opts">${q.o.map((o, oi) =>
      `<button type="button" class="opt" data-o="${oi}"><span>${L[oi]}</span>${o}</button>`).join("")}</div><p class="ex" hidden></p></fieldset>`).join("");
    root.addEventListener("click", e => {
      const b = e.target.closest(".opt"); if (!b || b.disabled) return;
      const fs = b.closest(".mq"), q = qs[+fs.dataset.i], oi = +b.dataset.o;
      $$(".opt", fs).forEach((x, i) => { x.disabled = true; if (i === q.a) x.classList.add("ok"); else if (i === oi) x.classList.add("no"); });
      const ex = fs.querySelector(".ex"); ex.hidden = false; ex.innerHTML = `<b>${oi === q.a ? "Correct." : "Not quite. The answer is " + L[q.a] + "."}</b> ${q.e}`;
      fs.dataset.right = oi === q.a ? "1" : "0";
      onDone && onDone();
    });
  }
  $$(".mcqset").forEach(root => {
    const qs = (window.RQ || {})[root.dataset.set] || [], score = root.parentElement.querySelector(".mscore");
    const update = () => { const done = $$(".mq[data-right]", root), r = done.filter(f => f.dataset.right === "1").length;
      if (score) score.textContent = done.length === qs.length ? `${r} / ${qs.length} correct` : `${done.length} of ${qs.length} answered`; };
    const start = () => { renderMcq(root, qs, update); update(); };
    root.parentElement.querySelector(".mreset")?.addEventListener("click", () => { const fresh = root.cloneNode(false); root.replaceWith(fresh); root = fresh; start(); });
    start();
  });

  /* ---------- .calc ---------- */
  $$(".calc").forEach(root => {
    const ans = parseFloat(root.dataset.ans), tol = parseFloat(root.dataset.tol || "0.02"), inp = root.querySelector("input"), fb = root.querySelector(".fb");
    root.querySelector(".ck").addEventListener("click", () => {
      const v = parseFloat(String(inp.value).replace(/[−–]/g, "-").replace(/[^0-9.\-]/g, ""));
      if (isNaN(v)) { fb.textContent = "Type a number first."; return; }
      const ok = Math.abs(v - ans) <= Math.abs(ans) * tol + 1e-9;
      inp.classList.toggle("ok", ok); inp.classList.toggle("no", !ok);
      fb.textContent = ok ? "Correct!" : "Not quite. Check your working and try again.";
    });
    root.querySelector(".wk").addEventListener("click", e => { const w = root.querySelector(".work"); w.hidden = !w.hidden; e.target.textContent = w.hidden ? "Show working" : "Hide working"; });
  });

  /* ---------- .examq ---------- */
  $$(".examq").forEach(root => {
    const ms = root.querySelector(".ms"), max = +root.dataset.max, out = root.querySelector(".msscore");
    root.querySelector(".msbtn").addEventListener("click", e => { ms.hidden = !ms.hidden; e.target.textContent = ms.hidden ? "Reveal the mark scheme" : "Hide the mark scheme"; });
    ms.addEventListener("change", () => {
      const groups = $$(".msp", ms);
      if (groups.length) {
        let n = 0; groups.forEach(g => { const m = +g.dataset.max, c = $$("input:checked", g).length; n += Math.min(c, m); g.querySelector(".pscore").textContent = `${Math.min(c, m)} / ${m}`; });
        out.textContent = `Your mark: ${n} / ${max}`; return;
      }
      const n = $$("input:checked", ms).length; out.textContent = `Your mark: ${Math.min(n, max)} / ${max}` + (n > max ? " (maximum reached)" : ""); });
  });

  /* ---------- .explore: step through, with optional hotspots ---------- */
  $$(".explore").forEach(root => {
    const steps = $$(".step", root), info = root.querySelector(".tinfo"), prev = root.querySelector(".prev"), next = root.querySelector(".next"), count = root.querySelector(".count");
    let i = -1;
    const intro = info.innerHTML;
    const show = n => {
      i = n; const s = steps[i];
      info.innerHTML = `<p class="small">Step ${i + 1} of ${steps.length}</p><h3>${s.dataset.t}</h3>${s.innerHTML}`;
      prev.disabled = i <= 0; next.textContent = i >= steps.length - 1 ? "Start again" : "Next";
      $$(".hs", root).forEach(h => { h.classList.toggle("on", +h.dataset.step === i + 1); if (+h.dataset.step === i + 1) h.classList.add("seen"); });
    };
    next.addEventListener("click", () => { if (i >= steps.length - 1) { i = -1; info.innerHTML = intro; prev.disabled = true; next.textContent = "Next"; $$(".hs", root).forEach(h => h.classList.remove("on")); return; } show(i + 1); });
    prev.addEventListener("click", () => { if (i > 0) show(i - 1); });
    $$(".hs", root).forEach(h => { h.setAttribute("tabindex", "0"); h.setAttribute("role", "button");
      h.addEventListener("click", () => show(+h.dataset.step - 1));
      h.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(+h.dataset.step - 1); } }); });
    if (count) count.textContent = `${steps.length} steps`;
  });

  /* ---------- .orderer: put steps in order ---------- */
  $$(".orderer").forEach(root => {
    const list = root.querySelector("ol"), correct = $$("li", list).map(li => li.innerHTML), res = root.querySelector(".res");
    const draw = order => { list.innerHTML = order.map((t, k) => `<li><span class="otext">${t}</span><span class="omove"><button type="button" class="up" aria-label="Move up">↑</button><button type="button" class="down" aria-label="Move down">↓</button></span></li>`).join(""); };
    const mix = () => { let o; do { o = shuffle([...correct]); } while (o.every((t, k) => t === correct[k])); draw(o); res.textContent = ""; };
    list.addEventListener("click", e => { const li = e.target.closest("li"); if (!li) return;
      if (e.target.closest(".up") && li.previousElementSibling) li.parentNode.insertBefore(li, li.previousElementSibling);
      if (e.target.closest(".down") && li.nextElementSibling) li.parentNode.insertBefore(li.nextElementSibling, li);
      $$("li", list).forEach(x => x.classList.remove("ok", "no")); res.textContent = ""; });
    root.querySelector(".chk").addEventListener("click", () => { let r = 0; $$("li", list).forEach((li, k) => { const ok = li.querySelector(".otext").innerHTML === correct[k]; li.classList.toggle("ok", ok); li.classList.toggle("no", !ok); if (ok) r++; });
      res.textContent = r === correct.length ? "All in the right order!" : `${r} / ${correct.length} in the right place`; });
    root.querySelector(".show").addEventListener("click", () => { draw(correct); $$("li", list).forEach(li => li.classList.add("ok")); res.textContent = "Correct order shown."; });
    root.querySelector(".rst").addEventListener("click", mix);
    mix();
  });

  /* ---------- .final: quiz that builds a revision list ---------- */
  $$(".final").forEach(root => {
    const all = (window.RQ || {})[root.dataset.set] || [], out = root.querySelector(".revlist");
    let box = root.querySelector(".fq"), qs = all, slOnly = false;
    const update = () => {
      const done = $$(".mq[data-right]", box);
      if (done.length < qs.length) { out.innerHTML = `<p class="small">${done.length} of ${qs.length} answered. Your revision list appears when you finish.</p>`; return; }
      const wrong = done.filter(f => f.dataset.right === "0").map(f => qs[+f.dataset.i]);
      const right = qs.length - wrong.length;
      if (!wrong.length) { out.innerHTML = `<h3>${right} / ${qs.length}: brilliant!</h3><p>You got everything right. Try the exam questions on the topic page next.</p>`; return; }
      const secs = [...new Map(wrong.map(q => [q.s, q])).values()];
      out.innerHTML = `<h3>${right} / ${qs.length}. Your revision list</h3><p>Go back over these sections:</p><ul>${secs.map(q => {
        const sec = document.getElementById(q.s), title = sec ? sec.querySelector("h2").textContent : q.s;
        return `<li><a href="#${q.s}">${esc(title)}</a></li>`; }).join("")}</ul>`;
    };
    const start = () => { qs = slOnly ? all.filter(q => !q.hl) : all; const fresh = box.cloneNode(false); box.replaceWith(fresh); box = fresh; renderMcq(box, qs, update); update(); };
    if (all.some(q => q.hl) && !all.every(q => q.hl)) {
      const sw = document.createElement("div"); sw.className = "levelsw"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Choose questions");
      sw.innerHTML = '<button type="button" class="on" data-l="all" aria-pressed="true">SL + HL questions</button><button type="button" data-l="sl" aria-pressed="false">SL only</button>';
      box.before(sw);
      sw.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; slOnly = b.dataset.l === "sl";
        $$("button", sw).forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); start(); });
    }
    start();
    root.querySelector(".freset")?.addEventListener("click", () => { start(); location.hash = "#" + root.id; });
  });


  /* ---------- "What do I need to work on?" ---------- */
  // Remember each activity's last result, so later changes on screen don't hide it
  document.addEventListener("click", e => {
    const b = e.target.closest(".chk, .show, .ck, .msbtn"); if (!b) return;
    const root = b.closest(".dnd, .sorter, .fillblk, .orderer, .calc, .examq"); if (!root) return;
    if (b.classList.contains("msbtn")) { root.dataset.opened = "1"; return; }
    if (b.classList.contains("show")) { if (root.dataset.result !== "ok") root.dataset.result = "shown"; return; }
    setTimeout(() => {
      const t = (root.querySelector(".res, .fb") || {}).textContent || "";
      if (root.classList.contains("calc")) { if (/Correct/.test(t)) root.dataset.result = "ok"; else if (/Not quite/.test(t)) root.dataset.result = "bad"; return; }
      root.dataset.result = /^All/.test(t) ? "ok" : "bad";
    }, 0);
  });
  (function(){
    const main = document.querySelector("main"); if (!main) return;
    const sec = document.createElement("section"); sec.className = "card"; sec.id = "workon";
    sec.innerHTML = `<h2>What do I need to work on?</h2><p class="lead">Get a revision list based on your answers on this page so far. Press the button again any time to update it. (Answers on this page are not saved if you close it.)</p>
      <div class="acts"><button type="button" class="btn" id="workon-btn">What do I need to work on?</button></div><div id="workon-out" aria-live="polite"></div>`;
    main.appendChild(sec);
    const nav = document.querySelector("nav.nav"); if (nav) { const a = document.createElement("a"); a.href = "#workon"; a.textContent = "What to work on"; nav.appendChild(a); }
    const title = s => s.querySelector("h2").textContent.replace(/\s*HL\s*$/, "").trim();
    sec.querySelector("#workon-btn").addEventListener("click", () => {
      const out = document.getElementById("workon-out");
      const slOnly = !!document.querySelector('.levelsw button.on[data-l="sl"]');
      let inHL = false;
      const rows = [];
      $$("main > section").forEach(s => {
        if (s.classList.contains("part")) { inHL = /HL/.test(s.querySelector("h2").textContent); return; }
        if (!s.id || ["watch", "final", "workon"].includes(s.id) || s.classList.contains("vidcard")) return;
        const hl = inHL || !!s.querySelector("h2 .hlb");
        if (slOnly && hl) return;
        const r = {s, hl, bad: [], ok: 0, todo: 0, unmarked: 0};
        $$(".dnd, .sorter, .fillblk, .orderer, .calc", s).forEach(a => {
          const v = a.dataset.result;
          if (v === "ok") r.ok++; else if (v === "bad") r.bad.push(a.classList.contains("calc") ? "a calculation was wrong" : "you made mistakes");
          else if (v === "shown") r.bad.push("you looked at the answers"); else r.todo++;
        });
        $$(".mcqset", s).forEach(m => {
          const done = $$(".mq[data-right]", m), w = done.filter(f => f.dataset.right === "0").length;
          if (w) r.bad.push(`${w} quiz question${w > 1 ? "s" : ""} wrong`); else if (done.length) r.ok++; else r.todo++;
        });
        if (s.classList.contains("examq")) {
          const typed = $$("textarea", s).some(t => t.value.trim());
          if (s.dataset.opened) {
            const m = (s.querySelector(".msscore").textContent.match(/(\d+)\s*\/\s*(\d+)/) || []);
            const n = +m[1], max = +m[2];
            if (!n && !typed) r.todo++;
            else if (!n) r.unmarked++;
            else if (n < max / 2) r.bad.push(`you scored ${n} / ${max}`); else r.ok++;
          } else if (typed) r.unmarked++; else r.todo++;
        }
        if (r.bad.length || r.ok || r.todo || r.unmarked) rows.push(r);
      });
      // Final quiz mistakes point back to sections
      const fq = $$("#final .mq[data-right='0']"), fin = (window.RQ || {}).final || [];
      const qs = slOnly ? fin.filter(q => !q.hl) : fin;
      fq.forEach(f => { const q = qs[+f.dataset.i]; if (!q) return; const r = rows.find(x => x.s.id === q.s); if (r) r.bad.push("final quiz question wrong"); });
      const link = r => `<a href="#${r.s.id}">${esc(title(r.s))}</a>${r.hl ? ' <span class="hlb">HL</span>' : ""}`;
      const bad = rows.filter(r => r.bad.length), unm = rows.filter(r => !r.bad.length && r.unmarked), todo = rows.filter(r => !r.bad.length && !r.unmarked && !r.ok && r.todo);
      const good = rows.filter(r => !r.bad.length && !r.unmarked && r.ok).length;
      if (!rows.some(r => r.bad.length || r.ok || r.unmarked)) { out.innerHTML = `<p>You haven't checked any answers on this page yet. Work through the activities, pressing <b>Check</b> as you go, then press the button again.</p>`; return; }
      let h = bad.length ? `<p>Based on your answers so far${slOnly ? " (SL only)" : ""}, go back over these sections, starting at the top:</p>` : `<p><b>Great work:</b> nothing you've tried so far needs going over${slOnly ? " (SL only)" : ""}.</p>`;
      if (bad.length) h += `<div class="wo-group wo-r"><h3>Go back over</h3><ul>${bad.map(r => `<li>${link(r)}: ${[...new Set(r.bad)].join("; ")}</li>`).join("")}</ul></div>`;
      if (unm.length) h += `<div class="wo-group wo-a"><h3>Mark your answers: reveal the mark scheme and tick the points you made</h3><ul>${unm.map(r => `<li>${link(r)}</li>`).join("")}</ul></div>`;
      if (todo.length) h += `<div class="wo-group wo-n"><h3>Not tried yet</h3><ul>${todo.map(r => `<li>${link(r)}</li>`).join("")}</ul></div>`;
      h += `<p class="small">${good} section${good === 1 ? "" : "s"} done well so far.${!document.querySelector("#final .mq[data-right]") ? " Try the final quiz too: it adds to this list." : ""}</p>`;
      out.innerHTML = h;
    });
  })();

  /* ---------- Video slot ---------- */
  $$(".vid[data-yt]").forEach(v => { if (!v.dataset.yt) return; v.classList.add("on");
    v.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(v.dataset.yt)}?rel=0" title="Video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`; });
  $$(".vidcard").forEach(c => { const v = c.querySelector(".vid"); if (!v || !v.dataset.yt) c.hidden = true; });
})();

/* Label stacked table cells with their column heading on small screens */
document.querySelectorAll(".stack").forEach(t => {
  const heads = [...t.querySelectorAll("thead th")].map(th => th.textContent);
  t.querySelectorAll("tbody tr").forEach(tr => [...tr.children].forEach((td, i) => { if (heads[i]) td.dataset.l = heads[i]; }));
});
