/* Portfolio assistant: answers questions about Joellen using the info on this site.
   Works on any static host (no server, no API key).
   To use a real AI model, set AI_ENDPOINT to YOUR OWN backend/proxy URL that accepts
   POST {message, history} and returns {reply}. Never put an API key in this file. */
(function () {
  var AI_ENDPOINT = "";
  var SITE = "https://zentu09.github.io/walang-tulog/Codes/Template/index.html#home";

  var KB = [
    { k: ["letter", "jar"], a: "Online Letter Jar: a website where multiple users can write letters and keep them in a virtual jar to read later. Built with HTML, CSS, JavaScript.", go: ["#projects", "Projects"] },
    { k: ["quiz", "reviewer", "leaderboard"], a: "Quiz & Reviewer Maker: create your own quizzes or reviewers and play them like a game, with leaderboards to compare scores. Built with HTML, CSS, JavaScript.", go: ["#projects", "Projects"] },
    { k: ["ping", "pong"], a: "Ping Pong Game: a simple browser-based ping pong game built with HTML, CSS, JavaScript.", go: ["#projects", "Projects"] },
    { k: ["grade", "computer"], a: "Grade Computer: a tool that computes grades from entered scores, built with HTML, CSS, JavaScript.", go: ["#projects", "Projects"] },
    { k: ["java", "sorter", "record", "csv"], a: "Class Record Sorter: a Java program that sorts class records and searches within them, based on uploaded CSV files.", go: ["#projects", "Projects"] },
    { k: ["floor", "packet", "tracer", "network layout", "configuration"], a: "Networking Project: a floor plan with a network layout and device configurations, made in Cisco Packet Tracer.", go: ["#projects", "Projects"] },
    { k: ["project", "built", "made", "portfolio work", "work"], a: "Joellen has six projects: Online Letter Jar, Quiz & Reviewer Maker, Ping Pong Game, Grade Computer, a Java Class Record Sorter, and a Networking floor plan with device configurations. Ask about any of them for details.", go: ["#projects", "Projects"] },
    { k: ["sleep", "research", "study", "thesis", "paper", "finding"], a: "Research: \"Sleep Study: A Web-Based Data Visualization of Sleep Habits and Its Relationship to Academic Performance\", a team study with a website. Joellen did survey and data analysis and wrote the paper. Key finding: sleep does not have much impact on academic performance.", go: ["#research", "Research"], link: [SITE, "Visit the study website"] },
    { k: ["credly", "badge", "cisco", "certif"], a: "Joellen has 3 verified Credly badges from Cisco Networking Academy: Networking Basics (Aug 24, 2026), HTML Essentials (Apr 21, 2026), and Python Essentials 1 (Sep 30, 2025).", go: ["#skills", "Skills & badges"] },
    { k: ["skill", "tech", "language", "tool", "stack", "know", "python", "html", "css", "javascript"], a: "Skills: web development (HTML, CSS, JavaScript), programming (Java, Python, problem solving), networking (IPv4, protocols, network elements, Packet Tracer), tools (GitHub, Google Docs/Excel, Colab), research (surveys, data analysis), plus teamwork, communication and time management.", go: ["#skills", "Skills"] },
    { k: ["school", "universit", "education", "course", "degree", "study at", "graduat", "college", "program"], a: "Joellen is studying BS Computer Science (Specialization in Data Science) at University of Perpetual Help System DALTA, Philippines. 2025 to present, expected graduation 2030.", go: ["#education", "Education"] },
    { k: ["experience", "seminar", "comprehension"], a: "Experience so far: school seminars and a national-level reading and listening comprehension test.", go: ["#experience", "Experience"] },
    { k: ["contact", "email", "mail", "phone", "number", "github", "reach", "hire", "intern", "collab", "available", "open to"], a: "Joellen is open to collaboration and internships. Email: villafloresjoellen@gmail.com. Phone: +63 962 138 2643. GitHub: github.com/v-code-alt.", go: ["#contact", "Contact"] },
    { k: ["interest", "game dev", "ai dev", "hobby", "goal"], a: "Interests: web development, game development, and AI development. Goal: grow into a software or web developer who builds technology that solves real problems.", go: ["#about", "About"] },
    { k: ["who", "about", "yourself", "joellen", "introduce", "student", "name"], a: "Joellen Villaflores is a 2nd year BS Computer Science student (Data Science specialization) at University of Perpetual Help System DALTA in the Philippines. She enjoys web, game and AI development, and is open to projects and collaboration.", go: ["#about", "About"] },
    { k: ["hello", "hi ", "hey", "help", "what can"], a: "Hi! I can tell you about Joellen's skills, projects, Credly badges, research, education and contact details. Try one of the buttons below." }
  ];
  var CHIPS = ["Who is Joellen?", "Skills", "Projects", "Credly badges", "Research", "Contact"];
  var FALLBACK = "I can only answer questions about Joellen's portfolio. Try asking about her skills, projects, Credly badges, research, education, or how to contact her.";

  function localReply(q) {
    q = " " + q.toLowerCase() + " ";
    var best = null, top = 0;
    KB.forEach(function (e) {
      var s = 0;
      e.k.forEach(function (w) {
        w = w.trim();
        /* short keywords must be whole words, so "hi" does not match "this" */
        var hit = w.length <= 3 ? new RegExp("\\b" + w + "\\b").test(q) : q.indexOf(w) > -1;
        if (hit) s += w.length > 4 ? 2 : 1;
      });
      if (s > top) { top = s; best = e; }
    });
    return best || { a: FALLBACK };
  }

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt) n.textContent = txt;
    return n;
  }

  var fab = el("button", "ai-fab", "Ask me");
  fab.type = "button";
  fab.setAttribute("aria-expanded", "false");
  fab.setAttribute("aria-controls", "ai-panel");
  var panel = el("div", "ai-panel"); // a div, so the page's global "section" styles do not apply
  panel.setAttribute("role", "dialog");
  panel.id = "ai-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Portfolio assistant");
  var head = el("div", "ai-head");
  head.appendChild(el("strong", "", "Portfolio Assistant"));
  var close = el("button", "ai-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close assistant");
  head.appendChild(close);
  var log = el("div", "ai-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  var chips = el("div", "ai-chips");
  var form = el("form", "ai-form");
  var input = el("input");
  input.type = "text";
  input.placeholder = "Ask about my skills, projects...";
  input.setAttribute("aria-label", "Your question");
  input.autocomplete = "off";
  var send = el("button", "ai-send", "Send");
  send.type = "submit";
  form.appendChild(input);
  form.appendChild(send);
  [head, log, chips, form].forEach(function (n) { panel.appendChild(n); });
  document.body.appendChild(panel);
  document.body.appendChild(fab);

  var history = [];

  function addMsg(text, who, extra) {
    var m = el("div", "ai-msg ai-" + who);
    m.appendChild(el("p", "", text));
    if (extra && extra.link) {
      var a = el("a", "ai-action", extra.link[1] + " ↗");
      a.href = extra.link[0]; a.target = "_blank"; a.rel = "noopener";
      m.appendChild(a);
    }
    if (extra && extra.go) {
      var b = el("a", "ai-action", "Go to " + extra.go[1] + " ↓");
      b.href = extra.go[0];
      b.addEventListener("click", function () { if (window.innerWidth < 700) toggle(false); });
      m.appendChild(b);
    }
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
  }

  function ask(q) {
    q = q.trim();
    if (!q) return;
    addMsg(q, "user");
    history.push({ role: "user", content: q });
    var typing = el("div", "ai-msg ai-bot ai-typing", "Typing...");
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;

    function done(r) {
      typing.remove();
      addMsg(r.a, "bot", r);
      history.push({ role: "assistant", content: r.a });
    }
    if (AI_ENDPOINT) {
      fetch(AI_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q, history: history }) })
        .then(function (res) { return res.json(); })
        .then(function (d) { done({ a: d.reply || FALLBACK }); })
        .catch(function () { done(localReply(q)); });
    } else {
      setTimeout(function () { done(localReply(q)); }, 450);
    }
  }

  function toggle(open) {
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    if (open) { input.focus(); } else { fab.focus(); }
  }

  CHIPS.forEach(function (c) {
    var b = el("button", "ai-chip", c);
    b.type = "button";
    b.addEventListener("click", function () { ask(c); });
    chips.appendChild(b);
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); input.value = ""; });
  fab.addEventListener("click", function () { toggle(panel.hidden); });
  close.addEventListener("click", function () { toggle(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) toggle(false); });

  addMsg("Hi! I'm the portfolio assistant. Ask me about Joellen's skills, projects, badges, research, or how to reach her.", "bot");
})();