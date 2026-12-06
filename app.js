(() => {
  'use strict';

  const KEY = 'wedding-planner-v1';
  const WEDDING_ISO = '2027-02-20';
  const SHEET = window.SHEET_DATA || { guests: [], schedule: [], tasks: [] };

  // Bottom navigation: [key, label, icon paths]
  const TABS = [
    ['overview', 'Home', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ['guests', 'Guests', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>'],
    ['budget', 'Budget', '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M15 14.5h3"/>'],
    ['vendors', 'Vendors', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>'],
    ['todo', 'To-do', '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>'],
    ['schedule', 'Schedule', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
    ['notes', 'Notes', '<path d="M5 3h10l4 4v14H5z"/><path d="M8 11h8M8 15h8M8 19h5"/>'],
  ];
  const RSVP_OPTS = ['Not invited', 'Pending', 'Coming', 'Not coming'];
  const MEALS = ['Not decided', 'Veg', 'Non-veg', 'Jain', 'Vegan', 'Eggless'];
  const VEG_TYPES = ['Veg', 'Jain', 'Vegan', 'Eggless'];
  const TRAVEL = ['Not needed', 'Arranging myself', 'Need help'];
  const SIDES = [['Me', "Asmita's"], ['Partner', "Bharat's"], ['Both', 'Both']];
  const SIDE_NAME = { Me: "Asmita's", Partner: "Bharat's", Both: 'Both' };
  const sideName = (g) => SIDE_NAME[g.side] || 'Both';
  const GUEST_CATS = ['Family', 'Friends', 'Work', 'Other'];
  const VENDOR_STATUS = ['Shortlisted', 'Booked', 'Advance paid', 'Paid in full'];
  const VENDOR_CATS = ['Venue', 'Caterer', 'Decorator', 'Photographer', 'Videographer', 'Makeup artist', 'Mehendi', 'Band / DJ', 'Priest', 'Dhol / musicians', 'Transport', 'Invitations', 'Other'];
  const BUDGET_CATS = ['Venue', 'Catering', 'Decor & flowers', 'Photography & video', 'Attire & jewellery', 'Makeup & hair', 'Music & entertainment', 'Invitations & stationery', 'Travel', 'Accommodation', 'Gifts & favours', 'Rituals & priest', 'Transport', 'Miscellaneous'];
  const NOTE_KINDS = ['Inspiration', 'Travel', 'Website & registry', 'Note'];

  const V2_TASKS = [
    'My guest list',
    "Bharat's guest list",
    'Number of rooms needed on 20 Feb for me and Bharat',
    'Book priest',
    'Book venue',
    'Book makeup artist',
    'Book decor',
    'Book catering',
    'Book photographer',
    'Create moodboard for photography',
    'Create moodboard for decor, day by day',
    'Search for wedding saree',
    'Buy gifts',
    'Make save the date',
    'Make wedding card',
    'Finalise wedding card design',
    'Reach out to vendors',
    'Understand cost for each item',
  ];

  const newGuest = (o = {}) => ({
    id: uid(), name: '', side: 'Both', cat: 'Family', people: 1, phone: '',
    rsvp: { ev1: 'Not invited', ev2: 'Not invited', ev3: 'Not invited', ev4: 'Not invited' },
    meal: 'Not decided', diet: '', travel: 'Not needed', stay: '', arrive: '', leave: '',
    ...o,
  });

  const seed = () => ({
    version: 2,
    theme: 'auto',
    events: [
      { id: 'ev1', date: '2027-02-20', short: 'Aiburobhaat, Godh bharai & Sagai', place: 'Rajbari Bawali, Kolkata', expected: 60 },
      { id: 'ev2', date: '2027-02-21', short: 'Briddhi, Gaye Holud & Wedding', place: 'Rajbari Bawali, Kolkata', expected: 170 },
      { id: 'ev3', date: '2027-02-22', short: 'Bidaai & Grihapravesh', place: 'Kolkata to Delhi', expected: null },
    ],
    groups: [
      { id: 'kol', name: 'Kolkata (20-21 Feb)', cap: 2500000 },
      { id: 'oth', name: 'Travel & other (22 Feb)', cap: null },
    ],
    guests: [],
    vendors: [],
    budget: [],
    schedule: [],
    notes: [],
    tasks: V2_TASKS.map((t) => ({ id: uid(), text: t, due: '', done: false })),
  });

  const NEW = {
    guests: () => newGuest(),
    vendors: () => ({ id: uid(), name: '', cat: '', contact: '', phone: '', email: '', group: 'kol', quote: 0, paid: 0, status: 'Shortlisted', notes: '' }),
    budget: () => ({ id: uid(), group: 'kol', cat: '', item: '', planned: 0, actual: 0 }),
    tasks: () => ({ id: uid(), text: '', due: '', done: false }),
    schedule: () => ({ id: uid(), ev: S.events[0].id, time: '', item: '', place: '', notes: '' }),
    notes: () => ({ id: uid(), kind: 'Inspiration', title: '', text: '' }),
  };

  let S;
  let tab = 'overview';
  let openGuest = null; // id of the guest whose form is open in the Guests tab
  let openItem = null;  // id of the timeline item whose form is open in the Schedule tab
  let guestQuery = '';   // search text in the Guests tab
  let guestEvent = 'all'; // event filter in the Guests tab: 'all' or an event id
  let guestSide = 'all';  // whose guests in the Guests tab: 'all', 'Me', 'Partner' or 'Both'
  const SUM = {}; // per-tab summary builders, filled in below

  // ---------- storage ----------
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return withDefaults(JSON.parse(raw));
    } catch (e) { /* ignore, fall back to seed */ }
    return migrate(seed());
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {
      alert('Could not save on this phone. Use Backup > Export to keep a copy of your data.');
    }
  }

  // Fill in missing parts of saved data, then bring it up to date without losing anything.
  // The version is kept from the saved data so older saves are recognised and upgraded.
  function withDefaults(d) {
    return migrate({ ...seed(), ...d, version: d.version });
  }

  function migrate(d) {
    if ((d.version || 1) < 2) {
      d.events = d.events.map((e) =>
        e.id === 'ev1' ? { ...e, short: 'Aiburobhaat, Godh bharai & Sagai' }
          : e.id === 'ev2' ? { ...e, short: 'Briddhi, Gaye Holud & Wedding' }
          : e);
      const have = new Set(d.tasks.map((t) => t.text));
      V2_TASKS.forEach((t) => { if (!have.has(t)) d.tasks.push({ id: uid(), text: t, due: '', done: false }); });
      d.version = 2;
    }
    if ((d.version || 1) < 3) {
      // Guests from the Guestlist sheet. Matched by name so nothing is added twice.
      const names = new Set(d.guests.map((g) => g.name));
      SHEET.guests.forEach(([name, cat, people]) => {
        if (names.has(name)) return;
        names.add(name);
        d.guests.push(newGuest({
          name, cat, people,
          rsvp: { ev1: 'Pending', ev2: 'Pending', ev3: 'Pending', ev4: 'Pending' },
        }));
      });
      // Run of Show from the Rituals sheet. Matched by event, time and item.
      const slots = new Set(d.schedule.map((s) => s.ev + '|' + s.time + '|' + s.item));
      SHEET.schedule.forEach(([ev, time, item, place, notes]) => {
        if (slots.has(ev + '|' + time + '|' + item)) return;
        d.schedule.push({ id: uid(), ev, time, item, place, notes });
      });
      // Ritual to-dos. Matched by text.
      const taskTexts = new Set(d.tasks.map((t) => t.text));
      SHEET.tasks.forEach(([text, due]) => {
        if (taskTexts.has(text)) return;
        d.tasks.push({ id: uid(), text, due, done: false });
      });
      d.version = 3;
    }
    if ((d.version || 1) < 4) {
      // Bharat's guest list. Matched by name so nothing is added twice.
      const names = new Set(d.guests.map((g) => g.name));
      (SHEET.bharatGuests || []).forEach(([name, cat, people]) => {
        if (names.has(name)) return;
        names.add(name);
        d.guests.push(newGuest({
          name, cat, people, side: 'Partner',
          rsvp: { ev1: 'Pending', ev2: 'Pending', ev3: 'Pending', ev4: 'Pending' },
        }));
      });
      // Room plan, saved as a note. Added once.
      if (SHEET.rooms && !d.notes.some((n) => n.title === 'Room plan')) {
        d.notes.push({ id: uid(), kind: 'Travel', title: 'Room plan', text: SHEET.rooms });
      }
      d.version = 4;
    }
    if ((d.version || 1) < 5) {
      // The 23 Feb reception is cancelled: remove it and its to-dos, RSVPs and budget group.
      d.events = d.events.filter((e) => e.id !== 'ev4');
      d.guests.forEach((g) => { if (g.rsvp) delete g.rsvp.ev4; });
      const reception = new Set(['Confirm Delhi venue for 23 Feb reception', 'Set the budget for the 23 Feb reception']);
      d.tasks = d.tasks.filter((t) => !reception.has(t.text));
      // Budget lines that were in the Delhi group move to "Travel & other" so no money goes missing.
      d.budget.forEach((b) => { if (b.group === 'del') b.group = 'oth'; });
      d.groups = d.groups.filter((g) => g.id !== 'del');
      d.version = 5;
    }
    if ((d.version || 1) < 6) {
      // Imported guests were all set to Pending for every event, which made every event show the
      // whole list as invited. Only the wedding day (21 Feb) is a Pending invite now; the rest are
      // Not invited. Guests whose RSVP was changed by hand are left alone.
      d.guests.forEach((g) => {
        if (g.rsvp && g.rsvp.ev1 === 'Pending' && g.rsvp.ev3 === 'Pending') {
          g.rsvp.ev1 = 'Not invited';
          g.rsvp.ev3 = 'Not invited';
        }
      });
      // The main Guestlist is Asmita's. It was imported as "Both", so tag those names as Asmita's.
      const mine = new Set(SHEET.guests.map(([name]) => name));
      d.guests.forEach((g) => { if (mine.has(g.name) && (g.side || 'Both') === 'Both') g.side = 'Me'; });
      d.version = 6;
    }
    return d;
  }

  // ---------- helpers ----------
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : 0; };
  const sum = (arr, k) => arr.reduce((t, x) => t + num(x[k]), 0);
  // Headcount: each guest card can stand for several people.
  const people = (g) => (g.people == null ? 1 : num(g.people));
  const ppl = (list) => list.reduce((t, g) => t + people(g), 0);
  const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  // "14:30" -> "2:30 PM"
  const fmtTime = (t) => {
    const [h, m] = t.split(':').map(Number);
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  };
  const dayStr = (iso) => iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const dayShort = (e) => dayStr(e.date).replace(/ \d{4}$/, '');
  const today0 = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };
  const dayDiff = (iso) => Math.round((new Date(iso + 'T00:00:00') - today0()) / 86400000);
  const rsvp = (g, evId) => (g.rsvp && g.rsvp[evId]) || 'Not invited';
  const evLabel = (e) => dayShort(e) + ' · ' + e.short;
  const groupOpts = () => S.groups.map((g) => [g.id, g.name]);
  const empty = (t) => `<p class="empty">${t}</p>`;
  const setPath = (o, path, v) => {
    const ks = path.split('.');
    let t = o;
    ks.slice(0, -1).forEach((k) => { t[k] = t[k] || {}; t = t[k]; });
    t[ks[ks.length - 1]] = v;
  };

  // ---------- form pieces ----------
  const opts = (list, cur) => list.map((o) => {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('');
  const field = (label, html) => `<label class="fld"><span>${esc(label)}</span>${html}</label>`;
  const sel = (c, id, f, list, cur) => `<div class="selwrap"><select data-c="${c}" data-id="${id}" data-f="${f}">${opts(list, cur)}</select></div>`;
  const inp = (c, id, f, val, o = {}) => {
    const type = o.type || 'text';
    const isNum = type === 'number';
    const shown = isNum && !val ? '' : (val ?? '');
    return `<input type="${type}"${isNum ? ' step="any" inputmode="decimal" data-n="1"' : ''}` +
      ` class="${o.cls || ''}" data-c="${c}" data-id="${id}" data-f="${f}"` +
      `${o.list ? ` list="${o.list}"` : ''} placeholder="${esc(o.ph || '')}" value="${esc(shown)}">`;
  };
  const addBtn = (c, label) => `<button class="add" data-add="${c}" type="button">+ ${label}</button>`;
  const delBtn = (c, id) => `<button class="del" data-del="${c}" data-id="${id}" type="button">Delete</button>`;

  // ---------- Guests ----------
  const guestCard = (g) => `
    <article class="card">
      <div class="head">${inp('guests', g.id, 'name', g.name, { ph: 'Guest name', cls: 'name' })}</div>
      <div class="grid2">
        ${field('Whose guest', sel('guests', g.id, 'side', SIDES, g.side))}
        ${field('Category', sel('guests', g.id, 'cat', GUEST_CATS, g.cat))}
      </div>
      <div class="grid2">
        ${field('People in this party', inp('guests', g.id, 'people', g.people, { type: 'number', ph: '1' }))}
        ${field('Phone', inp('guests', g.id, 'phone', g.phone, { type: 'tel', ph: 'Optional' }))}
      </div>
      <p class="label">RSVP for each event</p>
      <div class="grid2">
        ${S.events.map((e) => field(dayShort(e), sel('guests', g.id, 'rsvp.' + e.id, RSVP_OPTS, rsvp(g, e.id)))).join('')}
      </div>
      ${field('Meal', sel('guests', g.id, 'meal', MEALS, g.meal))}
      ${field('Dietary notes / allergies', inp('guests', g.id, 'diet', g.diet, { ph: 'e.g. no onion or garlic' }))}
      <div class="grid2">
        ${field('Travel', sel('guests', g.id, 'travel', TRAVEL, g.travel))}
        ${field('Stay / hotel', inp('guests', g.id, 'stay', g.stay, { ph: 'Hotel and room' }))}
      </div>
      <div class="grid2">
        ${field('Arrives', inp('guests', g.id, 'arrive', g.arrive, { type: 'date' }))}
        ${field('Leaves', inp('guests', g.id, 'leave', g.leave, { type: 'date' }))}
      </div>
      <button class="donebtn" data-open="${g.id}" type="button">Done</button>
    </article>`;

  // One line per guest in the overall list. Tapping a line opens its form below it.
  const rowInner = (g) => {
    const chips = S.events.map((e) => {
      const s = rsvp(g, e.id);
      return `<span class="chip ${s.toLowerCase().replace(/ /g, '-')}">${esc(dayShort(e))} ${esc(s)}</span>`;
    }).join('');
    const n = people(g);
    return `<span class="gname">${esc(g.name || '(no name yet)')}</span>
      <span class="gmeta"><span class="side side-${esc(g.side || 'Both')}">${esc(sideName(g))}</span> · ${esc(g.cat)} · ${n} ${n === 1 ? 'person' : 'people'}</span>
      <span class="chips">${chips}</span>`;
  };

  const guestRow = (g) => {
    const open = openGuest === g.id;
    return `<div class="gitem ${open ? 'open' : ''}">
      <button type="button" class="grow-row" data-open="${g.id}" aria-expanded="${open}">${rowInner(g)}</button>
      ${open ? guestCard(g) : ''}
    </div>`;
  };

  function guestListHTML() {
    const q = guestQuery;
    const list = [...S.guests]
      .filter((g) => !q || (g.name || '').toLowerCase().includes(q))
      .filter((g) => guestSide === 'all' || (g.side || 'Both') === guestSide)
      .filter((g) => guestEvent === 'all' || rsvp(g, guestEvent) !== 'Not invited')
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return list.map(guestRow).join('') ||
      empty(q ? 'No guests match that search.' : 'No guests yet. Tap "Add guest" to start.');
  }

  function guestsView() {
    const options = [['all', 'All events'], ...S.events.map((e) => [e.id, evLabel(e)])];
    const sideOpts = [['all', 'Asmita and Bharat'], ...SIDES];
    return `<section><div id="sum"></div>${addBtn('guests', 'Add guest')}
      <div class="grid2">
        <div class="selwrap search"><select id="gSide" aria-label="Whose guests">${opts(sideOpts, guestSide)}</select></div>
        <div class="selwrap search"><select id="gEvent" aria-label="Show guests for">${opts(options, guestEvent)}</select></div>
      </div>
      <input type="search" id="gSearch" class="search" placeholder="Search guests" value="${esc(guestQuery)}">
      <div id="glist">${guestListHTML()}</div></section>`;
  }

  SUM.guests = () => {
    const rows = S.events.map((e) => {
      const coming = S.guests.filter((g) => rsvp(g, e.id) === 'Coming');
      const pending = ppl(S.guests.filter((g) => rsvp(g, e.id) === 'Pending'));
      const cm = ppl(coming);
      const notComing = ppl(S.guests.filter((g) => rsvp(g, e.id) === 'Not coming'));
      const invited = pending + cm + notComing;
      return `<tr>
        <td>${esc(dayShort(e))}</td>
        <td>${inp('events', e.id, 'expected', e.expected, { type: 'number', ph: '-', cls: 'mini' })}</td>
        <td>${invited}</td><td>${cm}</td><td>${pending}</td><td>${notComing}</td>
      </tr>`;
    }).join('');
    const helpNeeded = S.guests.filter((g) => g.travel === 'Need help').length;
    return `<div class="card">
      <h3>Headcount by event</h3>
      <p class="muted small">Counts are people, not cards. Invited = Pending + Coming + Not coming. Coming counts only guests whose RSVP for that event is set to Coming.</p>
      <div class="scroll"><table>
        <tr><th>Event</th><th>Expected</th><th>Invited</th><th>Coming</th><th>Pending</th><th>Not coming</th></tr>
        ${rows}
      </table></div>
      <h3 style="margin-top:14px">Whose guests</h3>
      <table>
        <tr><th>Side</th><th>Cards</th><th>People</th><th>Coming on 21 Feb</th></tr>
        ${['Me', 'Partner', 'Both'].map((s) => {
          const list = S.guests.filter((g) => (g.side || 'Both') === s);
          const wed = ppl(list.filter((g) => rsvp(g, 'ev2') === 'Coming'));
          return `<tr><td>${esc(SIDE_NAME[s])}</td><td>${list.length}</td><td>${ppl(list)}</td><td>${wed}</td></tr>`;
        }).join('')}
      </table>
      <p class="muted small">Total guest cards: ${S.guests.length}. Total people: ${ppl(S.guests)}. Need travel help: ${helpNeeded}.</p>
    </div>`;
  };

  // ---------- Budget ----------
  function budgetCard(b) {
    return `
    <article class="card">
      <div class="head">${inp('budget', b.id, 'item', b.item, { ph: 'What is it? e.g. Mandap deposit', cls: 'name' })}${delBtn('budget', b.id)}</div>
      <div class="grid2">
        ${field('Event group', sel('budget', b.id, 'group', groupOpts(), b.group))}
        ${field('Category', inp('budget', b.id, 'cat', b.cat, { ph: 'Pick or type', list: 'catlist' }))}
      </div>
      <div class="grid2">
        ${field('Planned ₹', inp('budget', b.id, 'planned', b.planned, { type: 'number', ph: '0' }))}
        ${field('Actual ₹', inp('budget', b.id, 'actual', b.actual, { type: 'number', ph: '0' }))}
      </div>
    </article>`;
  }

  function budgetView() {
    return `<section><div id="sum"></div>
      <datalist id="catlist">${BUDGET_CATS.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      ${addBtn('budget', 'Add expense')}
      ${S.budget.map(budgetCard).join('') || empty('No expenses yet. Tap "Add expense" to start.')}</section>`;
  }

  SUM.budget = () => {
    const rows = S.groups.map((g) => {
      const items = S.budget.filter((b) => b.group === g.id);
      const planned = sum(items, 'planned');
      const actual = sum(items, 'actual');
      const over = g.cap && planned > g.cap;
      return `<tr class="${over ? 'bad' : ''}">
        <td>${esc(g.name)}</td>
        <td>${inp('groups', g.id, 'cap', g.cap, { type: 'number', ph: 'Not set', cls: 'mini' })}</td>
        <td>${inr(planned)}</td><td>${inr(actual)}</td>
        <td>${g.cap ? inr(g.cap - actual) : '-'}</td>
      </tr>`;
    }).join('');
    const byCat = {};
    S.budget.forEach((b) => {
      const k = b.cat || 'Uncategorised';
      byCat[k] = byCat[k] || { p: 0, a: 0 };
      byCat[k].p += num(b.planned);
      byCat[k].a += num(b.actual);
    });
    const catRows = Object.entries(byCat).sort((x, y) => y[1].p - x[1].p)
      .map(([k, v]) => `<tr><td>${esc(k)}</td><td>${inr(v.p)}</td><td>${inr(v.a)}</td></tr>`).join('');
    return `
      <div class="card">
        <h3>By event group</h3>
        <div class="scroll"><table>
          <tr><th>Group</th><th>Budget cap</th><th>Planned</th><th>Spent</th><th>Left</th></tr>
          ${rows}
        </table></div>
        <p class="muted small">Leave the cap blank if you have not decided it yet.</p>
      </div>
      <div class="card">
        <h3>By category</h3>
        ${catRows ? `<div class="scroll"><table><tr><th>Category</th><th>Planned</th><th>Spent</th></tr>${catRows}</table></div>`
          : '<p class="muted small">Add expenses below to see totals by category.</p>'}
      </div>`;
  };

  // ---------- Vendors ----------
  function vendorCard(v) {
    return `
    <article class="card">
      <div class="head">${inp('vendors', v.id, 'name', v.name, { ph: 'Vendor name', cls: 'name' })}${delBtn('vendors', v.id)}</div>
      <div class="grid2">
        ${field('Type', inp('vendors', v.id, 'cat', v.cat, { ph: 'Caterer', list: 'vcatlist' }))}
        ${field('Event group', sel('vendors', v.id, 'group', groupOpts(), v.group))}
      </div>
      <div class="grid2">
        ${field('Contact person', inp('vendors', v.id, 'contact', v.contact, { ph: 'Name' }))}
        ${field('Phone', inp('vendors', v.id, 'phone', v.phone, { type: 'tel' }))}
      </div>
      ${field('Email', inp('vendors', v.id, 'email', v.email, { type: 'email' }))}
      <div class="grid2">
        ${field('Quote ₹', inp('vendors', v.id, 'quote', v.quote, { type: 'number', ph: '0' }))}
        ${field('Paid so far ₹', inp('vendors', v.id, 'paid', v.paid, { type: 'number', ph: '0' }))}
      </div>
      <div class="grid2">
        ${field('Payment status', sel('vendors', v.id, 'status', VENDOR_STATUS, v.status))}
        <p class="bal" data-bal="${v.id}">Balance: ${inr(num(v.quote) - num(v.paid))}</p>
      </div>
      ${field('Notes', inp('vendors', v.id, 'notes', v.notes, { ph: 'Terms, dates, what was agreed' }))}
    </article>`;
  }

  function vendorsView() {
    return `<section><div id="sum"></div>
      <datalist id="vcatlist">${VENDOR_CATS.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      ${addBtn('vendors', 'Add vendor')}
      ${S.vendors.map(vendorCard).join('') || empty('No vendors yet. Tap "Add vendor" to start.')}</section>`;
  }

  SUM.vendors = () => {
    const quotes = sum(S.vendors, 'quote');
    const paid = sum(S.vendors, 'paid');
    const due = S.vendors.reduce((t, v) => t + Math.max(0, num(v.quote) - num(v.paid)), 0);
    const counts = VENDOR_STATUS.map((s) => `${s}: ${S.vendors.filter((v) => v.status === s).length}`).join(' · ');
    return `<div class="card stats">
        <div><span>Total quotes</span><b>${inr(quotes)}</b></div>
        <div><span>Paid</span><b>${inr(paid)}</b></div>
        <div><span>Still to pay</span><b class="${due > 0 ? 'warn' : ''}">${inr(due)}</b></div>
      </div>
      <p class="muted small">${counts}</p>`;
  };

  // ---------- To-do ----------
  function taskCard(t) {
    const overdue = !t.done && t.due && dayDiff(t.due) < 0;
    return `
    <article class="card task ${t.done ? 'done' : ''}">
      <label class="check"><input type="checkbox" data-c="tasks" data-id="${t.id}" data-f="done" ${t.done ? 'checked' : ''}></label>
      <div class="grow">
        ${inp('tasks', t.id, 'text', t.text, { ph: 'What needs doing?', cls: 'name' })}
        <div class="row">
          ${inp('tasks', t.id, 'due', t.due, { type: 'date' })}
          ${overdue ? '<span class="tag">Overdue</span>' : ''}
          ${delBtn('tasks', t.id)}
        </div>
      </div>
    </article>`;
  }

  function todoView() {
    const list = [...S.tasks].sort((a, b) => (a.done - b.done) || (a.due || '9999').localeCompare(b.due || '9999'));
    return `<section><div id="sum"></div>${addBtn('tasks', 'Add task')}
      ${list.map(taskCard).join('') || empty('Nothing on the list. Tap "Add task".')}</section>`;
  }

  SUM.tasks = () => {
    const open = S.tasks.filter((t) => !t.done).length;
    const overdue = S.tasks.filter((t) => !t.done && t.due && dayDiff(t.due) < 0).length;
    return `<div class="card stats">
      <div><span>Open</span><b>${open}</b></div>
      <div><span>Done</span><b>${S.tasks.length - open}</b></div>
      <div><span>Overdue</span><b class="${overdue ? 'warn' : ''}">${overdue}</b></div>
    </div>`;
  };

  // ---------- Schedule ----------
  function scheduleCard(s) {
    return `
    <article class="card">
      <div class="head">${inp('schedule', s.id, 'item', s.item, { ph: 'e.g. Haldi begins', cls: 'name' })}${delBtn('schedule', s.id)}</div>
      <div class="grid2">
        ${field('Day', sel('schedule', s.id, 'ev', S.events.map((e) => [e.id, evLabel(e)]), s.ev))}
        ${field('Time', inp('schedule', s.id, 'time', s.time, { type: 'time' }))}
      </div>
      ${field('Place', inp('schedule', s.id, 'place', s.place, { ph: 'Room or area' }))}
      ${field('Notes', inp('schedule', s.id, 'notes', s.notes, { ph: 'Optional' }))}
    </article>`;
  }

  // One item on the timeline: a dot on the rail, the time, and the item. Tap it to edit.
  function timelineItem(s) {
    const open = openItem === s.id;
    return `<div class="tl-item ${open ? 'open' : ''}">
      <span class="tl-dot" aria-hidden="true"></span>
      <button type="button" class="tl-row" data-sopen="${s.id}" aria-expanded="${open}">
        <span class="tl-time">${s.time ? esc(fmtTime(s.time)) : 'Time tbc'}</span>
        <span class="tl-title">${esc(s.item || '(untitled)')}</span>
        ${s.place ? `<span class="tl-place">${esc(s.place)}</span>` : ''}
      </button>
      ${open ? scheduleCard(s) : ''}
    </div>`;
  }

  function scheduleView() {
    const evIdx = (id) => S.events.findIndex((e) => e.id === id);
    const list = [...S.schedule].sort((a, b) => (evIdx(a.ev) - evIdx(b.ev)) || (a.time || '99:99').localeCompare(b.time || '99:99'));
    const days = S.events.map((e) => {
      const items = list.filter((s) => s.ev === e.id);
      if (!items.length) return '';
      return `<h3 class="day">${esc(dayStr(e.date))} · ${esc(e.short)}</h3>
        <div class="timeline">${items.map(timelineItem).join('')}</div>`;
    }).join('');
    return `<section>${addBtn('schedule', 'Add timeline item')}
      <button class="donebtn" id="shareBtn" type="button">Share guest info (WhatsApp, text)</button>
      <p class="muted small">Shares the times and places only. Notes stay private.</p>
      <p class="muted small">Tap an item to edit it. Fill in times as you confirm them with vendors and family.</p>
      ${days || empty('No timeline yet. Tap "Add timeline item".')}</section>`;
  }

  // ---------- Notes (inspiration, travel, website, registry) ----------
  function noteCard(n) {
    return `
    <article class="card">
      <div class="head">${inp('notes', n.id, 'title', n.title, { ph: 'Title', cls: 'name' })}${delBtn('notes', n.id)}</div>
      ${field('Type', sel('notes', n.id, 'kind', NOTE_KINDS, n.kind))}
      ${field('Text or link', `<textarea rows="3" data-c="notes" data-id="${n.id}" data-f="text" placeholder="Write or paste">${esc(n.text)}</textarea>`)}
    </article>`;
  }

  function notesView() {
    return `<section>${addBtn('notes', 'Add note')}
      <p class="muted small">Inspiration, travel details, your wedding website and gift registry links. Paste the links here.</p>
      ${S.notes.map(noteCard).join('') || empty('No notes yet. Tap "Add note".')}</section>`;
  }

  // ---------- Overview ----------
  function overviewView() {
    const open = S.tasks.filter((t) => !t.done);
    const overdue = open.filter((t) => t.due && dayDiff(t.due) < 0).length;
    const next = open.filter((t) => t.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4)
      .map((t) => `<li>${esc(t.text)} <span class="muted">${esc(dayStr(t.due))}</span></li>`).join('');
    const due = S.vendors.reduce((t, v) => t + Math.max(0, num(v.quote) - num(v.paid)), 0);
    const events = S.events.map((e) => {
      const coming = ppl(S.guests.filter((g) => rsvp(g, e.id) === 'Coming'));
      return `<div class="card ev">
        <div><b>${esc(dayStr(e.date))}</b> <span class="muted">· ${esc(e.place)}</span></div>
        <div>${esc(e.short)}</div>
        <div class="muted small">Coming ${coming}${e.expected ? ` of ~${e.expected} expected` : ''}</div>
      </div>`;
    }).join('');
    const budget = S.groups.map((g) => {
      const items = S.budget.filter((b) => b.group === g.id);
      return `<div class="line"><span>${esc(g.name)}</span>
        <span>${inr(sum(items, 'actual'))} spent${g.cap ? ' of ' + inr(g.cap) : ''}</span></div>`;
    }).join('');
    return `<section>
      <div class="card hero"><b>${countdownText()}</b><span>First event: 20 Feb 2027, Kolkata</span></div>
      <h2>Events</h2>${events}
      <h2>Budget</h2><div class="card">${budget}</div>
      <h2>To-do</h2>
      <div class="card">
        <div class="line"><span>Open tasks</span><b>${open.length}</b></div>
        <div class="line"><span>Overdue</span><b class="${overdue ? 'warn' : ''}">${overdue}</b></div>
        ${next ? `<ul class="next">${next}</ul>` : ''}
      </div>
      <h2>Vendors</h2>
      <div class="card"><div class="line"><span>Still to pay</span><b>${inr(due)}</b></div></div>
      <p class="muted small">Your data is saved only on this phone. Use Backup, then Export, now and then.</p>
    </section>`;
  }

  function countdownText() {
    const d = dayDiff(WEDDING_ISO);
    if (d > 0) return `${d} days to go`;
    if (d === 0) return 'Today is the day!';
    return 'The wedding has started';
  }

  // ---------- rendering ----------
  const VIEWS = { overview: overviewView, guests: guestsView, budget: budgetView, vendors: vendorsView, todo: todoView, schedule: scheduleView, notes: notesView };

  function refreshSummary() {
    const el = $('#sum');
    if (el && SUM[tab]) el.innerHTML = SUM[tab]();
  }

  function render() {
    $('#tabs').innerHTML = TABS.map(([k, l, icon]) =>
      `<button type="button" data-tab="${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>` +
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>` +
      `<span>${l}</span></button>`).join('');
    $('#view').innerHTML = VIEWS[tab]();
    $('#countdown').textContent = countdownText();
    refreshSummary();
  }

  function applyTheme() {
    const t = S.theme || 'auto';
    if (t === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
    $('#themeBtn').textContent = t[0].toUpperCase() + t.slice(1);
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; render(); window.scrollTo(0, 0); return; }
    if (t.dataset.open) {
      // Open or close a guest's form. Opening scrolls the guest's line to the top of the screen.
      openGuest = openGuest === t.dataset.open ? null : t.dataset.open;
      render();
      if (openGuest) {
        const row = document.querySelector(`button[data-open="${openGuest}"]`);
        if (row) row.scrollIntoView({ block: 'start' });
      }
      return;
    }
    if (t.dataset.sopen) {
      openItem = openItem === t.dataset.sopen ? null : t.dataset.sopen;
      render();
      if (openItem) {
        const row = document.querySelector(`button[data-sopen="${openItem}"]`);
        if (row) row.scrollIntoView({ block: 'center' });
      }
      return;
    }
    if (t.dataset.add) {
      const c = t.dataset.add;
      const rec = NEW[c]();
      S[c].push(rec);
      if (c === 'guests') { openGuest = rec.id; guestEvent = 'all'; guestSide = 'all'; guestQuery = ''; }
      if (c === 'schedule') openItem = rec.id;
      save(); render();
      if (c === 'guests') {
        const row = document.querySelector(`button[data-open="${rec.id}"]`);
        if (row) row.scrollIntoView({ block: 'start' });
      }
      return;
    }
    if (t.dataset.del) {
      if (!confirm('Delete this entry?')) return;
      const c = t.dataset.del;
      S[c] = S[c].filter((x) => x.id !== t.dataset.id);
      if (c === 'guests') openGuest = null;
      save(); render(); return;
    }
    switch (t.id) {
      case 'themeBtn': {
        const order = ['auto', 'light', 'dark'];
        S.theme = order[(order.indexOf(S.theme || 'auto') + 1) % 3];
        save(); applyTheme(); break;
      }
      case 'backupBtn': $('#backupDlg').showModal(); break;
      case 'closeBackup': $('#backupDlg').close(); break;
      case 'exportBtn': exportData(); break;
      case 'shareBtn': shareInfo(); break;
      case 'importBtn': $('#importFile').click(); break;
    }
  });

  // Search box in the Guests tab: filter the list without redrawing the page.
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'gSearch') return;
    guestQuery = e.target.value.trim().toLowerCase();
    const list = $('#glist');
    if (list) list.innerHTML = guestListHTML();
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'importFile') { importFile(el); return; }
    if (el.id === 'gSide') {
      guestSide = el.value;
      const list = $('#glist');
      if (list) list.innerHTML = guestListHTML();
      return;
    }
    if (el.id === 'gEvent') {
      guestEvent = el.value;
      const list = $('#glist');
      if (list) list.innerHTML = guestListHTML();
      return;
    }
    const c = el.dataset && el.dataset.c;
    if (!c) return;
    const rec = (S[c] || []).find((x) => x.id === el.dataset.id);
    if (!rec) return;
    const f = el.dataset.f;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.dataset.n) {
      if (el.value.trim() === '') v = (f === 'cap' || f === 'expected') ? null : 0;
      else v = num(el.value);
    } else v = el.value;
    setPath(rec, f, v);
    save();
    if (c === 'vendors') {
      const b = document.querySelector(`[data-bal="${rec.id}"]`);
      if (b) b.textContent = 'Balance: ' + inr(num(rec.quote) - num(rec.paid));
    }
    if (c === 'guests') {
      // Keep the guest's line in the list up to date while typing.
      const line = document.querySelector(`button[data-open="${rec.id}"]`);
      if (line) line.innerHTML = rowInner(rec);
    }
    const live = el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && ['text', 'number', 'email', 'tel'].includes(el.type));
    if (live) refreshSummary(); else render();
  });

  // ---------- share guest info ----------
  // Builds a plain-text schedule (times and places only) and opens the share sheet,
  // so it can go to WhatsApp or any other app. Notes and costs are not included.
  async function shareInfo() {
    const lines = ['Wedding schedule'];
    S.events.forEach((e) => {
      lines.push('', `${dayStr(e.date)} · ${e.place}`, e.short);
      S.schedule
        .filter((s) => s.ev === e.id && s.time)
        .sort((a, b) => a.time.localeCompare(b.time))
        .forEach((s) => lines.push(`${fmtTime(s.time)}  ${s.item}${s.place ? ' (' + s.place + ')' : ''}`));
    });
    const text = lines.join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Wedding schedule', text });
      } else {
        await navigator.clipboard.writeText(text);
        alert('Schedule copied. Paste it into WhatsApp.');
      }
    } catch (err) { /* share sheet closed or not available */ }
  }

  // ---------- backup ----------
  function exportData() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'wedding-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function importFile(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const d = JSON.parse(reader.result);
        if (!Array.isArray(d.guests) || !Array.isArray(d.events)) throw new Error('bad file');
        if (!confirm('Replace everything on this phone with this backup?')) return;
        S = withDefaults(d);
        save(); applyTheme(); render();
        $('#backupDlg').close();
        alert('Backup restored.');
      } catch (err) {
        alert('That file is not a valid wedding planner backup.');
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file);
  }

  // ---------- start ----------
  S = load();
  save();
  applyTheme();
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  }
})();
