// The shared palette page's script (glossary/palette-page.ts): plain JavaScript, no app, no network.
(function () {
  var data = JSON.parse(document.getElementById("pp-data").textContent);
  var t = data.t;
  var rows = data.rows;
  var families = data.families.filter(function (f) { return rows.some(function (r) { return r.family === f.key; }); });
  if (rows.some(function (r) { return !r.family; })) families.push({ key: null, name: t.noFamily, colour: "" });
  var order = {};
  families.forEach(function (f, i) { order[f.key] = i; });
  var chosen = {};
  var fill = function (text, n) { return String(text).replace("{n}", n); };
  var $ = function (id) { return document.getElementById(id); };
  var fold = function (s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var dot = function (f) { return '<span class="pp-dot"' + (f && f.colour ? ' style="--dot:' + f.colour + '"' : "") + "></span>"; };
  var famOf = function (key) { return families[order[key]]; };
  var hours = function (h) {
    if (h === null) return "";
    if (h < 1) return t.underAnHour;
    if (h < 48) return Math.round(h) + " h";
    if (h < 24 * 14) return fill(t.days, Math.round(h / 24));
    return t.overTwoWeeks;
  };
  var impact = function (i) {
    if (i === null) return "";
    var on = Math.round(i / 2);
    return '<span class="pp-impact" title="' + esc(fill(t.impact, i)) + '">' + "●".repeat(on) + "<i>" + "●".repeat(5 - on) + "</i></span>";
  };
  var tier = $("pp-tier");
  tier.innerHTML = '<option value="">' + esc(t.anyTier) + "</option>" + Object.keys(data.tiers).map(function (k) { return '<option value="' + k + '">' + esc(data.tiers[k]) + "</option>"; }).join("");
  var sort = $("pp-sort");
  sort.innerHTML = [["family", t.byFamily], ["name", t.byName], ["hours", t.byHours], ["impact", t.byImpact]].map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + "</option>"; }).join("");
  families.forEach(function (f) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "pp-chip";
    b.setAttribute("aria-pressed", "false");
    var n = rows.filter(function (r) { return r.family === f.key; }).length;
    b.innerHTML = dot(f) + esc(f.name) + " <small>" + n + "</small>";
    b.onclick = function () {
      chosen[f.key] = !chosen[f.key];
      b.setAttribute("aria-pressed", String(!!chosen[f.key]));
      draw();
    };
    $("pp-chips").appendChild(b);
  });
  var row = function (r) {
    var f = famOf(r.family);
    return '<div class="pp-row">' + dot(f) +
      '<div><span class="pp-name">' + esc(r.name) + "</span>" + (r.cas ? '<span class="pp-cas">' + esc(r.cas) + "</span>" : "") + "</div>" +
      '<div class="pp-meta">' + (r.tier ? '<span class="pp-tier">' + esc(data.tiers[r.tier] || r.tier) + "</span> " : "") + hours(r.hours) + " " + impact(r.impact) +
      (r.bottles.length ? '<div class="pp-bottles">' + esc(fill(t.bottles, r.bottles.join(" · "))) + "</div>" : "") + "</div>" +
      '<div class="pp-desc">' + (r.description ? esc(r.description) : '<span class="pp-none">' + esc(t.noDescription) + "</span>") + "</div></div>";
  };
  var byName = function (a, b) { return a.name.localeCompare(b.name); };
  var sorts = {
    name: byName,
    hours: function (a, b) { return (b.hours === null ? -1 : b.hours) - (a.hours === null ? -1 : a.hours) || byName(a, b); },
    impact: function (a, b) { return (b.impact === null ? -1 : b.impact) - (a.impact === null ? -1 : a.impact) || byName(a, b); },
    family: function (a, b) { return order[a.family] - order[b.family] || byName(a, b); },
  };
  function draw() {
    var q = fold($("pp-q").value.trim());
    var any = Object.keys(chosen).some(function (k) { return chosen[k]; });
    var list = rows.filter(function (r) {
      return (!any || chosen[r.family]) && (!tier.value || r.tier === tier.value) &&
        (!q || fold(r.name + " " + (r.cas || "") + " " + r.description + " " + r.bottles.join(" ")).indexOf(q) >= 0);
    });
    list.sort(sorts[sort.value]);
    $("pp-shown").textContent = list.length === rows.length ? t.showingAll : fill(t.showing, list.length);
    var html = "";
    var last;
    list.forEach(function (r) {
      if (sort.value === "family" && r.family !== last) {
        last = r.family;
        var f = famOf(r.family);
        var n = list.filter(function (x) { return x.family === r.family; }).length;
        html += '<h2 class="pp-group">' + dot(f) + esc(f.name) + " <small>" + n + "</small></h2>";
      }
      html += row(r);
    });
    $("pp-list").innerHTML = html || '<p class="pp-empty">' + esc(t.nothing) + "</p>";
  }
  $("pp-q").oninput = draw;
  tier.onchange = draw;
  sort.onchange = draw;
  draw();
})();
