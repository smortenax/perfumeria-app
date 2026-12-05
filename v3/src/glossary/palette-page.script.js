// The shared palette page's script (glossary/palette-page.ts): the rows are already in the page, so it
// reads without JavaScript; here, only the search, the families and the order, by showing, hiding and
// moving those rows. Plain JavaScript, no app, no network.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var t = JSON.parse($("pp-said").textContent);
  var fill = function (text, n) { return String(text).replace("{n}", n); };
  var fold = function (s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
  var sections = Array.prototype.slice.call(document.querySelectorAll(".pp-section"));
  var rows = Array.prototype.slice.call(document.querySelectorAll(".pp-row"));
  var chips = Array.prototype.slice.call(document.querySelectorAll(".pp-chip"));
  var flat = $("pp-flat");
  var chosen = {};
  var home = new Map();
  rows.forEach(function (r) { home.set(r, r.parentNode); });
  var num = function (r, key) { var v = r.getAttribute("data-" + key); return v === "" ? -1 : Number(v); };
  var name = function (r) { return r.getAttribute("data-name"); };
  var sorts = {
    name: function (a, b) { return name(a).localeCompare(name(b)); },
    hours: function (a, b) { return num(b, "hours") - num(a, "hours") || name(a).localeCompare(name(b)); },
    impact: function (a, b) { return num(b, "impact") - num(a, "impact") || name(a).localeCompare(name(b)); },
  };
  chips.forEach(function (b) {
    b.onclick = function () {
      var key = b.getAttribute("data-family");
      chosen[key] = !chosen[key];
      b.setAttribute("aria-pressed", String(!!chosen[key]));
      draw();
    };
  });
  function draw() {
    var q = fold($("pp-q").value.trim());
    var tier = $("pp-tier").value;
    var sort = $("pp-sort").value;
    var any = Object.keys(chosen).some(function (k) { return chosen[k]; });
    var shown = 0;
    rows.forEach(function (r) {
      var keep = (!any || chosen[r.getAttribute("data-family")]) && (!tier || r.getAttribute("data-tier") === tier) && (!q || r.getAttribute("data-text").indexOf(q) >= 0);
      r.hidden = !keep;
      if (keep) shown++;
    });
    if (sort === "family") {
      rows.forEach(function (r) { home.get(r).appendChild(r); });
      flat.hidden = true;
      sections.forEach(function (s) {
        var visible = s.querySelectorAll(".pp-row:not([hidden])").length;
        s.hidden = visible === 0;
        s.querySelector("small").textContent = visible;
      });
    } else {
      rows.slice().sort(sorts[sort]).forEach(function (r) { flat.appendChild(r); });
      flat.hidden = false;
      sections.forEach(function (s) { s.hidden = true; });
    }
    $("pp-shown").textContent = " · " + (shown === rows.length ? t.showingAll : fill(t.showing, shown));
    $("pp-empty").textContent = t.nothing;
    $("pp-empty").hidden = shown > 0;
  }
  $("pp-tools").hidden = false;
  $("pp-q").oninput = draw;
  $("pp-tier").onchange = draw;
  $("pp-sort").onchange = draw;
  draw();
})();
