"use strict";

const lessons = {
  0: {
    nav: "اجرای کل سیستم", title: "سه سناریوی یکپارچه", code: "UIAP-DSS",
    intro: "ببینید یک درخواست چگونه از کنترل‌کننده وارد می‌شود، بین ماژول‌ها حرکت می‌کند و به نتیجه می‌رسد.",
    flow: [["A · زمان‌بندی", "گروپ‌های ۶ و ۷ شرایط را می‌سنجند، گروپ ۴ جدول را می‌سازد و گروپ‌های ۳ و ۱۰ بهترین تخصیص معتبر را انتخاب می‌کنند."],
           ["B · بسته‌شدن اتاق", "گروپ‌های ۸ و ۹ احتمال دسترسی را برآورد می‌کنند. زمان‌بند و رتبه‌بندی گزینه‌ها را به برنامه‌ریز گروپ ۵ می‌رسانند."],
           ["C · تداخل و مسیر", "دو صنف در وقت‌های متفاوت از لابراتوار استفاده می‌کنند و گروپ ۲ مسیر رفت‌وآمد استاد را پیدا می‌کند."]],
    note: "زنجیرهٔ اجرا در نسخهٔ یکپارچه از کد واقعی ماژول‌ها استفاده می‌کند. نمونه‌های هر گروپ را جداگانه هم می‌توانید باز کنید.",
    cases: [["allocation", "A · تعیین اتاق برای AI501"], ["closure", "B · بسته‌شدن اتاق و دو نتیجهٔ رزرو"],
            ["no-fallback", "B · بسته‌شدن اتاق بدون پشتیبان"], ["conflict", "C · تداخل لابراتوار و مسیر استاد"]],
  },
  1: {
    nav: "کنترل‌کننده", title: "کنترل‌کنندهٔ عامل", code: "schedule_class",
    intro: "درخواست از کجا وارد پروژه می‌شود و چه کسی آن را به ماژول درست می‌فرستد؟",
    flow: [["ورودی", "نوع کار، اطلاعات مورد نیاز و context شامل نسخهٔ داده دریافت می‌شود."],
           ["پردازش", "کنترل‌کننده قالب درخواست را بررسی می‌کند و درخواست معتبر زمان‌بندی را به گروپ ۴ می‌فرستد."],
           ["خروجی", "نتیجهٔ زمان‌بند برمی‌گردد. درخواست ناقص پیش از فراخوانی ماژول رد می‌شود."]],
    note: "درخواست کامل جدول خام به گروپ ۴ می‌رسد. نمونهٔ چندمرحله‌ای با اطلاعات مشترک و هماهنگی چند گروپ اجرا می‌شود.",
    cases: [["valid", "درخواست کامل زمان‌بندی"], ["invalid", "درخواست بدون context"], ["workflow", "زمان‌بندی چندمرحله‌ای از طریق گروپ ۱"], ["planner", "فراخوانی برنامه‌ریز گروپ ۵ از گروپ ۱"]],
  },
  2: {
    nav: "جست‌وجوی مسیر", title: "مسیر‌یابی در محوطه", code: "BFS · UCS · A*",
    intro: "سه روش را روی یک نقشه امتحان کنید و ببینید کدام مسیر و چه هزینه‌ای برمی‌گردد.",
    flow: [["ورودی", "نقاط و هزینهٔ راه‌های بین آن‌ها، نقطهٔ آغاز و مقصد، و راه‌های بسته."],
           ["پردازش", "BFS تعداد اتصال‌ها را کمینه می‌کند. UCS هزینهٔ واقعی تا این لحظه را مقایسه می‌کند. A* یک تخمین تا مقصد را هم در نظر می‌گیرد."],
           ["خروجی", "فهرست نقاط مسیر، هزینه و تعداد گره‌های بررسی‌شده. وقتی مسیر قطع باشد no_solution برمی‌گردد."]],
    note: "در اجرای آزمایشگاه، هر سه تابع گروپ ۲ مستقیماً روی گراف پروژه اجرا می‌شوند.",
    cases: [["compare", "مقایسهٔ سه مسیر از Gate تا B3"], ["blocked", "همهٔ خروجی‌های دروازه بسته‌اند"]],
  },
  3: {
    nav: "بهینه‌سازی تخصیص", title: "بهینه‌سازی اتاق‌های جدول", code: "Hill Climbing · SA",
    intro: "یک جدول معتبر می‌تواند بهتر شود. مقایسه کنید پیش از بهینه‌سازی چه اتاقی داشتیم و چه اتاقی انتخاب شد.",
    flow: [["ورودی", "جدول موجود، ساختمان‌های ترجیحی و یک seed برای تکرارپذیری اجرا."],
           ["پردازش", "Hill Climbing تغییرهای به‌صرفه را می‌پذیرد. Simulated Annealing گاهی یک حرکت بدتر را هم می‌پذیرد تا فرصت یافتن جواب بهتر داشته باشد."],
           ["خروجی", "تخصیص پیشنهادی، هزینهٔ قبل و بعد، و اندازه‌گیری هر دو روش در خروجی JSON."]],
    note: "در مثال، گروپ ۳ اتاق را عوض می‌کند و وقت هر جلسه را نگه می‌دارد؛ گزینه‌های جدید هنوز باید قیدهای سخت را رعایت کنند.",
    cases: [["improve", "دو جلسه در دو ساختمان"], ["ready", "دو جلسه در یک ساختمان"]],
  },
  4: {
    nav: "زمان‌بندی صنف‌ها", title: "ساخت جدول صنف‌ها", code: "CSP · MRV",
    intro: "با یک مجموعه صنف، استاد و اتاق، جدول بسازید یا ببینید یک تداخل ثابت چگونه تشخیص داده می‌شود.",
    flow: [["ورودی", "مضمون‌ها، تعداد جلسه، استادها، وقت‌ها، ظرفیت، تجهیزات و وقت‌های ثابت."],
           ["پردازش", "روش پایه انتخاب‌ها را به‌ترتیب امتحان می‌کند. MRV ابتدا جلسه با کمترین گزینه را می‌گیرد و انتخاب‌های ناسازگار آینده را زود حذف می‌کند."],
           ["خروجی", "یک اتاق و وقت برای هر جلسه، یا no_solution وقتی همهٔ قیدها یکجا برآورده نشوند."]],
    note: "برای مقایسهٔ تلاش جست‌وجو، تعداد انتخاب‌های بررسی‌شده را در دو روش نگاه کنید.",
    cases: [["enhanced", "زمان‌بندی با MRV"], ["basic", "زمان‌بندی با جست‌وجوی پایه"], ["conflict", "دو صنف در یک اتاق و وقت ثابت"]],
  },
  5: {
    nav: "برنامهٔ جایگزین", title: "برنامهٔ جایگزین صنف", code: "BFS · AND–OR",
    intro: "اتاق صنف AI501 بسته شده است. سناریو را اجرا کنید و قدم‌به‌قدم ببینید صنف چطور می‌تواند برگزار شود.",
    flow: [["ورودی", "وضعیت اولیهٔ صنف، هدف، اقدام‌ها، پیش‌شرط‌ها و پیامدهای هر اقدام."],
           ["پردازش", "ابتدا گزینه‌های گروپ ۴ و تأیید قواعد گروپ ۷ بررسی می‌شوند. رتبهٔ گروپ ۱۰ اولویت را تعیین می‌کند. بعد، برنامه‌ریز مسیر رسیدن به هدف را جست‌وجو می‌کند."],
           ["خروجی", "یک ترتیب اقدام یا برنامهٔ مشروط به نتیجهٔ رزرو. اگر حتی یک پیامد راهی تا هدف نداشته باشد، برنامهٔ تضمین‌شده وجود ندارد."]],
    note: "رزرو قطعی با BFS یک مسیر کوتاه می‌دهد. AND–OR هر دو شاخه را بررسی می‌کند. در این تمرین رتبه از نسبت چوکی خالی می‌آید؛ نمای کل سیستم پیش‌بینی زمانی را هم در نظر می‌گیرد.",
    cases: [["uncertain", "رزرو ممکن است رد شود"], ["certain", "رزرو از قبل قطعی است"], ["no-backup", "رزرو نامطمئن و اتاق پشتیبان بسته است"]],
  },
  6: {
    nav: "پایگاه دانش", title: "پرس‌وجو از پایگاه دانش", code: "query_knowledge",
    intro: "از واقعیت‌های ثبت‌شده بپرسید چه کسی درس می‌دهد یا اتاق چه تجهیزاتی دارد.",
    flow: [["ورودی", "یک گزارهٔ نام‌دار با آرگومان‌های معلوم یا متغیر؛ مثل teaches(?lecturer, AI501)."],
           ["پردازش", "نام گزاره و آرگومان‌ها با واقعیت‌های موجود تطبیق می‌خورند. دادهٔ ناسازگار با موجودیت‌های ثبت‌شده پذیرفته نمی‌شود."],
           ["خروجی", "واقعیت‌های مطابق و مقدار هر متغیر؛ مانند کد استاد یا نام تجهیزات."]],
    note: "این یک پرس‌وجو از واقعیت‌های موجود است. برای نتیجه‌گیری از قواعد، ماژول گروپ ۷ را باز کنید.",
    cases: [["lecturer", "استاد مضمون AI501 کیست؟"], ["equipment", "اتاق R101 چه تجهیزاتی دارد؟"], ["contradiction", "ثبت ظرفیت ناسازگار برای R101"]],
  },
  7: {
    nav: "قواعد و استنتاج", title: "استنتاج از قواعد دانشگاه", code: "Forward · Backward",
    intro: "آیا اتاق برای صنف مناسب است؟ ببینید پاسخ از کدام مقدمات و قواعد به دست می‌آید.",
    flow: [["ورودی", "واقعیت‌هایی مثل ظرفیت اتاق و تعداد محصلان، قواعد و یک سؤال مشخص."],
           ["پردازش", "استنتاج رو به جلو از واقعیت‌ها به نتیجه می‌رسد. رو به عقب از سؤال شروع می‌کند و دنبال مقدمات آن می‌گردد."],
           ["خروجی", "نتیجهٔ درست، نادرست یا نامعلوم، و قدم‌های اثباتی که ماژول ثبت کرده است."]],
    note: "نامعلوم یعنی شاهد کافی نداریم. نادرست یعنی شواهد کافی برای اثبات خلاف گزاره داریم.",
    cases: [["eligible", "اتاق مناسب"], ["unsuitable", "ظرفیت کمتر از تعداد محصلان"], ["unknown", "اتاق ناشناخته"], ["closure", "صنف به اتاق جایگزین نیاز دارد"]],
  },
  8: {
    nav: "تخمین دسترسی", title: "احتمال در دسترس بودن اتاق", code: "Bayesian Network",
    intro: "گزارش تعمیر را تغییر دهید و اثر آن را بر احتمال در دسترس بودن R101 ببینید.",
    flow: [["ورودی", "اتاق و شواهد جاری، مثل گزارش تعمیر یا اشغال بودن."],
           ["پردازش", "شبکهٔ بیزی اثر شواهد را بر احتمال اتاق محاسبه می‌کند. نمونه‌گیری وزن‌دار هم یک تخمین جدا برای مقایسه می‌دهد."],
           ["خروجی", "احتمال پیش از شواهد، احتمال پس از مشاهدهٔ شواهد، و جزئیات روش دقیق و تقریبی."]],
    note: "این برآورد بر اساس شواهد فعلی است. برای وضعیت نوبت بعدی، ماژول گروپ ۹ را ببینید.",
    cases: [["fault", "تعمیر گزارش شده است"], ["clear", "تعمیر گزارش نشده است"], ["no-evidence", "بدون گزارش تعمیر"]],
  },
  9: {
    nav: "پیش‌بینی زمانی", title: "پیش‌بینی وضعیت در وقت بعد", code: "Hidden Markov Model",
    intro: "چند گزارش پی‌درپی را مقایسه کنید و تفاوت وضعیت فعلی با نوبت بعدی را ببینید.",
    flow: [["ورودی", "تاریخچهٔ گزارش‌ها به ترتیب زمانی، حالت اولیه و احتمال تغییر بین حالت‌ها."],
           ["پردازش", "مدل مارکوف پنهان هر گزارش را با وضعیت احتمالی اتاق ترکیب می‌کند و سپس یک گام جلو می‌رود."],
           ["خروجی", "دو توزیع احتمالی برای اکنون و وقت بعد؛ آماده، اشغال یا غیرقابل استفاده."]],
    note: "گزارش مشاهده‌شده می‌تواند ناقص باشد. وضعیت واقعی اتاق در مدل از روی احتمال برآورد می‌شود.",
    cases: [["mixed", "گزارش‌های خالی، اشغال و خرابی"], ["faults", "سه گزارش پیاپی خرابی"], ["prior", "پیش‌بینی بدون تاریخچه"], ["evaluation", "مقایسه با پیش‌بینی ثابت"]],
  },
  10: {
    nav: "رتبه‌بندی گزینه‌ها", title: "امتیازدهی و انتخاب گزینه", code: "rank_options",
    intro: "ببینید چطور یک اتاق با امتیاز پایهٔ بالاتر، در صورت دسترسی نامطمئن، پایین‌تر رتبه می‌گیرد.",
    flow: [["ورودی", "گزینه‌ها، وزن معیارها، شرایط الزامی و در صورت نیاز احتمال دسترسی."],
           ["پردازش", "گزینهٔ ناقض شرط الزامی حذف می‌شود. امتیاز باقی‌مانده‌ها با وزن معیارها و در صورت وجود، احتمال دسترسی محاسبه می‌شود."],
           ["خروجی", "فهرست مرتب گزینه‌ها، پیشنهاد اول و دلیل رد گزینه‌های نامعتبر."]],
    note: "شرط سخت مانند ظرفیت کافی حذف‌شدنی نیست. امتیاز بالا جای آن را نمی‌گیرد.",
    cases: [["probability", "رتبه‌بندی با احتمال دسترسی"], ["certain", "رتبه‌بندی با امتیازهای پایه"]],
  },
};

const fa = new Intl.NumberFormat("fa-AF", {maximumFractionDigits: 3});
const percent = new Intl.NumberFormat("fa-AF", {style: "percent", maximumFractionDigits: 1});
const translate = {
  success: "موفق", no_solution: "راه‌حل ندارد", invalid_input: "ورودی ناقص", error: "خطا",
  "true": "درست", "false": "نادرست", unknown: "نامعلوم", both: "هر دو روش",
};
const titles = {
  check_room: "بررسی بسته‌بودن اتاق R103",
  reserve_alternative: "درخواست رزرو R101",
  reserve_backup: "رزرو اتاق پشتیبان R102",
  move_class_r101: "انتقال صنف به R101",
  move_class_r102: "انتقال صنف به R102",
};
const outcomes = {
  approved: "رزرو تأیید شد",
  denied: "رزرو رد شد",
  completed: "اجرای این اقدام",
};
const byId = (id) => document.getElementById(id);
const asText = (value) => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") return fa.format(value);
  if (typeof value === "boolean") return value ? "بله" : "خیر";
  return translate[value] ?? value;
};

function make(tag, text = "", className = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== "") el.textContent = text;
  return el;
}

function button(text, className, onClick) {
  const el = make("button", text, className);
  el.type = "button";
  el.addEventListener("click", onClick);
  return el;
}

function option(id, label) {
  const el = make("option", label);
  el.value = id;
  return el;
}

const state = {module: 5, request: null, plan: null, history: [], raw: {}};

function showLesson(number) {
  if (!lessons[number]) return;
  state.module = number;
  const lesson = lessons[number];
  byId("module-number").textContent = number === 0 ? "نسخهٔ یکپارچه" : "گروپ " + fa.format(number);
  byId("module-title").textContent = lesson.title;
  byId("module-intro").textContent = lesson.intro;
  byId("module-code").textContent = lesson.code;
  byId("module-select").value = number;
  for (const nav of byId("module-nav").children) {
    nav.setAttribute("aria-current", String(Number(nav.dataset.module) === number));
  }
  byId("module-flow").replaceChildren(...lesson.flow.map(([label, explanation], index) => {
    const item = make("li");
    const dot = make("span", fa.format(index + 1), "flow-index");
    dot.setAttribute("aria-hidden", "true");
    item.append(dot, make("h3", label), make("p", explanation));
    return item;
  }));
  byId("module-details").textContent = lesson.note;
  byId("case-select").replaceChildren(...lesson.cases.map(([id, label]) => option(id, label)));
  history.replaceState(null, "", "#group-" + number);
  loadDemo();
}

function status(text, className = "") {
  const el = byId("run-status");
  el.textContent = text;
  el.className = "status " + className;
}

async function loadDemo() {
  state.request?.abort();
  const request = new AbortController();
  state.request = request;
  const group = state.module;
  const scenario = byId("case-select").value;
  const output = byId("result");
  status("در حال اجرا");
  output.replaceChildren(make("p", "نمونه در حال اجرا است…", "result-note"));
  byId("raw-panel").hidden = true;
  byId("run-button").disabled = true;
  try {
    const response = await fetch("/api/demo/" + group + "/" + scenario, {signal: request.signal});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "نمونه اجرا نشد.");
    if (request !== state.request) return;
    status(asText(data.status), data.status);
    if (group === 5) {
      state.plan = data;
      state.history = [];
      renderPlanner();
    } else {
      renderGeneric(data);
    }
    showRaw(data);
  } catch (error) {
    if (error.name === "AbortError" || request !== state.request) return;
    status("خطا", "error");
    output.replaceChildren(make("p", error.message, "result-note error"));
  } finally {
    if (request === state.request) byId("run-button").disabled = false;
  }
}

function renderGeneric(data) {
  const output = byId("result");
  output.replaceChildren(make("p", data.note, "result-note"));
  const strip = make("div", "", "metric-strip");
  for (const [label, value] of data.cards) {
    const metric = make("div", "", "metric");
    metric.append(make("span", label), make("bdi", asText(value)));
    strip.append(metric);
  }
  output.append(strip);
  if (data.rows.length) {
    output.append(makeTable(data.columns, data.rows, [8, 9, 10].includes(state.module)));
  }
  if (data.comparison?.rows.length) {
    output.append(makeTable(data.comparison.columns, data.comparison.rows));
  }
  if (data.trace?.rows.length) {
    output.append(make("h3", "مسیر اجرا", "trace-title"), makeTable(data.trace.columns, data.trace.rows));
  }
}

function makeTable(columns, rows, probability = false) {
  const box = make("div", "", "table-wrap");
  const table = make("table", "", probability ? "prob-table" : "");
  const head = make("thead");
  const header = make("tr");
  for (const name of columns) {
    const th = make("th", name);
    th.scope = "col";
    header.append(th);
  }
  head.append(header);
  const body = make("tbody");
  for (const row of rows) {
    const tr = make("tr");
    for (const value of row) {
      const td = make("td");
      const text = asText(value);
      td.append(make(/^[a-z0-9?]/i.test(String(text)) ? "bdi" : "span", text));
      tr.append(td);
    }
    body.append(tr);
  }
  table.append(head, body);
  box.append(table);
  return box;
}

function plannerPosition(data) {
  const history = state.history;
  const result = data.result;
  if (result.conditional_policy) {
    const policy = result.conditional_policy;
    const node = policy.nodes[history.at(-1)?.next || policy.initial_node];
    return {current: node.state, action: node.action_id, choices: node.outcomes,
            ready: node.goal_reached};
  }
  const plan = result.plan ?? [];
  const current = history.at(-1)?.stateAfter ?? data.initial;
  const step = plan[history.length];
  return {current, action: step?.action_id, choices: step ? {[step.outcome]: {stateAfter: step.state_after}} : {},
          ready: current.class_can_proceed};
}

function renderPlanner(focus = false) {
  const data = state.plan;
  const output = byId("result");
  const step = plannerPosition(data);
  const invalid = data.status !== "success";
  const rooms = make("div", "", "room-strip");
  for (const room of data.rooms) {
    const card = make("div", "", "room");
    const current = step.current.room_id === room.room_id;
    const closed = room.status === "unavailable";
    const ranking = data.ranking.find((row) => row.room === room.room_id);
    card.classList.toggle("closed", closed);
    card.classList.toggle("chosen", current && !closed);
    card.append(make("bdi", room.room_id),
      make("span", (closed ? "بسته" : "گزینهٔ مجاز") + (current ? " · اتاق فعلی صنف" : "")),
      make("span", ranking ? "امتیاز گروپ ۱۰: " + percent.format(ranking.utility)
                          : "ظرفیت: " + fa.format(room.capacity) + " چوکی", "score"));
    rooms.append(card);
  }

  const policy = make("div", "", "policy");
  const heading = make("div", "", "policy-head");
  const method = data.result.algorithm === "bfs" ? "BFS" : "AND–OR";
  const caption = invalid ? "هیچ برنامهٔ تضمین‌شده‌ای وجود ندارد"
    : step.ready ? "به هدف رسیدیم: صنف برگزار می‌شود"
    : titles[step.action] ?? "اقدام بعدی";
  heading.append(make("h3", caption), make("bdi", method, "step-counter"));
  policy.append(heading);
  const stateText = (data.initial.course_id + " · دوشنبه ساعت ۹:۰۰"
    + " · " + fa.format(state.history.length) + " اقدام اجرا شد");
  policy.append(make("p", stateText));

  if (invalid) {
    policy.append(make("p", "اگر رزرو R101 رد شود، R102 هم بسته است. برنامه‌ریز به‌خاطر همین شاخه، پاسخ «راه‌حل ندارد» می‌دهد."));
  } else if (step.ready) {
    policy.append(make("p", "اتاق فعلی " + step.current.room_id + " است و class_can_proceed به true رسیده است."));
  } else {
    const meaning = {
      check_room: ["صنف هنوز در R103 است و وضعیت آن بررسی نشده.", "بسته‌بودن R103 برای گروپ ۵ تأیید می‌شود."],
      reserve_alternative: ["بسته‌بودن R103 بررسی شده و درخواست رزرو هنوز در انتظار است.",
        data.result.algorithm === "bfs" ? "رزرو R101 ثبت می‌شود." : "نتیجهٔ رزرو را انتخاب کنید تا شاخهٔ بعدی روشن شود."],
      reserve_backup: ["رزرو R101 رد شده و R102 مجاز است.", "رزرو R102 به‌عنوان پشتیبان ثبت می‌شود."],
      move_class_r101: ["رزرو R101 تأیید شده است.", "اتاق صنف R101 می‌شود و صنف می‌تواند برگزار شود."],
      move_class_r102: ["رزرو R102 تأیید شده است.", "اتاق صنف R102 می‌شود و صنف می‌تواند برگزار شود."],
    }[step.action];
    if (meaning) {
      const dl = make("dl");
      dl.append(make("dt", "پیش‌شرط"), make("dd", meaning[0]), make("dt", "اثر"), make("dd", meaning[1]));
      policy.append(dl);
    }
  }

  const controls = make("div", "", "controls");
  for (const [name, edge] of Object.entries(step.choices ?? {})) {
    controls.append(button(
      outcomes[name] ?? name, name === "denied" ? "secondary" : "primary",
      () => {
        state.history.push({action: step.action, name, next: edge.next_node, stateAfter: edge.stateAfter});
        renderPlanner(true);
      },
    ));
  }
  if (!invalid) {
    const back = button("یک قدم عقب", "quiet", () => {
      state.history.pop();
      renderPlanner(true);
    });
    back.disabled = !state.history.length;
    controls.append(back);
    policy.append(controls);
  }

  if (state.history.length) {
    const trace = make("ol", "", "trace");
    trace.setAttribute("aria-label", "اقدام‌های اجراشده");
    for (const entry of state.history) {
      const extra = entry.name === "completed" ? "" : " · " + outcomes[entry.name];
      trace.append(make("li", titles[entry.action] + extra));
    }
    policy.append(trace);
  }

  const handoff = make("div", "", "handoff");
  const feasible = data.rooms.slice(1).filter((_, index) => data.feasibility[index ? "backup" : "preferred"] === "success");
  const approved = data.rooms.slice(1).filter((room) => data.rule_status["eligible_in_slot(" + room.room_id + ", AI501, MON_09)"] === "true");
  for (const [group, summary] of [
    ["گروپ ۴", "گزینه‌های ممکن در همین وقت: " + (feasible.map((room) => room.room_id).join("، ") || "هیچ‌کدام")],
    ["گروپ ۷", "بسته‌بودن R103 بررسی شد. اتاق‌های بدیل تأییدشده: " + (approved.map((room) => room.room_id).join("، ") || "هیچ‌کدام")],
    ["گروپ ۱۰", "ترتیب بر اساس نسبت چوکی خالی: " + data.ranking.map(({room}) => room).join("، ")],
  ]) {
    const row = make("div", "", "handoff-row");
    row.append(make("strong", group), make("p", summary));
    handoff.append(row);
  }
  output.replaceChildren(rooms, policy, handoff);
  if (focus) controls.querySelector("button:enabled")?.focus();
}

function showRaw(data) {
  state.raw = {"درخواست": data.request, "پاسخ": data.response};
  if (data.handoff) state.raw["خروجی گروپ‌های ۴، ۷ و ۱۰"] = data.handoff;
  const tabs = byId("raw-switch");
  function select(key) {
    for (const tab of tabs.children) tab.setAttribute("aria-pressed", String(tab.textContent === key));
    byId("raw-content").textContent = JSON.stringify(state.raw[key], null, 2);
  }
  tabs.replaceChildren(...Object.keys(state.raw).map((key) => button(key, "quiet", () => select(key))));
  select("درخواست");
  byId("raw-panel").hidden = false;
}

for (const [number, lesson] of Object.entries(lessons)) {
  const btn = button("", "nav-item", () => showLesson(Number(number)));
  btn.dataset.module = number;
  btn.append(make("span", Number(number) === 0 ? "↳" : fa.format(number), "nav-num"), make("span", lesson.nav));
  byId("module-nav").append(btn);
  byId("module-select").append(option(number, Number(number) === 0 ? lesson.nav : "گروپ " + fa.format(number) + " · " + lesson.nav));
}
byId("run-button").addEventListener("click", loadDemo);
byId("case-select").addEventListener("change", loadDemo);
byId("module-select").addEventListener("change", (event) => showLesson(Number(event.target.value)));
const initialModule = location.hash.match(/^#group-(\d+)$/)?.[1];
showLesson(initialModule && lessons[initialModule] ? Number(initialModule) : 5);
