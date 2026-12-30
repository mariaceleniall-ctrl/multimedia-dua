(function () {
  var fontScale = 1;
  var completedEvals = { e1: false, e2: false, e3: false, e4: false, e5: false };
  var moduleOrder = ["mod-1", "mod-2", "mod-3", "mod-4", "mod-5", "mod-evals"];

  var wsMatrix = [
    ["D", "U", "A", "X", "P", "O", "U", "R", "M", "L", "K", "J", "H", "G"],
    ["A", "N", "M", "D", "A", "Q", "W", "E", "R", "T", "Y", "U", "W", "A"],
    ["C", "E", "S", "T", "N", "D", "A", "R", "E", "S", "P", "L", "M", "C"],
    ["C", "A", "S", "T", "L", "X", "C", "V", "B", "N", "M", "Q", "U", "C"],
    ["E", "R", "T", "Y", "U", "I", "O", "P", "A", "S", "D", "F", "G", "E"],
    ["N", "E", "U", "R", "O", "C", "I", "E", "N", "C", "I", "A", "M", "C"],
    ["O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "U", "Z", "U", "E"],
    ["R", "E", "D", "E", "S", "P", "A", "N", "H", "S", "B", "A", "L", "S"],
    ["T", "R", "A", "N", "S", "C", "R", "I", "P", "C", "T", "I", "T", "I"],
    ["I", "A", "D", "I", "O", "D", "E", "S", "C", "R", "I", "P", "I", "B"],
    ["L", "I", "G", "H", "T", "H", "O", "U", "S", "E", "S", "A", "M", "I"],
    ["C", "X", "Z", "A", "A", "S", "D", "F", "G", "H", "J", "K", "E", "L"],
    ["W", "C", "A", "G", "N", "V", "D", "A", "U", "N", "E", "C", "D", "I"],
    ["M", "N", "B", "V", "C", "X", "Z", "L", "K", "J", "H", "G", "F", "D"]
  ];

  var targetWords = {
    POUR: ["0-4", "0-5", "0-6", "0-7"],
    DUA: ["0-0", "0-1", "0-2"],
    CAST: ["3-0", "3-1", "3-2", "3-3"],
    NEUROCIENCIA: [
      "5-0", "5-1", "5-2", "5-3", "5-4", "5-5", "5-6",
      "5-7", "5-8", "5-9", "5-10", "5-11"
    ],
    SUBTITULOS: [
      "1-10", "2-10", "3-10", "4-10", "5-10", "6-10",
      "7-10", "8-10", "9-10", "10-10"
    ],
    IA: ["9-0", "9-1"],
    WCAG: ["12-0", "12-1", "12-2", "12-3"],
    MULTIMEDIA: [
      "2-12", "3-12", "4-12", "5-12", "6-12", "7-12",
      "8-12", "9-12", "10-12", "11-12"
    ],
    ACCESIBILIDAD: [
      "1-13", "2-13", "3-13", "4-13", "5-13", "6-13",
      "7-13", "8-13", "9-13", "10-13", "11-13", "12-13", "13-13"
    ]
  };

  var wKey;
  var coordsList;
  var idxL;
  var partsL;
  for (wKey in targetWords) {
    if (!Object.prototype.hasOwnProperty.call(targetWords, wKey)) continue;
    coordsList = targetWords[wKey];
    for (idxL = 0; idxL < wKey.length && idxL < coordsList.length; idxL++) {
      partsL = coordsList[idxL].split("-").map(Number);
      wsMatrix[partsL[0]][partsL[1]] = wKey.charAt(idxL);
    }
  }

  var foundWords = {};
  var foundHistory = [];
  var currentPick = [];
  var isDraggingWS = false;
  var wKeys = Object.keys(targetWords);

  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.body.classList.add("reduce-motion");
    var mBtnInit = document.getElementById("motion-toggle");
    if (mBtnInit) mBtnInit.setAttribute("aria-pressed", "true");
  }

  function createSilentWavUrl(durationSec) {
    var sr = 8000;
    var dur = Math.max(4, Math.ceil(durationSec || 12));
    var n = sr * dur;
    var buf = new ArrayBuffer(44 + n * 2);
    var dv = new DataView(buf);
    function wStr(off, s) {
      for (var i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i));
    }
    wStr(0, "RIFF");
    dv.setUint32(4, 36 + n * 2, true);
    wStr(8, "WAVE");
    wStr(12, "fmt ");
    dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true);
    dv.setUint16(22, 1, true);
    dv.setUint32(24, sr, true);
    dv.setUint32(28, sr * 2, true);
    dv.setUint16(32, 2, true);
    dv.setUint16(34, 16, true);
    wStr(36, "data");
    dv.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  }

  function setupSmartAudioPlayer(audioEl, transcriptText, labelName) {
    if (!audioEl) return;
    var sourceEl = audioEl.querySelector("source");
    var estSeconds = Math.max(8, Math.ceil(transcriptText.length / 13));

    function enableSpeechFallback() {
      if (audioEl.dataset.speechFallback === "1") return;
      audioEl.dataset.speechFallback = "1";
      audioEl.src = createSilentWavUrl(estSeconds);
      audioEl.load();
    }

    if (sourceEl) {
      sourceEl.addEventListener("error", enableSpeechFallback, true);
    }
    audioEl.addEventListener("error", enableSpeechFallback, true);
    if (window.location.protocol === "file:") {
      enableSpeechFallback();
    }

    audioEl.addEventListener("play", function () {
      if (audioEl.dataset.speechFallback !== "1") return;
      if (!("speechSynthesis" in window)) {
        setCaption("Tu navegador no soporta síntesis de voz para " + labelName + ".");
        return;
      }
      window.speechSynthesis.cancel();
      var chunks = transcriptText.match(/[^.!?]+[.!?]?/g) || [transcriptText];
      chunks.forEach(function (chunk, idx) {
        var clean = chunk.trim();
        if (!clean) return;
        var u = new SpeechSynthesisUtterance(clean);
        u.lang = "es-ES";
        u.rate = audioEl.playbackRate || 1;
        u.volume = audioEl.muted ? 0 : audioEl.volume;
        if (idx === chunks.length - 1) {
          u.onend = function () {
            if (!audioEl.paused) audioEl.pause();
            audioEl.currentTime = 0;
          };
        }
        window.speechSynthesis.speak(u);
      });
      setCaption("Reproduciendo " + labelName + "...");
    });

    audioEl.addEventListener("pause", function () {
      if (audioEl.dataset.speechFallback === "1" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    });

    audioEl.addEventListener("ended", function () {
      if (audioEl.dataset.speechFallback === "1" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    });
  }

  var audioAccesible = document.getElementById("audio-accesible");
  setupSmartAudioPlayer(
    audioAccesible,
    "Bienvenidos a este ejemplo de audio accesible. Como hemos aprendido en el módulo cuatro, la inteligencia artificial agiliza la creación de subtítulos y transcripciones, pero no reemplaza el criterio humano. Automatizar sin revisar no es accesibilidad, es una barrera que atenta contra la equidad. Por eso, este audio incluye una transcripción textual completa, garantizando el derecho a la información para todos.",
    "audio accesible"
  );

  var ttsChunks = [];
  var ttsIndex = 0;
  var isTtsActive = false;

  function stopSpeechNow() {
    isTtsActive = false;
    ttsChunks = [];
    ttsIndex = 0;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    var pauseBtn = document.getElementById("tts-pause");
    if (pauseBtn) {
      pauseBtn.disabled = true;
      pauseBtn.setAttribute("aria-pressed", "false");
      pauseBtn.textContent = "Pausar voz";
    }
  }

  function speakFromIndex(startIdx) {
    if (!("speechSynthesis" in window) || !ttsChunks.length) return;
    window.speechSynthesis.cancel();
    var rateEl = document.getElementById("tts-rate");
    var rate = rateEl ? parseFloat(rateEl.value) || 1 : 1;
    isTtsActive = true;
    for (var i = startIdx; i < ttsChunks.length; i++) {
      (function (idx) {
        var clean = ttsChunks[idx].trim();
        if (!clean) return;
        var u = new SpeechSynthesisUtterance(clean);
        u.lang = "es-ES";
        u.rate = rate;
        u.onstart = function () {
          ttsIndex = idx;
        };
        u.onend = function () {
          if (idx === ttsChunks.length - 1 && isTtsActive) {
            stopSpeechNow();
            setCaption("Narración finalizada.");
          }
        };
        window.speechSynthesis.speak(u);
      })(i);
    }
  }

  function getCurrentSpeakableText() {
    var activePanel = document.querySelector(".module-panel.active");
    if (!activePanel) return "";
    var activeNode = activePanel.querySelector(".sub-node.active-node");
    var sourceEl = activeNode || activePanel;
    var clone = sourceEl.cloneNode(true);
    var hiddenEls = clone.querySelectorAll(".hidden-anim, [hidden]");
    for (var i = 0; i < hiddenEls.length; i++) {
      hiddenEls[i].remove();
    }
    var jumpBars = clone.querySelectorAll(".branch-jump-bar");
    for (var j = 0; j < jumpBars.length; j++) {
      jumpBars[j].remove();
    }
    return clone.innerText.replace(/\s+/g, " ").trim();
  }

  function setEvalBar(num, pct, textLabel) {
    var bar = document.getElementById("pct-bar-" + num);
    var track = bar ? bar.parentElement : null;
    var lbl = document.getElementById("pct-label-" + num);
    var clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (bar) bar.style.width = clamped + "%";
    if (track) track.setAttribute("aria-valuenow", String(clamped));
    if (lbl) lbl.textContent = textLabel || clamped + "%";
  }

  function syncEvalBars() {
    var q1 = document.querySelector('input[name="e1q1"]:checked');
    var q2 = document.querySelector('input[name="e1q2"]:checked');
    var q3 = document.querySelector('input[name="e1q3"]:checked');
    var ans1 = (q1 ? 1 : 0) + (q2 ? 1 : 0) + (q3 ? 1 : 0);
    setEvalBar(
      1,
      completedEvals.e1 ? 100 : (ans1 / 3) * 100,
      completedEvals.e1 ? "100% (3/3)" : Math.round((ans1 / 3) * 100) + "% (" + ans1 + "/3)"
    );

    var m1 = document.getElementById("m2-s1").value;
    var m2 = document.getElementById("m2-s2").value;
    var m3 = document.getElementById("m2-s3").value;
    var m4 = document.getElementById("m2-s4").value;
    var ans2 = (m1 ? 1 : 0) + (m2 ? 1 : 0) + (m3 ? 1 : 0) + (m4 ? 1 : 0);
    setEvalBar(
      2,
      completedEvals.e2 ? 100 : (ans2 / 4) * 100,
      completedEvals.e2 ? "100% (4/4)" : Math.round((ans2 / 4) * 100) + "% (" + ans2 + "/4)"
    );

    var totalWords = wKeys.length;
    var foundCount = Object.keys(foundWords).length;
    var p3 = completedEvals.e3 ? 100 : (foundCount / totalWords) * 100;
    setEvalBar(3, p3, foundCount + "/" + totalWords);

    var ans4 = 0;
    for (var q = 1; q <= 5; q++) {
      if (document.querySelector('input[name="e4q' + q + '"]:checked')) ans4++;
    }
    setEvalBar(
      4,
      completedEvals.e4 ? 100 : (ans4 / 5) * 100,
      completedEvals.e4 ? "100% (5/5)" : Math.round((ans4 / 5) * 100) + "% (" + ans4 + "/5)"
    );

    var ans5 = 0;
    for (var k = 1; k <= 3; k++) {
      if (document.querySelector('input[name="e5q' + k + '"]:checked')) ans5++;
    }
    setEvalBar(
      5,
      completedEvals.e5 ? 100 : (ans5 / 3) * 100,
      completedEvals.e5 ? "100% (3/3)" : Math.round((ans5 / 3) * 100) + "% (" + ans5 + "/3)"
    );
  }

  function setCaption(text) {
    var el = document.getElementById("live-caption");
    if (el) el.innerHTML = "<strong>Estado:</strong> " + text;
  }

  function updateProgressBadge() {
    var count = Object.keys(completedEvals).filter(function (k) {
      return completedEvals[k];
    }).length;
    var pill = document.getElementById("eval-progress");
    if (!pill) return;
    if (count > 0) {
      pill.style.display = "inline-block";
      pill.textContent = "Evaluaciones superadas: " + count + "/5";
    } else {
      pill.style.display = "none";
    }
  }

  syncEvalBars();

  function activateSubNode(panel, nodeId, shouldScroll) {
    if (!panel || !nodeId) return;
    var siblings = panel.querySelectorAll(".branch-btn");
    for (var s = 0; s < siblings.length; s++) {
      siblings[s].classList.toggle(
        "active-branch",
        siblings[s].getAttribute("data-node") === nodeId
      );
    }
    var nodes = panel.querySelectorAll(".sub-node");
    for (var n = 0; n < nodes.length; n++) {
      nodes[n].classList.toggle("active-node", nodes[n].id === nodeId);
    }
    if (shouldScroll) {
      var toolbar = document.querySelector(".ally-toolbar");
      window.scrollTo({ top: toolbar ? toolbar.offsetTop : 0, behavior: "smooth" });
    }
    var activeBtn = panel.querySelector(".branch-btn.active-branch");
    setCaption("Sección activa: " + (activeBtn ? activeBtn.textContent : nodeId));
  }

  function showModule(modId, moveFocus, specificNodeId) {
    stopSpeechNow();
    var panels = document.querySelectorAll(".module-panel");
    for (var i = 0; i < panels.length; i++) {
      panels[i].classList.remove("active");
    }
    var targetPanel = document.getElementById(modId);
    if (targetPanel) targetPanel.classList.add("active");

    var mapBtns = document.querySelectorAll(".map-btn");
    for (var j = 0; j < mapBtns.length; j++) {
      if (mapBtns[j].getAttribute("data-target") === modId) {
        mapBtns[j].setAttribute("aria-current", "page");
      } else {
        mapBtns[j].removeAttribute("aria-current");
      }
    }

    if (targetPanel && specificNodeId) {
      activateSubNode(targetPanel, specificNodeId, false);
    }

    var toolbar = document.querySelector(".ally-toolbar");
    window.scrollTo({ top: toolbar ? toolbar.offsetTop : 0, behavior: "smooth" });

    var heading = targetPanel ? targetPanel.querySelector("h2") : null;
    if (heading && moveFocus !== false) {
      heading.setAttribute("tabindex", "-1");
      heading.focus();
    }
    var activeBtn = targetPanel ? targetPanel.querySelector(".branch-btn.active-branch") : null;
    setCaption(
      "Mostrando " +
        (heading ? heading.textContent : modId) +
        (activeBtn ? " — " + activeBtn.textContent : "")
    );
  }

  document.addEventListener("keydown", function (ev) {
    if (!ev.altKey) return;
    var activePanel = document.querySelector(".module-panel.active");
    var currentIdx = activePanel ? moduleOrder.indexOf(activePanel.id) : 0;
    if (ev.key === "ArrowRight" && currentIdx < moduleOrder.length - 1) {
      ev.preventDefault();
      showModule(moduleOrder[currentIdx + 1], true);
    } else if (ev.key === "ArrowLeft" && currentIdx > 0) {
      ev.preventDefault();
      showModule(moduleOrder[currentIdx - 1], true);
    }
  });

  var mapBtns = document.querySelectorAll(".map-btn");
  for (var m = 0; m < mapBtns.length; m++) {
    mapBtns[m].addEventListener("click", function () {
      showModule(this.getAttribute("data-target"), true);
    });
  }

  var nextBtns = document.querySelectorAll(".branch-jump-bar .jump-btn.primary[data-target]");
  for (var nb = 0; nb < nextBtns.length; nb++) {
    nextBtns[nb].addEventListener("click", function (ev) {
      var panel = this.closest(".module-panel");
      if (panel) {
        var bBtns = Array.prototype.slice.call(panel.querySelectorAll(".branch-btn"));
        var activeIdx = -1;
        for (var i = 0; i < bBtns.length; i++) {
          if (bBtns[i].classList.contains("active-branch")) {
            activeIdx = i;
            break;
          }
        }
        if (activeIdx !== -1 && activeIdx + 1 < bBtns.length) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          stopSpeechNow();
          var nextNodeId = bBtns[activeIdx + 1].getAttribute("data-node");
          activateSubNode(panel, nextNodeId, true);
          return;
        }
      }
      showModule(this.getAttribute("data-target"), true);
    });
  }

  var prevBtns = document.querySelectorAll(".branch-jump-bar .jump-btn:not(.primary)[data-target]");
  for (var pb = 0; pb < prevBtns.length; pb++) {
    prevBtns[pb].addEventListener("click", function () {
      showModule(this.getAttribute("data-target"), true);
    });
  }

  var branchBtns = document.querySelectorAll(".branch-btn");
  for (var b = 0; b < branchBtns.length; b++) {
    branchBtns[b].addEventListener("click", function () {
      stopSpeechNow();
      var panelId = this.getAttribute("data-panel");
      var nodeId = this.getAttribute("data-node");
      var panel = document.getElementById(panelId);
      if (!panel) return;
      activateSubNode(panel, nodeId, false);
    });
  }

  var btnGlossary = document.getElementById("btn-toggle-glossary");
  var glossaryBody = document.getElementById("glossary-body");
  if (btnGlossary && glossaryBody) {
    btnGlossary.addEventListener("click", function () {
      var isHidden = glossaryBody.hasAttribute("hidden");
      if (isHidden) {
        glossaryBody.removeAttribute("hidden");
        this.setAttribute("aria-expanded", "true");
        this.textContent = "Ocultar glosario";
        setCaption("Glosario visible.");
      } else {
        glossaryBody.setAttribute("hidden", "");
        this.setAttribute("aria-expanded", "false");
        this.textContent = "Mostrar glosario";
        setCaption("Glosario oculto.");
      }
    });
  }

  function getAnimGroup(card) {
    if (!card) return null;
    if (card.parentElement && card.parentElement.querySelector(".show-hidden-wrap")) {
      return card.parentElement;
    }
    if (card.parentElement && card.parentElement.parentElement) {
      return card.parentElement.parentElement;
    }
    return card.parentElement;
  }

  function syncShowHiddenButtons(groupEl) {
    if (!groupEl) return;
    var wrap = groupEl.querySelector(".show-hidden-wrap");
    if (!wrap) return;
    var hiddenCards = groupEl.querySelectorAll(".lottie-card.hidden-anim");
    wrap.style.display = hiddenCards.length > 0 ? "block" : "none";
  }

  var animCtrls = document.querySelectorAll(".anim-ctrl");
  for (var ac = 0; ac < animCtrls.length; ac++) {
    animCtrls[ac].addEventListener("click", function () {
      var idNum = this.getAttribute("data-anim");
      var act = this.getAttribute("data-act");
      var card = document.getElementById("anim-card-" + idNum);
      var stage = document.getElementById("anim-stage-" + idNum);
      var statusEl = document.getElementById("anim-status-" + idNum);
      if (!card || !stage || !statusEl) return;
      if (act === "play") {
        stage.classList.remove("paused-anim");
        statusEl.textContent = "Estado: Reproduciendo";
      } else if (act === "stop") {
        stage.classList.add("paused-anim");
        statusEl.textContent = "Estado: Detenida";
      } else if (act === "hide") {
        card.classList.add("hidden-anim");
        statusEl.textContent = "Estado: Oculta";
        syncShowHiddenButtons(getAnimGroup(card));
      }
    });
  }

  var showHiddenBtns = document.querySelectorAll(".btn-show-hidden");
  for (var sh = 0; sh < showHiddenBtns.length; sh++) {
    showHiddenBtns[sh].addEventListener("click", function () {
      var wrap = this.parentElement;
      var groupEl = wrap ? wrap.parentElement : null;
      if (!groupEl) return;
      var cards = groupEl.querySelectorAll(".lottie-card");
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].classList.contains("hidden-anim")) {
          cards[i].classList.remove("hidden-anim");
          var st = cards[i].querySelector(".lottie-stage");
          var sb = cards[i].querySelector(".lottie-status");
          var isPaused = st && st.classList.contains("paused-anim");
          if (sb) sb.textContent = isPaused ? "Estado: Detenida" : "Estado: Reproduciendo";
        }
      }
      syncShowHiddenButtons(groupEl);
    });
  }

  document.getElementById("font-inc").addEventListener("click", function () {
    fontScale = Math.min(1.35, +(fontScale + 0.1).toFixed(2));
    document.documentElement.style.setProperty("--font-scale", String(fontScale));
    saveStateSafe();
    setCaption("Tamaño de fuente: " + Math.round(fontScale * 100) + "%.");
  });

  document.getElementById("font-dec").addEventListener("click", function () {
    fontScale = Math.max(0.85, +(fontScale - 0.1).toFixed(2));
    document.documentElement.style.setProperty("--font-scale", String(fontScale));
    saveStateSafe();
    setCaption("Tamaño de fuente: " + Math.round(fontScale * 100) + "%.");
  });

  document.getElementById("font-reset").addEventListener("click", function () {
    fontScale = 1;
    document.documentElement.style.setProperty("--font-scale", "1");
    saveStateSafe();
    setCaption("Tamaño de fuente restablecido al 100%.");
  });

  document.getElementById("contrast-toggle").addEventListener("click", function () {
    var active = document.body.classList.toggle("high-contrast");
    this.setAttribute("aria-pressed", String(active));
    saveStateSafe();
    setCaption(active ? "Modo oscuro activado." : "Modo claro activado.");
  });

  document.getElementById("motion-toggle").addEventListener("click", function () {
    var paused = document.body.classList.toggle("reduce-motion");
    this.setAttribute("aria-pressed", String(paused));
    saveStateSafe();
    setCaption(paused ? "Animaciones y transiciones pausadas." : "Animaciones activadas.");
  });

  var gScale = 1;
  function applyDiagramZoom() {
    var inner = document.getElementById("graphic-inner");
    var readout = document.getElementById("zoom-readout");
    if (inner) inner.style.transform = "scale(" + gScale + ")";
    if (readout) readout.textContent = "Escala: " + Math.round(gScale * 100) + "%";
  }

  document.getElementById("zoom-in").addEventListener("click", function () {
    gScale = Math.min(1.6, +(gScale + 0.15).toFixed(2));
    applyDiagramZoom();
  });

  document.getElementById("zoom-out").addEventListener("click", function () {
    gScale = Math.max(0.7, +(gScale - 0.15).toFixed(2));
    applyDiagramZoom();
  });

  document.getElementById("zoom-reset").addEventListener("click", function () {
    gScale = 1;
    applyDiagramZoom();
  });

  document.getElementById("tts-play").addEventListener("click", function () {
    if (!("speechSynthesis" in window)) {
      setCaption("Tu navegador no soporta síntesis de voz.");
      return;
    }
    var text = getCurrentSpeakableText();
    if (!text) {
      setCaption("No hay contenido que narrar en esta sección.");
      return;
    }
    ttsChunks = text.match(/[^.!?]+[.!?]?/g) || [text];
    ttsIndex = 0;
    speakFromIndex(0);
    var pauseBtn = document.getElementById("tts-pause");
    if (pauseBtn) {
      pauseBtn.disabled = false;
      pauseBtn.setAttribute("aria-pressed", "false");
      pauseBtn.textContent = "Pausar voz";
    }
    setCaption("Narrando la sección actual...");
  });

  document.getElementById("tts-rate").addEventListener("change", function () {
    if (!("speechSynthesis" in window) || !isTtsActive) return;
    var wasPaused = window.speechSynthesis.paused;
    speakFromIndex(ttsIndex);
    if (wasPaused) {
      window.speechSynthesis.pause();
    }
    setCaption("Velocidad cambiada a " + this.value + "x.");
  });

  document.getElementById("tts-pause").addEventListener("click", function () {
    if (!("speechSynthesis" in window)) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      this.setAttribute("aria-pressed", "false");
      this.textContent = "Pausar voz";
      setCaption("Narración reanudada.");
    } else {
      window.speechSynthesis.pause();
      this.setAttribute("aria-pressed", "true");
      this.textContent = "Reanudar voz";
      setCaption("Narración pausada.");
    }
  });

  document.getElementById("tts-stop").addEventListener("click", function () {
    stopSpeechNow();
    setCaption("Narración detenida.");
  });

  function showFb(boxId, isOk, htmlMsg, modTarget, nodeTarget) {
    var box = document.getElementById(boxId);
    if (!box) return;
    var extra = "";
    if (!isOk && modTarget) {
      extra =
        '<br><a href="#" class="jump-link" data-jump-mod="' +
        modTarget +
        '"' +
        (nodeTarget ? ' data-jump-node="' + nodeTarget + '"' : "") +
        ">Ir a repasar el contenido relacionado →</a>";
    }
    box.className = "feedback-box visible " + (isOk ? "ok" : "err");
    box.innerHTML = htmlMsg + extra;
    box.focus({ preventScroll: true });
    var link = box.querySelector(".jump-link");
    if (link) {
      link.addEventListener("click", function (ev) {
        ev.preventDefault();
        var mId = this.getAttribute("data-jump-mod");
        var nId = this.getAttribute("data-jump-node");
        showModule(mId, true, nId);
      });
    }
  }

  /* Evaluación 1 */
  var e1Radios = document.querySelectorAll('input[name^="e1q"]');
  for (var er = 0; er < e1Radios.length; er++) {
    e1Radios[er].addEventListener("change", syncEvalBars);
  }

  document.getElementById("btn-eval-1").addEventListener("click", function () {
    var q1 = document.querySelector('input[name="e1q1"]:checked');
    var q2 = document.querySelector('input[name="e1q2"]:checked');
    var q3 = document.querySelector('input[name="e1q3"]:checked');
    if (!q1 || !q2 || !q3) {
      showFb(
        "fb-eval-1",
        false,
        "<p><strong>Mal (incompleto):</strong> Responde las 3 preguntas antes de comprobar.</p>",
        "mod-1",
        "m1-n1"
      );
      return;
    }
    var score =
      (q1.value === "a" ? 1 : 0) +
      (q2.value === "b" ? 1 : 0) +
      (q3.value === "a" ? 1 : 0);
    if (score === 3) {
      completedEvals.e1 = true;
      updateProgressBadge();
      saveStateSafe();
      showFb(
        "fb-eval-1",
        true,
        "<p><strong>¡Excelente! (3/3)</strong> Dominaste datos globales, aplicación conjunta de las redes DUA y plazos/estándares normativos.</p>"
      );
    } else {
      var targetMod = q3.value !== "a" ? "mod-3" : "mod-2";
      var targetNode = q3.value !== "a" ? "m3-n2" : "m2-n2";
      showFb(
        "fb-eval-1",
        false,
        "<p><strong>Parcial (" +
          score +
          "/3):</strong> Revisa el enfoque conjunto de las 3 redes/9 pautas o los datos normativos (EAA junio de 2025, ADA Título II abril 2026-2027, PDF/UA y Schema.org).</p>",
        targetMod,
        targetNode
      );
    }
  });

  /* Evaluación 2 */
  var m2Selects = ["m2-s1", "m2-s2", "m2-s3", "m2-s4"];
  for (var ms = 0; ms < m2Selects.length; ms++) {
    document.getElementById(m2Selects[ms]).addEventListener("change", syncEvalBars);
  }

  document.getElementById("btn-eval-2").addEventListener("click", function () {
    var v1 = document.getElementById("m2-s1").value;
    var v2 = document.getElementById("m2-s2").value;
    var v3 = document.getElementById("m2-s3").value;
    var v4 = document.getElementById("m2-s4").value;
    if (!v1 || !v2 || !v3 || !v4) {
      showFb(
        "fb-eval-2",
        false,
        "<p><strong>Mal (incompleto):</strong> Conecta los 4 conceptos antes de comprobar.</p>",
        "mod-4",
        "m4-n1"
      );
      return;
    }
    var okCount =
      (v1 === "cc_une" ? 1 : 0) +
      (v2 === "ad_visual" ? 1 : 0) +
      (v3 === "ia_criterio" ? 1 : 0) +
      (v4 === "verif_5" ? 1 : 0);
    if (okCount === 4) {
      completedEvals.e2 = true;
      updateProgressBadge();
      saveStateSafe();
      showFb(
        "fb-eval-2",
        true,
        "<p><strong>¡Excelente! (4/4)</strong> Relacionaste con precisión CC/UNE 153010, audiodescripción, criterio humano frente a IA y auditoría en 5 pasos.</p>"
      );
    } else {
      showFb(
        "fb-eval-2",
        false,
        "<p><strong>Parcial (" +
          okCount +
          "/4):</strong> Revisa la diferencia entre CC/UNE 153010, audiodescripción de información visual, revisión humana de IA y los 5 pasos de verificación.</p>",
        "mod-5",
        "m5-n2"
      );
    }
  });

  /* Evaluación 3: Sopa de letras */
  var wsGrid = document.getElementById("word-grid");
  var chipsEl = document.getElementById("word-chips");
  var didDragWS = false;

  function updateBlankCompletion(word, isFound) {
    var blanks = document.querySelectorAll('.ws-blank[data-blank-word="' + word + '"]');
    for (var b = 0; b < blanks.length; b++) {
      if (isFound) {
        blanks[b].textContent = word;
        blanks[b].classList.add("completed-blank");
      } else {
        blanks[b].textContent = "";
        blanks[b].classList.remove("completed-blank");
      }
    }
  }

  function clearCurrentPick() {
    currentPick = [];
    isDraggingWS = false;
    didDragWS = false;
    var allCells = wsGrid.querySelectorAll(".ws-cell");
    for (var i = 0; i < allCells.length; i++) {
      allCells[i].classList.remove("selected-cell");
    }
  }

  function addCoordToPick(cId, cellEl) {
    if (!cId || currentPick.indexOf(cId) !== -1) return;
    currentPick.push(cId);
    if (cellEl) cellEl.classList.add("selected-cell");
    checkPickedWord();
  }

  function checkPickedWord() {
    var pickedStr = currentPick.join(",");
    var reversedStr = currentPick.slice().reverse().join(",");
    for (var k = 0; k < wKeys.length; k++) {
      var word = wKeys[k];
      var targetStr = targetWords[word].join(",");
      if (!foundWords[word] && (targetStr === pickedStr || targetStr === reversedStr)) {
        foundWords[word] = true;
        foundHistory.push(word);
        var chip = document.getElementById("chip-" + word);
        if (chip) {
          chip.classList.add("found-chip");
          chip.textContent = "✓ " + word;
        }
        updateBlankCompletion(word, true);
        for (var p = 0; p < targetWords[word].length; p++) {
          var cell = wsGrid.querySelector('[data-coord="' + targetWords[word][p] + '"]');
          if (cell) cell.classList.add("found-cell");
        }
        clearCurrentPick();
        syncEvalBars();
        setCaption("Palabra encontrada: " + word + "!");
        return true;
      }
    }
    return false;
  }

  function buildWordSearch() {
    foundWords = {};
    foundHistory = [];
    currentPick = [];
    isDraggingWS = false;
    didDragWS = false;
    wsGrid.innerHTML = "";
    chipsEl.innerHTML = "";

    for (var wk = 0; wk < wKeys.length; wk++) {
      var chip = document.createElement("span");
      chip.className = "word-chip";
      chip.id = "chip-" + wKeys[wk];
      chip.textContent = wKeys[wk];
      chipsEl.appendChild(chip);
      updateBlankCompletion(wKeys[wk], false);
    }

    for (var wr = 0; wr < 14; wr++) {
      for (var wc = 0; wc < 14; wc++) {
        var wBtn = document.createElement("button");
        wBtn.type = "button";
        wBtn.className = "ws-cell";
        var coord = wr + "-" + wc;
        wBtn.setAttribute("data-coord", coord);
        wBtn.setAttribute(
          "aria-label",
          "Letra " + wsMatrix[wr][wc] + ", fila " + (wr + 1) + ", columna " + (wc + 1)
        );
        wBtn.textContent = wsMatrix[wr][wc];

        wBtn.addEventListener("pointerdown", function (ev) {
          if (ev.button !== 0 && ev.pointerType === "mouse") return;
          if (this.hasPointerCapture && this.hasPointerCapture(ev.pointerId)) {
            this.releasePointerCapture(ev.pointerId);
          }
          isDraggingWS = true;
          didDragWS = false;
          var cId = this.getAttribute("data-coord");
          if (currentPick.indexOf(cId) !== -1) {
            currentPick = currentPick.filter(function (c) {
              return c !== cId;
            });
            this.classList.remove("selected-cell");
          } else {
            addCoordToPick(cId, this);
          }
        });

        wBtn.addEventListener("pointerenter", function () {
          if (!isDraggingWS) return;
          didDragWS = true;
          addCoordToPick(this.getAttribute("data-coord"), this);
        });

        wBtn.addEventListener("keydown", function (ev) {
          var cId = this.getAttribute("data-coord");
          var parts = cId.split("-").map(Number);
          if (ev.key === "ArrowRight" && parts[1] < 13) {
            ev.preventDefault();
            wsGrid.querySelector('[data-coord="' + parts[0] + "-" + (parts[1] + 1) + '"]').focus();
            return;
          }
          if (ev.key === "ArrowLeft" && parts[1] > 0) {
            ev.preventDefault();
            wsGrid.querySelector('[data-coord="' + parts[0] + "-" + (parts[1] - 1) + '"]').focus();
            return;
          }
          if (ev.key === "ArrowDown" && parts[0] < 13) {
            ev.preventDefault();
            wsGrid.querySelector('[data-coord="' + (parts[0] + 1) + "-" + parts[1] + '"]').focus();
            return;
          }
          if (ev.key === "ArrowUp" && parts[0] > 0) {
            ev.preventDefault();
            wsGrid.querySelector('[data-coord="' + (parts[0] - 1) + "-" + parts[1] + '"]').focus();
            return;
          }
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            if (currentPick.indexOf(cId) !== -1) {
              currentPick = currentPick.filter(function (c) {
                return c !== cId;
              });
              this.classList.remove("selected-cell");
            } else {
              addCoordToPick(cId, this);
            }
            if (!checkPickedWord()) {
              setCaption("Selección actual: " + (currentPick.length || 0) + " letras.");
            }
          }
        });

        wsGrid.appendChild(wBtn);
      }
    }
    syncEvalBars();
  }

  wsGrid.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      clearCurrentPick();
      setCaption("Selección limpiada.");
    }
  });

  wsGrid.addEventListener("pointermove", function (ev) {
    if (!isDraggingWS) return;
    var target = document.elementFromPoint(ev.clientX, ev.clientY);
    if (target && target.classList && target.classList.contains("ws-cell")) {
      var cId = target.getAttribute("data-coord");
      if (cId && currentPick.indexOf(cId) === -1) {
        didDragWS = true;
        addCoordToPick(cId, target);
      }
    }
  });

  window.addEventListener("pointerup", function () {
    if (isDraggingWS) {
      isDraggingWS = false;
      if (didDragWS) {
        var hadMultiple = currentPick.length > 1;
        if (!checkPickedWord()) {
          if (hadMultiple) {
            setCaption("Esa selección no forma ninguna palabra pendiente. Inténtalo de nuevo.");
          }
          clearCurrentPick();
        }
      } else if (currentPick.length > 0) {
        setCaption(
          "Selección actual: " + currentPick.length + " letra(s). Sigue marcando o arrastra."
        );
      }
    }
  });

  buildWordSearch();

  document.getElementById("btn-clear-ws").addEventListener("click", function () {
    clearCurrentPick();
    setCaption("Selección actual de la sopa de letras limpiada.");
  });

  document.getElementById("btn-undo-ws").addEventListener("click", function () {
    if (foundHistory.length === 0) {
      setCaption("No hay palabras encontradas que deshacer.");
      return;
    }
    var lastWord = foundHistory.pop();
    delete foundWords[lastWord];
    completedEvals.e3 = false;
    var chip = document.getElementById("chip-" + lastWord);
    if (chip) {
      chip.classList.remove("found-chip");
      chip.textContent = lastWord;
    }
    updateBlankCompletion(lastWord, false);
    var coords = targetWords[lastWord] || [];
    for (var i = 0; i < coords.length; i++) {
      var cell = wsGrid.querySelector('[data-coord="' + coords[i] + '"]');
      if (cell) cell.classList.remove("found-cell");
    }
    updateProgressBadge();
    saveStateSafe();
    syncEvalBars();
    setCaption("Palabra deshecha: " + lastWord + ".");
  });

  document.getElementById("btn-eval-3").addEventListener("click", function () {
    var foundCount = Object.keys(foundWords).length;
    if (foundCount === wKeys.length) {
      completedEvals.e3 = true;
      updateProgressBadge();
      saveStateSafe();
      showFb(
        "fb-eval-3",
        true,
        "<p><strong>¡Excelente!</strong> Encontraste los 9 términos clave en la cuadrícula 14×14.</p>"
      );
    } else {
      showFb(
        "fb-eval-3",
        false,
        "<p><strong>Mal:</strong> Llevas " +
          foundCount +
          " de " +
          wKeys.length +
          " palabras. Arrastra con el ratón o marca letras con clic o Enter/Espacio.</p>",
        "mod-4",
        "m4-n2"
      );
    }
  });

  /* Evaluación 4 */
  var e4Radios = document.querySelectorAll('input[name^="e4q"]');
  for (var er4 = 0; er4 < e4Radios.length; er4++) {
    e4Radios[er4].addEventListener("change", syncEvalBars);
  }

  document.getElementById("btn-eval-4").addEventListener("click", function () {
    var expected = { e4q1: "V", e4q2: "F", e4q3: "V", e4q4: "F", e4q5: "V" };
    var score = 0;
    for (var k in expected) {
      if (!Object.prototype.hasOwnProperty.call(expected, k)) continue;
      var sel = document.querySelector('input[name="' + k + '"]:checked');
      if (!sel) {
        showFb(
          "fb-eval-4",
          false,
          "<p><strong>Mal (incompleto):</strong> Responde Verdadero o Falso en las 5 preguntas antes de comprobar.</p>",
          "mod-4",
          "m4-n1"
        );
        return;
      }
      if (sel.value === expected[k]) score++;
    }
    if (score === 5) {
      completedEvals.e4 = true;
      updateProgressBadge();
      saveStateSafe();
      showFb(
        "fb-eval-4",
        true,
        "<p><strong>¡Excelente! (5/5)</strong> Evaluaste correctamente los 5 enunciados (4.1 V, 4.2 F, 4.3 V, 4.4 F, 4.5 V).</p>"
      );
    } else {
      showFb(
        "fb-eval-4",
        false,
        "<p><strong>Parcial (" +
          score +
          "/5):</strong> Revisa los detalles técnicos: 4.1 es Verdadero (política W3C), 4.2 es Falso (AD no se precisa si la info visual va en diálogo o diapositiva leída), 4.3 es Verdadero (WCAG 2.1 solo audio), 4.4 es Falso (axe/Lighthouse no bastan sin pruebas reales) y 4.5 es Verdadero (WCAG 2.2.2 &gt; 5 s).</p>",
        "mod-5",
        "m5-n2"
      );
    }
  });

  /* Evaluación 5 */
  var e5Radios = document.querySelectorAll('input[name^="e5q"]');
  for (var er5 = 0; er5 < e5Radios.length; er5++) {
    e5Radios[er5].addEventListener("change", syncEvalBars);
  }

  document.getElementById("btn-eval-5").addEventListener("click", function () {
    var q1 = document.querySelector('input[name="e5q1"]:checked');
    var q2 = document.querySelector('input[name="e5q2"]:checked');
    var q3 = document.querySelector('input[name="e5q3"]:checked');
    if (!q1 || !q2 || !q3) {
      showFb(
        "fb-eval-5",
        false,
        "<p><strong>Mal (incompleto):</strong> Responde las 3 preguntas de accesibilidad visual y auditiva antes de comprobar.</p>",
        "mod-4",
        "m4-n1"
      );
      return;
    }
    var score =
      (q1.value === "a" ? 1 : 0) +
      (q2.value === "b" ? 1 : 0) +
      (q3.value === "a" ? 1 : 0);
    if (score === 3) {
      completedEvals.e5 = true;
      updateProgressBadge();
      saveStateSafe();
      showFb(
        "fb-eval-5",
        true,
        "<p><strong>¡Excelente! (3/3)</strong> Aplicaste correctamente los criterios de subtítulos CC, Alt Text significativo y control de reproducción sin autoplay.</p>"
      );
    } else {
      var targetNode = q1.value !== "a" ? "m4-n1" : "m4-n2";
      showFb(
        "fb-eval-5",
        false,
        "<p><strong>Parcial (" +
          score +
          "/3):</strong> Revisa los criterios de subtítulos CC frente a traducidos, Alt Text descriptivo del mensaje (nunca nombre de archivo) y prohibición de autoplay con sonido.</p>",
        "mod-4",
        targetNode
      );
    }
  });

  /* Reiniciar todo */
  document.getElementById("btn-reset-all").addEventListener("click", function () {
    if (!window.confirm("¿Seguro que deseas reiniciar el curso y borrar tus respuestas de evaluación?")) {
      return;
    }
    stopSpeechNow();
    completedEvals = { e1: false, e2: false, e3: false, e4: false, e5: false };
    updateProgressBadge();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    if (glossaryBody) glossaryBody.removeAttribute("hidden");
    if (btnGlossary) {
      btnGlossary.setAttribute("aria-expanded", "true");
      btnGlossary.textContent = "Ocultar glosario";
    }
    var radios = document.querySelectorAll('input[type="radio"]');
    for (var r = 0; r < radios.length; r++) radios[r].checked = false;
    document.getElementById("m2-s1").value = "";
    document.getElementById("m2-s2").value = "";
    document.getElementById("m2-s3").value = "";
    document.getElementById("m2-s4").value = "";
    for (var sIdxR = 0; sIdxR < m2Selects.length; sIdxR++) {
      var prevR = document.getElementById(m2Selects[sIdxR] + "-preview");
      if (prevR) prevR.textContent = "Sin selección aún.";
    }
    buildWordSearch();

    var fbs = document.querySelectorAll(".feedback-box");
    for (var f = 0; f < fbs.length; f++) {
      fbs[f].className = "feedback-box";
      fbs[f].innerHTML = "";
    }

    var cards = document.querySelectorAll(".lottie-card");
    for (var c = 0; c < cards.length; c++) {
      cards[c].classList.remove("hidden-anim");
      syncShowHiddenButtons(getAnimGroup(cards[c]));
      var st = cards[c].querySelector(".lottie-stage");
      var sb = cards[c].querySelector(".lottie-status");
      if (st) st.classList.remove("paused-anim");
      if (sb) sb.textContent = "Estado: Reproduciendo";
    }

    syncEvalBars();
    showModule("mod-1", true, "m1-n1");
    setCaption("Curso reiniciado a la sección inicial.");
  });

  /* Persistencia segura en localStorage */
  var STORAGE_KEY = "dua_multimedia_state_v1";

  function saveStateSafe() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          fontScale: fontScale,
          highContrast: document.body.classList.contains("high-contrast"),
          reduceMotion: document.body.classList.contains("reduce-motion"),
          completedEvals: completedEvals
        })
      );
    } catch (e) {}
  }

  function loadStateSafe() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var st = JSON.parse(raw);
      if (st && typeof st.fontScale === "number") {
        fontScale = Math.max(0.85, Math.min(1.35, st.fontScale));
        document.documentElement.style.setProperty("--font-scale", String(fontScale));
      }
      if (st && st.highContrast) {
        document.body.classList.add("high-contrast");
        var cBtn = document.getElementById("contrast-toggle");
        if (cBtn) cBtn.setAttribute("aria-pressed", "true");
      }
      if (st && st.reduceMotion) {
        document.body.classList.add("reduce-motion");
        var mBtn = document.getElementById("motion-toggle");
        if (mBtn) mBtn.setAttribute("aria-pressed", "true");
      }
      if (st && st.completedEvals) {
        completedEvals.e1 = !!st.completedEvals.e1;
        completedEvals.e2 = !!st.completedEvals.e2;
        completedEvals.e3 = !!st.completedEvals.e3;
        completedEvals.e4 = !!st.completedEvals.e4;
        completedEvals.e5 = !!st.completedEvals.e5;
      }
    } catch (e) {}
  }

  /* Vista previa legible del texto elegido en Evaluación 2 (útil en móvil) */
  for (var sIdx = 0; sIdx < m2Selects.length; sIdx++) {
    (function (selId) {
      var selEl = document.getElementById(selId);
      if (!selEl || !selEl.parentElement) return;
      var prev = document.createElement("p");
      prev.className = "selected-preview";
      prev.id = selId + "-preview";
      function refreshPreview() {
        var opt = selEl.options[selEl.selectedIndex];
        prev.textContent = selEl.value && opt ? "Elegido: " + opt.text : "Sin selección aún.";
      }
      selEl.parentElement.appendChild(prev);
      refreshPreview();
      selEl.addEventListener("change", function () {
        refreshPreview();
        saveStateSafe();
      });
    })(m2Selects[sIdx]);
  }

  loadStateSafe();
  updateProgressBadge();
  syncEvalBars();
  window.addEventListener("beforeunload", saveStateSafe);
})();