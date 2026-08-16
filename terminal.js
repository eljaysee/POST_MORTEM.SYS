(function () {
  "use strict";

  var SITE = window.SITE;
  var t = SITE.t, blank = SITE.blank, link = SITE.link;

  function findProject(slug) {
    slug = String(slug || "").toLowerCase().replace(/\/$/, "");
    return SITE.projects.find(function (p) { return p.slug === slug; });
  }

  var COMMANDS = {};

  COMMANDS.help = function () { return { entries: SITE.help }; };
  COMMANDS.about = function () { return { entries: SITE.about }; };
  COMMANDS.whoami = function () { return { entries: SITE.whoami }; };

  function listProjects() {
    var entries = [t("projects/", "dim"), blank()];
    SITE.projects.forEach(function (p) {
      entries.push(t("  " + p.name, "accent"));
      entries.push(t("      " + p.desc, "dim"));
      entries.push(t("      tags: " + p.tags.join(" · "), "dim"));
    });
    entries.push(blank());
    entries.push(t('open <slug> to launch · "contact" for everything else', "dim"));
    return { entries: entries };
  }

  COMMANDS.projects = listProjects;
  COMMANDS.ls = listProjects;

  function openProject(args, ctx) {
    var slug = (args[0] || "").toLowerCase().replace(/\/$/, "");

    if (!slug) return listProjects();

    if (slug === ".." || slug === "~") {
      return {
        entries: [
          t("you're already at the root of the machine.", "dim"),
          t("there is nowhere to go.", "dim"),
        ]
      };
    }

    var project = findProject(slug);

    if (!project) {
      return {
        entries: [
          t("cd: no such directory: " + args[0], "fail"),
          t('try "projects" to see what is actually here.', "dim"),
        ]
      };
    }

    ctx.openUrl(project.url);

    return {
      entries: [
        t("launching " + project.name + " in a new tab...", "ok"),
        t("  " + project.url, "dim"),
      ]
    };
  }

  COMMANDS.open = openProject;
  COMMANDS.cd = openProject;

  COMMANDS.cat = function (args) {
    var file = args[0];

    if (!file) {
      return {
        entries: [
          t("cat: nothing to read. the machine waits.", "dim")
        ]
      };
    }

    if (file === "about.txt") {
      return { entries: SITE.about };
    }

    var project = findProject(file.replace(/\.txt$/, ""));

    if (project) {
      return {
        entries: [
          t("# " + project.name, "accent"),
          t(project.desc),
          t("tags: " + project.tags.join(" · "), "dim"),
          t("url:  " + project.url, "dim"),
        ]
      };
    }

    return {
      entries: [
        t("cat: " + file + ": no such file", "fail")
      ]
    };
  };

  function contact() {
    var c = SITE.contact;
    var entries = [
      t("CONTACT", "brand"),
      blank(),
      link("  email      " + c.email, c.emailHref),
      link("  github     " + c.githubLabel, c.github),
    ];

    // Only show LinkedIn if it actually exists.
    if (c.linkedin && c.linkedinLabel) {
      entries.push(link("  linkedin   " + c.linkedinLabel, c.linkedin));
    }

    entries.push(blank());
    entries.push(
      t("response time: fast for humans, instant for machines.", "dim")
    );

    return { entries: entries };
  }

  COMMANDS.contact = contact;
  COMMANDS.links = contact;

  COMMANDS.theme = function (args, ctx) {
    var next = ctx.cycleTheme();

    var label = (
      SITE.themes.filter(function (th) {
        return th.id === next;
      })[0] || {}
    ).label || "GREEN";

    return {
      entries: [
        t("phosphor shifted to " + label.toLowerCase() + ".", "ok")
      ]
    };
  };

  COMMANDS.sound = function (args, ctx) {
    var on = ctx.toggleSound();

    return {
      entries: [
        t("machine hum: " + (on ? "ENABLED" : "MUTED") + ".", "ok")
      ]
    };
  };

  function bootReplay() {
    return {
      entries: [
        t("reinitializing...", "dim")
      ],
      replayBoot: true
    };
  }

  COMMANDS.boot = bootReplay;
  COMMANDS.reboot = bootReplay;

  COMMANDS.clear = function () {
    return { entries: [], clear: true };
  };

  COMMANDS.cls = function () {
    return { entries: [], clear: true };
  };

  COMMANDS.echo = function (args) {
    return {
      entries: [
        t(args.join(" ") || "(silence)")
      ]
    };
  };

  COMMANDS.date = function () {
    return {
      entries: [
        t(new Date().toString())
      ]
    };
  };

  COMMANDS.uname = function () {
    return {
      entries: [
        t(SITE.uname)
      ]
    };
  };

  COMMANDS.who = function () {
    return {
      entries: [
        t("ghost     pts/0    03:33   (:0)"),
        t(
          SITE.handle +
          "      pts/1    now     (" +
          SITE.host +
          ")",
          "accent"
        ),
      ]
    };
  };

  COMMANDS.neofetch = function () {
    return {
      entries: [
        t("        ▄▄▄▄▄▄▄▄        " + SITE.handle + "@" + SITE.host),
        t("       █  0 0  █        OS: post-mortem.sys 2.0.7"),
        t("       █   ▲   █        Shell: bash pretending to be zsh"),
        t("        ▀▀▀▀▀▀▀▀        Uptime: too long"),
        t("                       Memory: 65537K (unexplained)"),
      ]
    };
  };


  /* ========================================================================
   * EASTER EGGS
   * ====================================================================== */

  COMMANDS.sudo = function () {
    return {
      entries: [
        t("[sudo] password for " + SITE.handle + ":"),
        t("authentication failed.", "warn"),
        t("nice try.", "dim"),
        blank(),
        t("sudo: permission denied.", "fail"),
        t("reason: you're not the protagonist.", "dim"),
      ]
    };
  };


  COMMANDS.coffee = function () {
    return {
      entries: [
        t("COFFEE DAEMON STATUS", "brand"),
        blank(),
        t("service: caffeine.service"),
        t("status: active (barely)", "ok"),
        t("cups consumed: ████████████████ 16", "warn"),
        blank(),
        t("BREWING... [ OK ]", "ok"),
        t("1 pot dispatched to /dev/mouth.", "dim"),
        t("recommended action: absolutely not another one.", "dim"),
      ]
    };
  };


  COMMANDS.rm = function (args) {
    var target = args.join(" ");

    if (target === "-rf /" || target === "-fr /" || target === "/") {
      return {
        entries: [
          t("rm: refusing to delete /", "fail"),
          t("that would be irresponsible.", "warn"),
          blank(),
          t("the machine is already dead.", "dim"),
          t("and you do not have permission to make it deader.", "dim"),
        ]
      };
    }

    return {
      entries: [
        t("rm: " + (target || "missing operand") + ": permission denied", "fail"),
        t("nice try. the machine is already dead.", "dim"),
      ]
    };
  };


  COMMANDS.ghost = function () {
    return {
      entries: [
        t('the ghost on bus 0 says: "stop checking the uptime."', "dim"),
        t('"you know how long."', "dim"),
      ]
    };
  };


  COMMANDS.ping = function () {
    return {
      entries: [
        t("PING post-mortem.sys", "brand"),
        blank(),
        t(
          "64 bytes from localhost: icmp_seq=1 ttl=64 time=0.042 ms",
          "ok"
        ),
        t(
          "64 bytes from localhost: icmp_seq=2 ttl=64 time=0.013 ms",
          "ok"
        ),
        t(
          "64 bytes from localhost: icmp_seq=3 ttl=64 time=0.666 ms",
          "ok"
        ),
        blank(),
        t("--- post-mortem.sys ping statistics ---", "dim"),
        t("3 packets transmitted, 3 received, 0% packet loss", "dim"),
        blank(),
        t("something is definitely listening.", "warn"),
      ]
    };
  };


  COMMANDS.matrix = function () {
    return {
      entries: [
        t("wake up, " + SITE.handle + "...", "brand"),
        blank(),
        t("01001110 01101111 00100000 01101111 01101110 01100101"),
        t("01110011 01101000 01101111 01110101 01101100 01100100"),
        t("01100010 01100101 01100001 01100010 01101100 01100101"),
        t("01110100 01101111 01110011 01100101 01100101"),
        blank(),
        t("there is no spoon.", "dim"),
      ]
    };
  };


  COMMANDS["42"] = function () {
    return {
      entries: [
        t("42", "brand"),
        blank(),
        t("the machine pauses.", "dim"),
        t("the machine knows.", "dim"),
        t("the machine refuses to elaborate.", "dim"),
      ]
    };
  };


  COMMANDS.hello = function () {
    return {
      entries: [
        t("hello, " + SITE.handle + ".", "brand"),
        blank(),
        t("i was wondering when you'd try talking to me.", "dim"),
        t("most operators just type 'help'.", "dim"),
        t("boring.", "warn"),
      ]
    };
  };

  COMMANDS.hi = COMMANDS.hello;


  COMMANDS.hack = function () {
    return {
      entries: [
        t("initialising social-engineering.exe ...", "dim"),
        t("bypassing firewall ................ [ OK ]", "ok"),
        t("brute forcing mainframe ........... [ OK ]", "ok"),
        t("stealing snacks ................... [ OK ]", "ok"),
        blank(),
        t("ACCESS GRANTED", "brand"),
        blank(),
        t("wait.", "warn"),
        t("this is just a portfolio.", "dim"),
      ]
    };
  };


  COMMANDS.secret = function () {
    return {
      entries: [
        t("you found something that wasn't supposed to be here.", "brand"),
        blank(),
        t("there is no secret.", "dim"),
        t("there was never a secret.", "dim"),
        blank(),
        t("stop looking.", "warn"),
        t("seriously.", "warn"),
      ]
    };
  };


  COMMANDS["whois"] = function (args) {
    var target = args[0];

    if (!target) {
      return {
        entries: [
          t("whois: missing operand", "fail"),
          t("usage: whois <operator>", "dim"),
        ]
      };
    }

    if (
      target.toLowerCase() === SITE.handle.toLowerCase() ||
      target.toLowerCase() === "eljaysee"
    ) {
      return {
        entries: [
          t("WHOIS " + SITE.handle, "brand"),
          blank(),
          t("Handle:       " + SITE.handle),
          t("Status:       wanted by several cron jobs"),
          t("Occupation:   IT gremlin"),
          t("Location:     somewhere near /dev/null"),
          t("Uptime:       classified"),
          t("Coffee:       yes"),
          t("Sleep:        pending"),
          blank(),
          t("Record appears to be alive.", "ok"),
          t("This is considered suspicious.", "warn"),
        ]
      };
    }

    return {
      entries: [
        t("whois: " + target + ": no record found", "fail"),
        t("try looking up the operator instead.", "dim"),
      ]
    };
  };


  COMMANDS.konami = function () {
    return {
      entries: [
        t("↑ ↑ ↓ ↓ ← → ← → B A", "brand"),
        blank(),
        t("KONAMI PROTOCOL ACCEPTED", "ok"),
        t("developer mode: mostly unchanged.", "dim"),
        t("you just wanted to see if it worked.", "dim"),
      ]
    };
  };


  COMMANDS.shutdown = function () {
    return {
      entries: [
        t("shutdown: refusing request.", "warn"),
        blank(),
        t("there is still unfinished work in /home/" + SITE.handle + ".", "dim"),
        t("the machine has decided you are not done yet.", "dim"),
        blank(),
        t("nice try, operator.", "brand"),
      ]
    };
  };


  function exit() {
    return {
      entries: [
        t("there is no exit. the machine keeps what it boots.", "dim")
      ]
    };
  }

  COMMANDS.exit = exit;
  COMMANDS.quit = exit;
  COMMANDS.logout = exit;


  /* ========================================================================
   * UNKNOWN COMMAND
   * ====================================================================== */

  function unknown(cmd) {
    return {
      entries: [
        t(cmd + ": command not found", "fail"),
        t(
          'type "help" for the list of things this machine will do.',
          "dim"
        ),
      ]
    };
  }


  var COMMAND_NAMES = Object.keys(COMMANDS);


  function execute(raw, ctx) {
    var trimmed = raw.trim();

    if (!trimmed) {
      return { entries: [] };
    }

    var tokens = trimmed.split(/\s+/);
    var cmd = tokens[0].toLowerCase();
    var args = tokens.slice(1);

    var handler = COMMANDS[cmd];

    if (handler) {
      return handler(args, ctx);
    }

    return unknown(cmd);
  }


  window.Terminal = {
    execute: execute,
    COMMAND_NAMES: COMMAND_NAMES
  };

})();