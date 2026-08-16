/* ============================================================================
 * content.js — ALL site copy lives here.
 *
 * Edit this file to change the bio, projects, links, and boot flavor text.
 * boot.js / terminal.js only read from window.SITE, so you never have to
 * touch command logic or animation logic to update what the site says.
 * ========================================================================== */

window.SITE = (function () {
  var HANDLE = "eljaysee";
  var HOST = "post-mortem.sys";
  var PROMPT = HANDLE + "@" + HOST + ":~$";

  /* Phosphor colour themes, cycled by the `theme` command / HUD button. */
  var THEMES = [
    { id: "green", label: "GREEN" },
    { id: "amber", label: "AMBER" },
    { id: "ice", label: "ICE" },
  ];

  /* --------------------------------------------------------------------------
   * BOOT SCRIPT — typed out on load.
   *   { type: "line",  text, kind, wait }   types out char-by-char after `wait`
   *   { type: "burst", text, kind, wait }   appears instantly after `wait`
   *   { type: "glitch", corrupt, text, wait } corrupts, holds, then resolves
   *   { type: "pause", ms }                 silent pause, no line
   * `wait` is deliberately uneven — bursts read fast, others hang like a real POST.
   * ------------------------------------------------------------------------ */
  var BOOT_SCRIPT = [
    { type: "burst", text: "POST_MORTEM.SYS — BUILD 2.0.7", kind: "brand", wait: 120 },
    { type: "burst", text: "══════════════════════════════════════", kind: "divider", wait: 90 },

    { type: "line", text: "cold boot initiated — do not switch off; it feeds on that.", kind: "dim", wait: 260 },

    { type: "line", text: "POST: CMOS battery ................... VOLATILE", kind: "info", wait: 180 },
    { type: "line", text: "POST: real-time clock ............... 03:33 (permanently)", kind: "info", wait: 120 },
    { type: "line", text: "POST: memory check 65536K ........... [ OK ]", kind: "ok", wait: 150 },
    {
      type: "glitch",
      corrupt: "POST: memory check 65537K ........... [ ▓▒░ SIGFAULT ▒▓░ ]",
      text: "POST: memory check 65537K ........... [ OK ] (error dismissed; it was being dramatic)",
      wait: 420,
    },
    { type: "line", text: "POST: sector 0x2A — owner located ... [ OK ]", kind: "ok", wait: 130 },

    { type: "line", text: "MOUNT /dev/soul ..................... [ OK ] 1 deferred write", kind: "info", wait: 190 },
    { type: "line", text: "MOUNT /dev/regret ................... [ SKIPPED ] read-only", kind: "dim", wait: 110 },
    { type: "line", text: "LOAD KERNEL: post-mortem.sys ........ [ OK ]", kind: "ok", wait: 240 },

    { type: "line", text: "AUDIT: hope ......................... [ NOT FOUND ]", kind: "info", wait: 150 },
    { type: "line", text: "AUDIT: caffeine ..................... [ CRITICAL ]", kind: "warn", wait: 110 },
    { type: "line", text: "AUDIT: coffee daemon ................ [ RESPONDING ]", kind: "ok", wait: 100 },
    { type: "line", text: "ETH0: link up ....................... 1000BASE-T", kind: "ok", wait: 130 },

    {
      type: "glitch",
      corrupt: "checksum: portfolio.img .......... [ ██▓▒ CORRUPT ▒▓██ ]",
      text: "checksum: portfolio.img .......... [ OK ] signature matches the dead",
      wait: 500,
    },

    { type: "line", text: "FIREWALL ............................ PARANOID (acceptable)", kind: "dim", wait: 160 },
    { type: "line", text: "swap ................................ DISABLED (we commit)", kind: "dim", wait: 120 },
    { type: "line", text: "swap: personality ................... ENABLED (unavoidable)", kind: "warn", wait: 130 },
    { type: "line", text: "WARNING: 1 ghost detected on bus 0 .. tolerated", kind: "warn", wait: 340 },

    { type: "line", text: "HANDOFF: /dev/tty1 .................. [ READY ]", kind: "ok", wait: 200 },

    { type: "pause", ms: 260 },
    { type: "burst", text: "SIGNAL RECOVERED — ACCESS GRANTED", kind: "brand", wait: 60 },
  ];

  /* --------------------------------------------------------------------------
   * PROJECTS — shown by `projects` / `ls`, `cd <slug>`, `open <slug>`.
   * ------------------------------------------------------------------------ */
  var PROJECTS = [
    {
      slug: "moundle",
      name: "moundle",
      url: "https://eljaysee.github.io/moundle",
      desc: "A daily word puzzle that refuses to stay buried. Same five letters you know, except the machine is judging you.",
      tags: ["puzzle", "daily", "web"],
    },
    {
      slug: "landing",
      name: "home page",
      url: "https://eljaysee.github.io/landing/",
      desc: "A landing page to make me seem like a regular human.",
      tags: ["webdev", "portfolio", "web"],
    },
    {
      slug: "pwdgen",
      name: "pwdgen",
      url: "https://github.com/eljaysee/pwdgen",
      desc: "A quick and dirty password generator. For when you don't trust what's in front of you.",
      tags: ["passwordgen", "js", "webdev"],
    },
    {
      slug: "post-mortem",
      name: "post-mortem.sys",
      url: "#",
      desc: "This site. A portfolio pretending to be a dead machine, rebuilt nightly from spare parts.",
      tags: ["portfolio", "terminal", "site"],
    },
  ];

  var CONTACT = {
    email: "lewisjamesdev@protonmail.com",
    emailHref: "mailto:lewisjamesdev@protonmail.com",
    github: "https://github.com/eljaysee",
    githubLabel: "github.com/eljaysee",
  };

  /* --------------------------------------------------------------------------
   * TERMINAL ENTRY HELPERS
   * Entry shape: { kind: "text"|"link"|"blank"|"divider", text, href?, tone? }
   * ------------------------------------------------------------------------ */
  function t(text, tone) { return { kind: "text", text: text, tone: tone }; }
  function blank() { return { kind: "blank", text: "" }; }
  function link(text, href) { return { kind: "link", text: text, href: href }; }
  function divider(text) { return { kind: "divider", text: text }; }

  var HELP = [
    t("AVAILABLE COMMANDS", "brand"),
    blank(),
    t("  help          this list", "dim"),
    t("  about         who is running this box", "dim"),
    t("  whoami        the short version", "dim"),
    t("  projects      selected work          (aliases: ls, ls projects)", "dim"),
    t("  open <slug>   open a project in a new tab  (alias: cd)", "dim"),
    t("  contact       where to find me       (alias: links)", "dim"),
    t("  theme         cycle phosphor: green → amber → ice", "dim"),
    t("  sound         toggle the machine hum", "dim"),
    t("  clear         wipe scrollback        (alias: cls)", "dim"),
    t("  boot          replay the boot sequence", "dim"),
    t("  echo <text>   the machine speaks", "dim"),
    blank(),
    t("easter eggs are not documented. that is the point.", "dim"),
  ];

  var ABOUT = [
    t("> cat about.txt", "dim"),
    blank(),
    t(HANDLE + " — full-time IT gremlin, part-time troubleshooter\nof machines and moods."),
    blank(),
    t("I split my time between creating projects and keeping the servers\nunderneath them alive, which means I write both the fun part and the\npart that wakes me at 3 a.m. I care about feel, systems, and the tiny\ndetails that make a thing read as intentional rather than accidental."),
    blank(),
    t("Currently building small, strange, playable things — and the\ninfrastructure that keeps them from falling over."),
    blank(),
    t("If you're a recruiter, a studio, or a human with a weird problem:\nthe contact command is not a trap. Usually.", "dim"),
  ];

  var WHOAMI = [
    t(HANDLE, "accent"),
    t("uid=666(operator) gid=1(ghost) groups=1(ghost),27(video),1000(night-shift)", "dim"),
    t("home=/dev/null  shell=/bin/zsh (we both know it's bash)", "dim"),
    t("mood=industrial  uptime=too long  sleep=deferred", "dim"),
  ];

  var UNAME = HOST + " 2.0.7-generic #66 SMP dead-on-arrival x86_64";

  var WELCOME = [
    t("POST_MORTEM.SYS — signal recovered", "brand"),
    divider("══════════════════════════════════════"),
    t("welcome, operator. the machine remembers you.", "dim"),
    t('type "help" to see what it can do.', "dim"),
    blank(),
  ];

  var SKIPPED = [
    t("POST_MORTEM.SYS — boot aborted (operator requested)", "brand"),
    divider("══════════════════════════════════════"),
    t("signal recovered anyway. the machine is patient.", "dim"),
    t('type "help" to see what it can do.', "dim"),
    blank(),
  ];

  return {
    handle: HANDLE, host: HOST, prompt: PROMPT,
    themes: THEMES,
    bootScript: BOOT_SCRIPT,
    projects: PROJECTS,
    contact: CONTACT,
    help: HELP, about: ABOUT, whoami: WHOAMI, uname: UNAME,
    welcome: WELCOME, skipped: SKIPPED,
    t: t, blank: blank, link: link, divider: divider,
  };
})();
