(function () {
  "use strict";

  var CAL = "https://cal.com/angel-delerme-tnr1ag/15min?embed=true&layout=month_view&theme=light";

  // ---- footer year ----
  document.getElementById("year").textContent = String(new Date().getFullYear());

  // ---- reveal on scroll ----
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("in");
    });
  }

  // ---- revenue leak calculator ----
  var caseInput = document.getElementById("calc-case");
  var missedInput = document.getElementById("calc-missed");
  var caseValue = document.getElementById("calc-value");
  var missedLabel = document.getElementById("calc-missed-label");
  var monthlyEl = document.getElementById("calc-monthly");
  var annualEl = document.getElementById("calc-annual");

  function money(n) {
    return "$" + n.toLocaleString("en-US");
  }

  function recalc() {
    var cv = Number(caseInput.value);
    var mi = Number(missedInput.value);
    // Industry averages: 87% hang up on voicemail; 20% of those would have booked.
    var monthly = Math.round(mi * 0.87 * 0.2 * cv * 4.33);
    var annual = monthly * 12;
    caseValue.textContent = money(cv);
    missedLabel.textContent = mi + " inquiries";
    monthlyEl.innerHTML = "-" + money(monthly) + " <span>/ month</span>";
    annualEl.textContent = "(-" + money(annual) + " / year walking out to competing clinics)";
  }

  caseInput.addEventListener("input", recalc);
  missedInput.addEventListener("input", recalc);
  recalc();

  // ---- video: swap poster for the YouTube player on click ----
  var playBtn = document.getElementById("video-play");
  playBtn.addEventListener("click", function () {
    var frame = document.getElementById("video-frame");
    var iframe = document.createElement("iframe");
    iframe.src =
      "https://www.youtube-nocookie.com/embed/WVsBW6eQobY?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    iframe.title = "How Local Practices Stay Visible & Booked 24/7 | AtlasBizNow";
    iframe.setAttribute(
      "allow",
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    );
    iframe.allowFullscreen = true;
    frame.innerHTML = "";
    frame.appendChild(iframe);
  });

  // ---- interactive simulator ----
  var simIdle = document.getElementById("sim-idle");
  var simTyping = document.getElementById("sim-typing");
  var simDelivered = document.getElementById("sim-delivered");
  var simStart = document.getElementById("sim-start");
  var simWait = document.getElementById("sim-wait");
  var simClaim = document.getElementById("sim-claim");
  var simReset = document.getElementById("sim-reset");
  var simTimer = null;

  function setSim(state) {
    simIdle.hidden = state !== "idle";
    simTyping.hidden = state !== "typing";
    simDelivered.hidden = state !== "delivered";
    simStart.hidden = state !== "idle";
    simWait.hidden = state !== "typing";
    simClaim.hidden = state !== "delivered";
    simReset.hidden = state !== "delivered";
  }

  simStart.addEventListener("click", function () {
    setSim("typing");
    window.clearTimeout(simTimer);
    simTimer = window.setTimeout(function () {
      setSim("delivered");
    }, 700);
  });

  simReset.addEventListener("click", function () {
    window.clearTimeout(simTimer);
    setSim("idle");
  });

  // ---- speed-to-lead demo call ----
  var SPEED_TO_LEAD_API = "https://mac-mini.tail6b6cdb.ts.net/api/webhook/speed-to-lead";
  var FALLBACK_PHONE = "+19525928527";
  var RATE_KEY = "abn_speed_to_lead_attempts";
  var COOLDOWN_MS = 15000;
  var WINDOW_MS = 900000;
  var MAX_PER_WINDOW = 2;
  var DIAL_SECONDS = 15;

  var form = document.getElementById("s2l-form");
  var nameInput = form.querySelector('input[name="name"]');
  var phoneInput = form.querySelector('input[name="phone"]');
  var submitBtn = document.getElementById("s2l-btn");
  var dialingBox = document.getElementById("s2l-dialing");
  var doneBox = document.getElementById("s2l-done");
  var errorBox = document.getElementById("s2l-error");
  var countEl = document.getElementById("s2l-count");
  var fillEl = document.getElementById("s2l-fill");
  var dialToEl = document.getElementById("s2l-dialto");
  var doneToEl = document.getElementById("s2l-doneto");
  var dialTimer = null;

  function readAttempts() {
    try {
      var raw = window.localStorage.getItem(RATE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter(function (n) {
            return typeof n === "number";
          })
        : [];
    } catch (err) {
      return [];
    }
  }

  function writeAttempts(list) {
    try {
      window.localStorage.setItem(RATE_KEY, JSON.stringify(list.slice(-20)));
    } catch (err) {
      /* storage unavailable; server-side limits still apply */
    }
  }

  function normalizePhone(input) {
    var digits = String(input).replace(/\D/g, "");
    if (digits.length === 10) return "+1" + digits;
    if (digits.length === 11 && digits.charAt(0) === "1") return "+" + digits;
    return null;
  }

  function displayPhone(e164) {
    var d = e164.replace(/\D/g, "").replace(/^1/, "");
    return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  }

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

  function clearError() {
    errorBox.textContent = "";
    errorBox.hidden = true;
  }

  function setBusy(busy) {
    nameInput.disabled = busy;
    phoneInput.disabled = busy;
    submitBtn.disabled = busy;
    submitBtn.textContent = busy ? "Starting call…" : "Call my phone";
  }

  function startCountdown() {
    var deadline = Date.now() + DIAL_SECONDS * 1000;
    dialingBox.hidden = false;
    doneBox.hidden = true;
    window.clearInterval(dialTimer);
    function tick() {
      var left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      countEl.firstChild.nodeValue = String(left);
      fillEl.style.transform = "scaleX(" + Math.max(left, 0) / DIAL_SECONDS + ")";
      if (left === 0) {
        window.clearInterval(dialTimer);
        dialingBox.hidden = true;
        doneToEl.textContent = dialToEl.textContent;
        doneBox.hidden = false;
      }
    }
    tick();
    dialTimer = window.setInterval(tick, 250);
  }

  function postOnce(payload) {
    var controller = new AbortController();
    var timer = window.setTimeout(function () {
      controller.abort();
    }, 12000);
    return fetch(SPEED_TO_LEAD_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: controller.signal
    }).finally(function () {
      window.clearTimeout(timer);
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (submitBtn.disabled) return;

    var cleanName = nameInput.value.trim();
    var e164 = normalizePhone(phoneInput.value);
    if (cleanName.length < 2) {
      showError("Enter your first name.");
      return;
    }
    if (!e164) {
      showError("Enter a 10-digit US mobile number.");
      return;
    }

    var now = Date.now();
    var attempts = readAttempts().filter(function (t) {
      return now - t < WINDOW_MS;
    });
    var last = attempts.length ? attempts[attempts.length - 1] : 0;
    if (last && now - last < COOLDOWN_MS) {
      var waitSec = Math.max(1, Math.ceil((COOLDOWN_MS - (now - last)) / 1000));
      showError("Dialing in progress. Please wait " + waitSec + "s before retrying.");
      return;
    }
    if (attempts.length >= MAX_PER_WINDOW) {
      showError("Demo limit reached (2 calls per 15 mins). Call us directly at (952) 592-8527.");
      return;
    }

    clearError();
    setBusy(true);
    doneBox.hidden = true;

    var payload = {
      client_id: "abn_internal",
      lead_name: cleanName,
      lead_phone: e164,
      service_requested: "Speed-to-lead demo"
    };

    function attempt() {
      return postOnce(payload).catch(function () {
        return postOnce(payload);
      });
    }

    attempt()
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json().catch(function () {
          return {};
        });
      })
      .then(function (data) {
        setBusy(false);
        if (data && data.status === "throttled") {
          showError(data.message || "Demo limit reached (2 calls per 15 mins). Call us instead.");
          return;
        }
        writeAttempts(
          attempts.concat([now])
        );
        dialToEl.textContent = displayPhone(e164);
        startCountdown();
      })
      .catch(function () {
        setBusy(false);
        showError(
          "We couldn't reach the calling line. Call us directly at (952) 592-8527 and we'll start your demo by hand."
        );
      });
  });

  nameInput.addEventListener("input", clearError);
  phoneInput.addEventListener("input", clearError);
})();
