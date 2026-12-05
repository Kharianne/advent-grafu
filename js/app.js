/* ==========================================================
   Advent grafů – logika stránky
   - menu sestavené ze stránek (<article class="page">)
   - přepínání stránek podle adresy (#id), funguje i na GitHub Pages
   - koláčové grafy kreslené z dat (SVG)
   - kvíz, hvězdičky a tipy uložené v prohlížeči (localStorage)
   ========================================================== */
(function () {
  "use strict";

  /* ---------- 1. DATA PRO GRAFY ---------- */

  // Odpovědi z ankety. Pořadí určuje pořadí dílků i legendy.
  var DATA = {
    vanoce: {
      nazev: "Chcete letos Vánoce?",
      odpovedi: [
        { klic: "ano",      popisek: "ANO",       hodnota: 25 },
        { klic: "spiseAno", popisek: "SPÍŠE ANO", hodnota: 35 },
        { klic: "spiseNe",  popisek: "SPÍŠE NE",  hodnota: 10 },
        { klic: "ne",       popisek: "NE",        hodnota: 25 },
        { klic: "nevim",    popisek: "NEVÍM",     hodnota: 5 }
      ]
    }
  };

  // Barevné palety. "text" = barva čísla uvnitř dílku, "jmeno" se čte nahlas čtečkám obrazovky.
  // "odstin" seskupuje podobné barvy, aby čtečka mohla říct např. „červená dohromady 60 procent“
  var CERVENA_TMAVA  = { barva: "#b3261e", text: "#fff",    jmeno: "tmavě červená",  odstin: "červená" };
  var CERVENA_SVETLA = { barva: "#e8847c", text: "#2a1210", jmeno: "světle červená", odstin: "červená" };
  var ZELENA_SVETLA  = { barva: "#8fc98f", text: "#0f2a10", jmeno: "světle zelená",  odstin: "zelená" };
  var ZELENA_TMAVA   = { barva: "#2e7d32", text: "#fff",    jmeno: "tmavě zelená",   odstin: "zelená" };
  var SEDA           = { barva: "#b8bcc2", text: "#1c2633", jmeno: "šedá",           odstin: "šedá" };

  var PALETY = {
    // Prohozené barvy z Deníku Sever: ANO je červeně, NE zeleně
    noviny: {
      ano: CERVENA_TMAVA, spiseAno: CERVENA_SVETLA,
      spiseNe: ZELENA_SVETLA, ne: ZELENA_TMAVA, nevim: SEDA
    },
    // Zažité barvy: ANO zeleně, NE červeně
    zazite: {
      ano: ZELENA_TMAVA, spiseAno: ZELENA_SVETLA,
      spiseNe: CERVENA_SVETLA, ne: CERVENA_TMAVA, nevim: SEDA
    },
    // Neutrální barvy bez ustáleného významu (rozliší je i většina lidí s poruchou barvocitu)
    neutralni: {
      ano:      { barva: "#1f5fa8", text: "#fff",    jmeno: "tmavě modrá",     odstin: "modrá" },
      spiseAno: { barva: "#8cb8e6", text: "#0d2340", jmeno: "světle modrá",    odstin: "modrá" },
      spiseNe:  { barva: "#f3b36b", text: "#3a2004", jmeno: "světle oranžová", odstin: "oranžová" },
      ne:       { barva: "#c25a08", text: "#fff",    jmeno: "tmavě oranžová",  odstin: "oranžová" },
      nevim:    SEDA
    }
  };

  // Spojnicové a sloupcové grafy z kapitol 2–4.
  // "popis" je text, který přečte čtečka obrazovky – má obsahovat totéž, co vidí čtenář.
  function primka(zaDilek, dilku) {
    var body = [];
    for (var x = 0; x <= dilku; x++) body.push([x, x * zaDilek]);
    return body;
  }

  var PRANI = [
    ["PlayStation 5", 486],
    ["GTA VI", 452],
    ["vlněné ponožky", 104],
    ["pyžamo", 87],
    ["osuška", 65],
    ["láhev na vodu", 41]
  ];

  var BALICI = [["Šroubal", 95], ["Matička", 94], ["Hepčík", 93], ["Kulička", 92], ["Vidlička", 91]];

  // Skutečné české příklady (překreslené z ověřených dat)
  // Dvoutýdenní repo sazba ČNB: [rok, měsíc, den, sazba v %], zdroj: cnb.cz
  var CNB = [
    [2009, 2, 6, 1.75], [2009, 5, 11, 1.5], [2009, 8, 7, 1.25], [2009, 12, 17, 1], [2010, 5, 7, 0.75],
    [2012, 6, 29, 0.5], [2012, 10, 1, 0.25], [2012, 11, 2, 0.05], [2017, 8, 4, 0.25], [2017, 11, 3, 0.5],
    [2018, 2, 2, 0.75], [2018, 6, 28, 1], [2018, 8, 3, 1.25], [2018, 9, 27, 1.5], [2018, 11, 2, 1.75]
  ];
  function rokDesetinne(r) {
    var den = Date.UTC(r[0], r[1] - 1, r[2]) - Date.UTC(r[0], 0, 1);
    return r[0] + den / (365.25 * 864e5);
  }

  var GRAFY = {
    // Kapitola 2: stejná čára, jiné jednotky na ose x
    pasLoni: {
      typ: "cara",
      osaX: { popisek: "Čas (hodiny)", max: 8, krok: 1 },
      osaY: { popisek: "Ujeté dlaždice", max: 480, krok: 120 },
      rady: [{ nazev: "Pás", body: primka(60, 8) }],
      popis: "Spojnicový graf Loňské nastavení pásu. Osa x: čas v hodinách, od 0 do 8. Osa y: ujeté dlaždice, od 0 do 480. " +
        "Čára rovnoměrně stoupá od 0 do 480, o 60 dlaždic na každý dílek osy x."
    },
    pasLetos: {
      typ: "cara",
      osaX: { popisek: "Čas (minuty)", max: 8, krok: 1 },
      osaY: { popisek: "Ujeté dlaždice", max: 480, krok: 120 },
      rady: [{ nazev: "Pás", body: primka(60, 8) }],
      popis: "Spojnicový graf Výtisk ze stroje. Osa x: čas v minutách, od 0 do 8. Osa y: ujeté dlaždice, od 0 do 480. " +
        "Čára rovnoměrně stoupá od 0 do 480, o 60 dlaždic na každý dílek osy x. Na první pohled vypadá úplně stejně jako loňský graf."
    },
    pasPorovnani: {
      typ: "cara",
      osaX: { popisek: "Čas (minuty)", max: 8, krok: 1 },
      osaY: { popisek: "Ujeté dlaždice", max: 480, krok: 120 },
      popiskyNaKonci: true,
      rady: [
        { nazev: "Letos: 60 za minutu", legenda: "Letos (60 dlaždic za minutu)", body: primka(60, 8) },
        { nazev: "Loni: 1 za minutu", legenda: "Loni (60 dlaždic za hodinu = 1 za minutu)", body: primka(1, 8) }
      ],
      popis: "Spojnicový graf: oba pásy na stejné ose. Osa x: čas v minutách, od 0 do 8. Osa y: ujeté dlaždice, od 0 do 480. " +
        "Letošní pás, modrá čára, strmě stoupá až na 480 dlaždic. Loňský pás, oranžová čára, ujede za 8 minut jen 8 dlaždic a zůstává skoro u nuly."
    },

    // Kapitola 3: ohlodaný a slepený seznam přání
    praniOhlodane: {
      typ: "vodorovne",
      osa: { popisek: "Počet dopisů (v tisících)", max: 500, krok: 100 },
      polozky: PRANI,
      vynechat: 2,
      popis: "Vodorovný sloupcový graf s ohlodaným horním okrajem. Z nadpisu zbylo jen „…ání dětí“. " +
        "Osa: počet dopisů v tisících, od 0 do 500. Sloupce od nejdelšího: vlněné ponožky 104, pyžamo 87, osuška 65, láhev na vodu 41. " +
        "Nejdelší sloupec sahá jen asi do pětiny osy."
    },
    praniSlepene: {
      typ: "vodorovne",
      osa: { popisek: "Počet dopisů (v tisících)", max: 500, krok: 100 },
      polozky: PRANI,
      sev: 2,
      popis: "Vodorovný sloupcový graf Přání dětí, slepený izolepou mezi druhým a třetím sloupcem. " +
        "Osa: počet dopisů v tisících, od 0 do 500. Sloupce od nejdelšího: PlayStation 5 486, GTA VI 452, vlněné ponožky 104, " +
        "pyžamo 87, osuška 65, láhev na vodu 41."
    },

    // Kapitola 4: osa od 90 a osa od nuly
    balici90: {
      typ: "sloupce",
      osa: { popisek: "Zabalené dárky za hodinu", min: 90, max: 96, krok: 1 },
      polozky: BALICI,
      bezHodnot: true, // čísla u sloupců chybí – hodnoty jde vyčíst jen z osy
      popis: "Sloupcový graf Soutěž o nejrychlejšího baliče, bez čísel u sloupců. Osa y: zabalené dárky za hodinu, začíná na 90 a končí na 96, dílky po jedné. " +
        "Podle osy sahají sloupce: Šroubal k 95, Matička k 94, Hepčík k 93, Kulička k 92, Vidlička k 91. Všechny sloupce mají stejnou barvu. " +
        "Šroubalův sloupec je pětkrát vyšší než Vidličkův."
    },
    cnbNovinky: {
      typ: "cara",
      osaX: { popisek: "Datum změny sazby (měsíc/rok)", popisky: CNB.map(function (r) { return r[1] + "/" + String(r[0]).slice(2); }) },
      osaY: { popisek: "Sazba (%)", max: 2, krok: 0.5 },
      rady: [{ nazev: "Sazba", body: CNB.map(function (r, i) { return [i, r[3]]; }) }],
      popis: "Spojnicový graf Základní úroková sazba ČNB v procentech. Na ose x je 15 dat, kdy ČNB sazbu měnila, rozmístěných ve stejných rozestupech: " +
        "únor, květen, srpen a prosinec 2009, květen 2010, červen, říjen a listopad 2012, srpen a listopad 2017 a únor, červen, srpen, září a listopad 2018. " +
        "Osa y od 0 do 2. Čára nejdřív klesá z 1,75 na 0,05 a hned zase stoupá až na 1,75."
    },
    cnbSpravne: {
      typ: "cara",
      schody: true,
      osaX: { popisek: "Rok", min: 2009, max: 2019, krok: 1 },
      osaY: { popisek: "Sazba (%)", max: 2, krok: 0.5 },
      rady: [{ nazev: "Sazba", body: CNB.map(function (r) { return [rokDesetinne(r), r[3]]; }), konec: 2018.95 }],
      popis: "Schodový graf stejné sazby, osa x podle skutečného času: roky 2009 až 2019 ve stejných rozestupech, osa y od 0 do 2. " +
        "Sazba během let 2009 a 2010 klesá z 1,75 na 0,75, v roce 2012 spadne na 0,05 a tam zůstane téměř pět let, od listopadu 2012 do srpna 2017. " +
        "Teprve pak během let 2017 a 2018 stoupá na 1,75."
    },
    urednici410: {
      typ: "sloupce",
      osa: { popisek: "Státní zaměstnanci (tisíce)", min: 410, max: 445, krok: 5 },
      polozky: [["dosud", 437], ["podle návrhu", 444.6]],
      popis: "Sloupcový graf Počet státních zaměstnanců v tisících. Osa y začíná na 410 a končí na 445. " +
        "Dosud 437 tisíc, podle návrhu rozpočtu 444,6 tisíce. Druhý sloupec je zhruba o čtvrtinu vyšší než první."
    },
    urednici0: {
      typ: "sloupce",
      osa: { popisek: "Státní zaměstnanci (tisíce)", min: 0, max: 450, krok: 50 },
      polozky: [["dosud", 437], ["podle návrhu", 444.6]],
      popis: "Sloupcový graf Počet státních zaměstnanců v tisících, osa y od 0 do 450. " +
        "Dosud 437 tisíc, podle návrhu rozpočtu 444,6 tisíce. Sloupce jsou téměř stejně vysoké."
    },
    balici0: {
      typ: "sloupce",
      osa: { popisek: "Zabalené dárky za hodinu", min: 0, max: 100, krok: 20 },
      polozky: BALICI,
      popis: "Sloupcový graf Soutěž o nejrychlejšího baliče. Osa y: zabalené dárky za hodinu, od 0 do 100. " +
        "Šroubal 95, Matička 94, Hepčík 93, Kulička 92, Vidlička 91. Sloupce jsou skoro stejně vysoké."
    }
  };

  var SVG_NS = "http://www.w3.org/2000/svg";
  var PROCENTO = " %"; // nezlomitelná mezera před znakem procenta


  /* ---------- 2. ULOŽENÝ POSTUP ---------- */

  var KLIC_ULOZISTE = "advent-grafu-v1";
  var stav = nactiStav();

  function nactiStav() {
    var vychozi = { navstiveno: [], hvezdy: [], tipy: {} };
    try {
      var ulozeno = JSON.parse(window.localStorage.getItem(KLIC_ULOZISTE));
      if (ulozeno && typeof ulozeno === "object") {
        return {
          navstiveno: Array.isArray(ulozeno.navstiveno) ? ulozeno.navstiveno : [],
          hvezdy: Array.isArray(ulozeno.hvezdy) ? ulozeno.hvezdy : [],
          tipy: ulozeno.tipy && typeof ulozeno.tipy === "object" ? ulozeno.tipy : {}
        };
      }
    } catch (e) { /* úložiště není k dispozici – pokračujeme bez něj */ }
    return vychozi;
  }

  function ulozStav() {
    try { window.localStorage.setItem(KLIC_ULOZISTE, JSON.stringify(stav)); } catch (e) { /* nevadí */ }
  }

  function pridejDoSeznamu(seznam, hodnota) {
    if (seznam.indexOf(hodnota) === -1) seznam.push(hodnota);
  }


  /* ---------- 3. STRÁNKY A MENU ---------- */

  var stranky = Array.prototype.slice.call(document.querySelectorAll(".page"));
  var menu = document.getElementById("menu");
  var sidebar = document.querySelector(".sidebar");
  var menuToggle = document.querySelector(".menu-toggle");
  var odkazyMenu = {};

  function vytvorMenu() {
    var kapitoly = [];
    var podleNazvu = {};

    stranky.forEach(function (stranka) {
      var nazev = stranka.dataset.chapter || "";
      if (!podleNazvu[nazev]) {
        podleNazvu[nazev] = { nazev: nazev, stranky: [] };
        kapitoly.push(podleNazvu[nazev]);
      }
      podleNazvu[nazev].stranky.push(stranka);
    });

    var seznam = document.createElement("ol");

    kapitoly.forEach(function (kapitola) {
      var polozka = document.createElement("li");
      polozka.className = "menu-chapter";

      // Kapitola s jedinou stránkou (např. Úvod) nepotřebuje nadpis
      if (kapitola.stranky.length > 1) {
        var nadpis = document.createElement("p");
        nadpis.className = "menu-chapter-title";
        nadpis.textContent = kapitola.nazev;
        polozka.appendChild(nadpis);
      }

      var podseznam = document.createElement("ol");
      kapitola.stranky.forEach(function (stranka) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = "#" + stranka.id;
        var text = document.createElement("span");
        text.textContent = stranka.dataset.title || stranka.id;
        a.appendChild(text);

        if (stranka.dataset.star) {
          var hvezda = document.createElement("span");
          hvezda.className = "menu-star";
          hvezda.dataset.star = stranka.dataset.star;
          hvezda.setAttribute("aria-hidden", "true");
          a.appendChild(hvezda);
          var hvezdaText = document.createElement("span");
          hvezdaText.className = "visually-hidden menu-star-text";
          hvezdaText.dataset.star = stranka.dataset.star;
          a.appendChild(hvezdaText);
        }

        odkazyMenu[stranka.id] = a;
        li.appendChild(a);
        podseznam.appendChild(li);
      });

      polozka.appendChild(podseznam);
      seznam.appendChild(polozka);
    });

    menu.appendChild(seznam);
  }

  function vytvorStrankovani() {
    stranky.forEach(function (stranka, i) {
      var pager = document.createElement("nav");
      pager.className = "pager";
      pager.setAttribute("aria-label", "Další a předchozí část");

      if (i > 0) pager.appendChild(odkazPager(stranky[i - 1], "Předchozí", "pager-prev", "← "));
      if (i < stranky.length - 1) pager.appendChild(odkazPager(stranky[i + 1], "Další", "pager-next", "", " →"));

      stranka.appendChild(pager);
    });
  }

  function odkazPager(cil, popisek, trida, pred, za) {
    var a = document.createElement("a");
    a.href = "#" + cil.id;
    a.className = trida;
    var l = document.createElement("span");
    l.className = "pager-label";
    l.textContent = popisek;
    var t = document.createElement("span");
    t.className = "pager-title";
    t.textContent = (pred || "") + (cil.dataset.title || cil.id) + (za || "");
    a.appendChild(l);
    a.appendChild(t);
    return a;
  }

  var prvniZobrazeni = true;

  function zobrazStranku() {
    var id = decodeURIComponent(window.location.hash.slice(1));
    var aktivni = document.getElementById(id);
    if (!aktivni || !aktivni.classList.contains("page")) aktivni = stranky[0];

    stranky.forEach(function (s) { s.classList.toggle("is-active", s === aktivni); });

    pridejDoSeznamu(stav.navstiveno, aktivni.id);
    ulozStav();
    aktualizujMenu(aktivni.id);

    var nadpis = aktivni.querySelector("h1");
    document.title = (aktivni.id === stranky[0].id || !nadpis)
      ? "Advent grafů"
      : (aktivni.dataset.title || nadpis.textContent) + " – Advent grafů";

    sidebar.dataset.open = "false";
    menuToggle.setAttribute("aria-expanded", "false");

    if (!prvniZobrazeni) {
      window.scrollTo(0, 0);
      if (nadpis) {
        nadpis.setAttribute("tabindex", "-1");
        nadpis.focus({ preventScroll: true });
      }
    }
    prvniZobrazeni = false;
  }

  function aktualizujMenu(aktivniId) {
    Object.keys(odkazyMenu).forEach(function (id) {
      var a = odkazyMenu[id];
      if (id === aktivniId) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
      a.classList.toggle("is-visited", stav.navstiveno.indexOf(id) !== -1);
    });

    document.querySelectorAll(".menu-star").forEach(function (el) {
      var ziskana = stav.hvezdy.indexOf(el.dataset.star) !== -1;
      el.textContent = ziskana ? "★" : "☆";
      el.classList.toggle("is-earned", ziskana);
    });
    document.querySelectorAll(".menu-star-text").forEach(function (el) {
      var ziskana = stav.hvezdy.indexOf(el.dataset.star) !== -1;
      el.textContent = ziskana ? " (hvězdička získána)" : " (hvězdička zatím nezískána)";
    });

    document.querySelector(".star-count-num").textContent = String(stav.hvezdy.length);
    aktualizujZaver();
  }

  // V závěru ukážeme, kolik hvězdiček žák získal
  function aktualizujZaver() {
    var misto = document.querySelector(".final-stars");
    if (!misto) return;
    var vsechny = [];
    stranky.forEach(function (s) { if (s.dataset.star) pridejDoSeznamu(vsechny, s.dataset.star); });
    var ziskane = vsechny.filter(function (h) { return stav.hvezdy.indexOf(h) !== -1; }).length;
    misto.textContent = ziskane === vsechny.length
      ? "Máte všech " + vsechny.length + " hvězdiček. Vánoce jsou zachráněné!"
      : "Získali jste " + ziskane + " z " + vsechny.length + " hvězdiček. Otázky, za které vám hvězdička chybí, najdete v obsahu podle znaku ☆.";
  }

  menuToggle.addEventListener("click", function () {
    var otevrit = sidebar.dataset.open !== "true";
    sidebar.dataset.open = otevrit ? "true" : "false";
    menuToggle.setAttribute("aria-expanded", otevrit ? "true" : "false");
  });


  /* ---------- 4. KOLÁČOVÉ GRAFY ---------- */

  var pocitadloId = 0;

  function svg(tag, atributy) {
    var el = document.createElementNS(SVG_NS, tag);
    Object.keys(atributy || {}).forEach(function (k) { el.setAttribute(k, atributy[k]); });
    return el;
  }

  function bod(cx, cy, r, uhel) {
    return [cx + r * Math.cos(uhel), cy + r * Math.sin(uhel)];
  }

  function nakresliKolac(kontejner) {
    var data = DATA[kontejner.dataset.chart];
    var paleta = PALETY[kontejner.dataset.palette];
    if (!data || !paleta) return;

    var kryt = kontejner.dataset.cover || "";     // "hrnek" | "skvrna" | ""
    var pozadi = barvaPozadi(kontejner);
    var velikost = 240, cx = 120, cy = 120, r = 116;
    var soucet = data.odpovedi.reduce(function (s, o) { return s + o.hodnota; }, 0);

    var graf = svg("svg", { viewBox: "0 0 " + velikost + " " + velikost, role: "img" });
    var uhel = -Math.PI / 2; // začínáme nahoře, ve 12 hodin

    data.odpovedi.forEach(function (o) {
      var barva = paleta[o.klic];
      var podil = o.hodnota / soucet;
      var konec = uhel + podil * Math.PI * 2;
      var a = bod(cx, cy, r, uhel);
      var b = bod(cx, cy, r, konec);
      var velkyOblouk = podil > 0.5 ? 1 : 0;

      graf.appendChild(svg("path", {
        d: "M" + cx + " " + cy + " L" + a[0].toFixed(2) + " " + a[1].toFixed(2) +
           " A" + r + " " + r + " 0 " + velkyOblouk + " 1 " + b[0].toFixed(2) + " " + b[1].toFixed(2) + " Z",
        fill: barva.barva,
        stroke: pozadi,
        "stroke-width": 2.5,
        "stroke-linejoin": "round"
      }));

      var stred = bod(cx, cy, r * (podil < 0.08 ? 0.78 : 0.64), (uhel + konec) / 2);
      var popisek = svg("text", {
        x: stred[0].toFixed(1), y: stred[1].toFixed(1),
        "text-anchor": "middle", "dominant-baseline": "central",
        fill: barva.text, "class": "pie-label", "aria-hidden": "true"
      });
      popisek.textContent = o.hodnota + PROCENTO;
      graf.appendChild(popisek);

      uhel = konec;
    });

    graf.setAttribute("aria-label", popisGrafu(data, paleta, kryt));

    var plocha = document.createElement("div");
    plocha.className = "pie-plot";
    plocha.appendChild(graf);

    // Legenda je obyčejný HTML seznam – text jde označit a zkopírovat
    var obal = document.createElement("div");
    obal.className = "legend-wrap";
    var legenda = document.createElement("ul");
    legenda.className = "legend";
    legenda.setAttribute("aria-label", "Legenda grafu");
    data.odpovedi.forEach(function (o) {
      var li = document.createElement("li");
      var vzorek = document.createElement("span");
      vzorek.className = "swatch";
      vzorek.setAttribute("aria-hidden", "true");
      vzorek.style.background = paleta[o.klic].barva;
      li.appendChild(vzorek);
      li.appendChild(document.createTextNode(o.popisek));
      var barvaProCtecku = document.createElement("span");
      barvaProCtecku.className = "visually-hidden";
      barvaProCtecku.textContent = ": " + paleta[o.klic].jmeno;
      li.appendChild(barvaProCtecku);
      legenda.appendChild(li);
    });
    obal.appendChild(legenda);

    if (kryt === "hrnek") {
      obal.classList.add("legend-wrap--covered");
      legenda.setAttribute("aria-hidden", "true");
      obal.appendChild(nakresliHrnek());
    } else if (kryt === "skvrna") {
      obal.appendChild(nakresliSkvrnu());
    }

    kontejner.appendChild(plocha);
    kontejner.appendChild(obal);
  }

  // Čtečka obrazovky dostane totéž, co vidí čtenář: barvy dílků a čísla v nich.
  // Co která barva znamená, se dozví až z legendy – stejně jako ten, kdo vidí.
  function popisGrafu(data, paleta, kryt) {
    var dilky = data.odpovedi.map(function (o) {
      return paleta[o.klic].jmeno + " " + o.hodnota + " procent";
    });

    var poradi = [];
    var souhrn = {};
    data.odpovedi.forEach(function (o) {
      var odstin = paleta[o.klic].odstin || paleta[o.klic].jmeno;
      if (!(odstin in souhrn)) { souhrn[odstin] = 0; poradi.push(odstin); }
      souhrn[odstin] += o.hodnota;
    });
    var dohromady = poradi.map(function (odstin) { return odstin + " " + souhrn[odstin] + " procent"; });

    var text = "Koláčový graf k otázce „" + data.nazev + "“. " +
      "Dílky grafu podle barvy: " + dilky.join(", ") + ". " +
      "Podle odstínu dohromady: " + dohromady.join(", ") + ". ";

    if (kryt === "hrnek") text += "Legenda není vidět, zakrývá ji hrnek, takže nevíte, která barva patří ke které odpovědi.";
    else if (kryt === "skvrna") text += "Význam barev uvádí legenda za grafem, přes kterou je skvrna od čaje.";
    else text += "Význam barev uvádí legenda za grafem.";
    return text;
  }

  // Barva papíru pod grafem – používá se pro mezery mezi dílky
  function barvaPozadi(el) {
    while (el && el !== document.body) {
      var c = window.getComputedStyle(el).backgroundColor;
      if (c && c !== "transparent" && c !== "rgba(0, 0, 0, 0)") return c;
      el = el.parentElement;
    }
    return "#ffffff";
  }

  // Santův kouzelný hrnek při pohledu shora (teplý čaj = oranžová barva)
  function nakresliHrnek() {
    var id = "hrnek-" + (++pocitadloId);
    var obal = document.createElement("div");
    obal.className = "cover-mug";
    obal.setAttribute("aria-hidden", "true");
    obal.innerHTML =
      '<svg viewBox="0 0 230 190" focusable="false">' +
        '<defs>' +
          '<radialGradient id="' + id + '-caj" cx="42%" cy="40%" r="65%">' +
            '<stop offset="0" stop-color="#b06a30"/><stop offset="0.7" stop-color="#7d4319"/><stop offset="1" stop-color="#5c2f10"/>' +
          '</radialGradient>' +
          '<radialGradient id="' + id + '-okraj" cx="40%" cy="35%" r="70%">' +
            '<stop offset="0" stop-color="#ffab55"/><stop offset="1" stop-color="#e07519"/>' +
          '</radialGradient>' +
          '<filter id="' + id + '-stin" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>' +
        '</defs>' +
        '<ellipse cx="104" cy="104" rx="84" ry="80" fill="rgba(30,18,8,0.38)" filter="url(#' + id + '-stin)"/>' +
        '<path d="M166 72 h20 a22 22 0 0 1 22 22 v4 a22 22 0 0 1 -22 22 h-20" fill="none" stroke="#c9640f" stroke-width="18" stroke-linecap="round"/>' +
        '<path d="M166 72 h20 a22 22 0 0 1 22 22 v4 a22 22 0 0 1 -22 22 h-20" fill="none" stroke="#f1903a" stroke-width="11" stroke-linecap="round"/>' +
        '<circle cx="95" cy="95" r="80" fill="url(#' + id + '-okraj)" stroke="#c9640f" stroke-width="3"/>' +
        '<circle cx="95" cy="95" r="73" fill="none" stroke="#ffd2a1" stroke-opacity="0.6" stroke-width="3"/>' +
        '<circle cx="95" cy="95" r="64" fill="url(#' + id + '-caj)"/>' +
        '<path d="M52 78 a48 48 0 0 1 34 -30" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="6" stroke-linecap="round"/>' +
        '<path class="steam" d="M80 110 c-14 -14 14 -22 0 -38 c-10 -12 6 -20 4 -30" fill="none" stroke="#fff" stroke-opacity="0.8" stroke-width="5" stroke-linecap="round"/>' +
        '<path class="steam steam-2" d="M108 118 c-12 -16 16 -20 2 -40 c-8 -10 6 -18 6 -26" fill="none" stroke="#fff" stroke-opacity="0.8" stroke-width="5" stroke-linecap="round"/>' +
      "</svg>";
    return obal;
  }

  // Mokrý kroužek od hrnku – legenda pod ním zůstává čitelná
  function nakresliSkvrnu() {
    var id = "skvrna-" + (++pocitadloId);
    var obal = document.createElement("div");
    obal.className = "cover-stain";
    obal.setAttribute("aria-hidden", "true");
    obal.innerHTML =
      '<svg viewBox="0 0 200 200" focusable="false">' +
        '<defs><filter id="' + id + '" x="-10%" y="-10%" width="120%" height="120%">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="sum"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="sum" scale="9"/>' +
        "</filter></defs>" +
        '<g filter="url(#' + id + ')">' +
          '<circle cx="100" cy="100" r="72" fill="rgba(176,112,48,0.13)"/>' +
          '<circle cx="100" cy="100" r="72" fill="none" stroke="rgba(132,76,28,0.5)" stroke-width="4"/>' +
          '<circle cx="105" cy="96" r="69" fill="none" stroke="rgba(132,76,28,0.25)" stroke-width="2.5"/>' +
          '<circle cx="34" cy="166" r="7" fill="rgba(160,98,40,0.22)"/>' +
          '<circle cx="176" cy="40" r="4" fill="rgba(160,98,40,0.2)"/>' +
        "</g>" +
      "</svg>";
    return obal;
  }


  /* ---------- 4b. SPOJNICOVÉ A SLOUPCOVÉ GRAFY ---------- */

  function nakresliGraf(kontejner) {
    var g = GRAFY[kontejner.dataset.chart];
    if (!g) { nakresliKolac(kontejner); return; }
    var el;
    if (g.typ === "cara") el = nakresliCaru(g);
    else if (g.typ === "vodorovne") el = nakresliVodorovne(g);
    else if (g.typ === "sloupce") el = nakresliSloupce(g);
    if (!el) return;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", g.popis);
    kontejner.appendChild(el);

    if (g.rady && g.rady.length > 1) {
      var legenda = document.createElement("ul");
      legenda.className = "legend legend--inline";
      legenda.setAttribute("aria-hidden", "true"); // obsah legendy už je v popisu grafu
      g.rady.forEach(function (r, i) {
        var li = document.createElement("li");
        var vzorek = document.createElement("span");
        vzorek.className = "swatch swatch--rada-" + i;
        li.appendChild(vzorek);
        li.appendChild(document.createTextNode(r.legenda || r.nazev));
        legenda.appendChild(li);
      });
      kontejner.appendChild(legenda);
    }
  }

  function text(rodic, x, y, obsah, trida, zarovnani) {
    var t = svg("text", {
      x: (+x).toFixed(1), y: (+y).toFixed(1), "class": trida,
      "text-anchor": zarovnani || "start", "dominant-baseline": "central", "aria-hidden": "true"
    });
    t.textContent = obsah;
    rodic.appendChild(t);
    return t;
  }

  function cislo(v) { return String(v).replace(".", ","); }

  function krokyOsy(min, max, krok) {
    var hodnoty = [];
    for (var i = 0; i < 1000; i++) {
      var v = Math.round((min + i * krok) * 1e6) / 1e6;
      if (v > max + 1e-9) break;
      hodnoty.push(v);
    }
    return hodnoty;
  }

  function cara(rodic, x1, y1, x2, y2, trida) {
    rodic.appendChild(svg("line", { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1), "class": trida }));
  }

  function nakresliCaru(g) {
    var kategorie = g.osaX.popisky || null;
    var W = 400, H = kategorie ? 316 : 290, L = 52, R = g.popiskyNaKonci ? 128 : 18, T = 34, B = kategorie ? 74 : 48;
    var pw = W - L - R, ph = H - T - B;
    var xMin = g.osaX.min || 0, xMax = kategorie ? kategorie.length - 1 : g.osaX.max, yMin = g.osaY.min || 0;
    function sx(x) { return L + (x - xMin) / (xMax - xMin) * pw; }
    function sy(y) { return T + ph - (y - yMin) / (g.osaY.max - yMin) * ph; }
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, "class": "chart chart--line" });

    krokyOsy(yMin, g.osaY.max, g.osaY.krok).forEach(function (y) {
      if (y > yMin) cara(el, L, sy(y), L + pw, sy(y), "chart-grid");
      text(el, L - 8, sy(y), cislo(y), "chart-tick", "end");
    });
    if (kategorie) {
      // Každý bod má vlastní popisek a všechny body jsou stejně daleko od sebe
      kategorie.forEach(function (popisek, i) {
        cara(el, sx(i), T + ph, sx(i), T + ph + 5, "chart-axis");
        var t = text(el, sx(i) + 3, T + ph + 14, popisek, "chart-tick chart-tick--small", "end");
        t.setAttribute("transform", "rotate(-50 " + (sx(i) + 3).toFixed(1) + " " + (T + ph + 14) + ")");
      });
    } else {
      krokyOsy(xMin, xMax, g.osaX.krok).forEach(function (x) {
        cara(el, sx(x), T + ph, sx(x), T + ph + 5, "chart-axis");
        text(el, sx(x), T + ph + 17, cislo(x), "chart-tick" + (xMax - xMin > 8 ? " chart-tick--small" : ""), "middle");
      });
    }
    cara(el, L, T + ph, L + pw, T + ph, "chart-axis");
    cara(el, L, T, L, T + ph, "chart-axis");
    text(el, 4, T - 18, g.osaY.popisek, "chart-axis-title", "start");
    text(el, L + pw / 2, H - 10, g.osaX.popisek, "chart-axis-title chart-axis-title--x", "middle");

    g.rady.forEach(function (r, i) {
      var d;
      if (g.schody) {
        // Sazba platí, dokud se nezmění: vodorovně až k další změně, pak svisle
        d = "M" + sx(r.body[0][0]).toFixed(1) + " " + sy(r.body[0][1]).toFixed(1);
        for (var j = 1; j < r.body.length; j++) {
          d += " H" + sx(r.body[j][0]).toFixed(1) + " V" + sy(r.body[j][1]).toFixed(1);
        }
        if (r.konec) d += " H" + sx(r.konec).toFixed(1);
      } else {
        d = r.body.map(function (b, j) {
          return (j ? "L" : "M") + sx(b[0]).toFixed(1) + " " + sy(b[1]).toFixed(1);
        }).join(" ");
      }
      el.appendChild(svg("path", { d: d, "class": "chart-line chart-line--" + i, fill: "none" }));
      r.body.forEach(function (b) {
        el.appendChild(svg("circle", { cx: sx(b[0]).toFixed(1), cy: sy(b[1]).toFixed(1), r: 3.6, "class": "chart-dot chart-dot--" + i }));
      });
      if (g.popiskyNaKonci) {
        var posledni = r.body[r.body.length - 1];
        text(el, sx(posledni[0]) + 10, sy(posledni[1]), r.nazev, "chart-direct", "start");
      }
    });
    return el;
  }

  function nakresliVodorovne(g) {
    var polozky = g.polozky.slice(g.vynechat || 0);
    var W = 460, radek = 38, L = 118, R = 46, T = 10, B = 50;
    var H = T + polozky.length * radek + B;
    var pw = W - L - R, dno = T + polozky.length * radek;
    function sx(v) { return L + v / g.osa.max * pw; }
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, "class": "chart chart--hbar" });

    for (var v = 0; v <= g.osa.max; v += g.osa.krok) {
      if (v > 0) cara(el, sx(v), T, sx(v), dno, "chart-grid");
      text(el, sx(v), dno + 16, v, "chart-tick", "middle");
    }
    cara(el, L, T, L, dno, "chart-axis");
    cara(el, L, dno, L + pw, dno, "chart-axis");
    text(el, L + pw / 2, H - 10, g.osa.popisek, "chart-axis-title chart-axis-title--x", "middle");

    polozky.forEach(function (p, i) {
      var y = T + i * radek + (radek - 22) / 2;
      el.appendChild(svg("rect", { x: L, y: y, width: (sx(p[1]) - L).toFixed(1), height: 22, rx: 3, "class": "chart-bar" }));
      text(el, L - 10, y + 11, p[0], "chart-cat", "end");
      text(el, sx(p[1]) + 6, y + 11, p[1], "chart-value", "start");
    });

    // Slepený šev s izolepou mezi dvěma sloupci
    if (g.sev) {
      var ys = T + g.sev * radek, body = [];
      for (var xs = 0, nahoru = true; xs <= W; xs += 9, nahoru = !nahoru) body.push(xs + "," + (ys + (nahoru ? -3 : 3)));
      el.appendChild(svg("polyline", { points: body.join(" "), "class": "chart-seam", fill: "none" }));
      [[46, -3], [W - 120, 2.5]].forEach(function (pasek) {
        el.appendChild(svg("rect", {
          x: pasek[0], y: ys - 11, width: 68, height: 22, "class": "chart-tape",
          transform: "rotate(" + pasek[1] + " " + (pasek[0] + 34) + " " + ys + ")"
        }));
      });
    }
    return el;
  }

  function nakresliSloupce(g) {
    var W = 460, H = 300, L = 46, R = 12, T = 40, B = 40;
    var pw = W - L - R, ph = H - T - B, n = g.polozky.length;
    var pas = pw / n, sirka = Math.min(pas * 0.56, 96);
    var min = g.osa.min, max = g.osa.max;
    function sy(v) { return T + ph - (v - min) / (max - min) * ph; }
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, "class": "chart chart--bar" });

    krokyOsy(min, max, g.osa.krok).forEach(function (v) {
      if (v > min) cara(el, L, sy(v), L + pw, sy(v), "chart-grid");
      text(el, L - 8, sy(v), cislo(v), "chart-tick", "end");
    });
    text(el, 4, T - 24, g.osa.popisek, "chart-axis-title", "start");

    g.polozky.forEach(function (p, i) {
      var x = L + i * pas + (pas - sirka) / 2;
      el.appendChild(svg("rect", {
        x: x.toFixed(1), y: sy(p[1]).toFixed(1), width: sirka.toFixed(1),
        height: (sy(min) - sy(p[1])).toFixed(1), "class": "chart-bar"
      }));
      if (!g.bezHodnot) text(el, x + sirka / 2, sy(p[1]) + 13, cislo(p[1]), "chart-value chart-value--inside", "middle");
      text(el, x + sirka / 2, T + ph + 18, p[0], "chart-cat", "middle");
    });
    cara(el, L, T, L, T + ph, "chart-axis");
    cara(el, L, T + ph, L + pw, T + ph, "chart-axis");
    return el;
  }


  /* ---------- 5. KVÍZ ---------- */

  function nastavKviz(kviz) {
    var hvezda = kviz.dataset.star;
    var tlacitka = Array.prototype.slice.call(kviz.querySelectorAll(".quiz-option"));
    var uspech = kviz.querySelector(".quiz-success");

    tlacitka.forEach(function (tlacitko) {
      var zpetnaVazba = tlacitko.nextElementSibling;
      var spravne = tlacitko.dataset.correct === "true";
      if (zpetnaVazba) {
        zpetnaVazba.setAttribute("role", "status");
        if (spravne) zpetnaVazba.classList.add("is-right");
      }

      tlacitko.addEventListener("click", function () {
        tlacitko.dataset.state = spravne ? "right" : "wrong";
        if (zpetnaVazba) zpetnaVazba.hidden = false;
        if (spravne) {
          pridejDoSeznamu(stav.hvezdy, hvezda);
          ulozStav();
          ukazUspech(kviz, uspech);
          aktualizujMenu(document.querySelector(".page.is-active").id);
        }
      });
    });

    // Kvíz už byl vyřešen dříve – ukážeme výsledek rovnou
    if (stav.hvezdy.indexOf(hvezda) !== -1) {
      tlacitka.forEach(function (t) {
        if (t.dataset.correct === "true") {
          t.dataset.state = "right";
          if (t.nextElementSibling) t.nextElementSibling.hidden = false;
        }
      });
      ukazUspech(kviz, uspech);
    }
  }

  function ukazUspech(kviz, uspech) {
    if (!uspech) return;
    var echo = uspech.querySelector(".tip-echo");
    if (echo) {
      var tip = (stav.tipy[echo.dataset.tip] || "").trim();
      echo.hidden = !tip;
      echo.querySelector("blockquote").textContent = tip;
    }
    uspech.hidden = false;
  }


  /* ---------- 6. TIPY ŽÁKŮ ---------- */

  function nastavTipy() {
    document.querySelectorAll("textarea[data-tip]").forEach(function (pole) {
      var klic = pole.dataset.tip;
      if (stav.tipy[klic]) pole.value = stav.tipy[klic];
      pole.addEventListener("input", function () {
        stav.tipy[klic] = pole.value;
        ulozStav();
      });
    });
  }


  /* ---------- 7. ZAČÍT ZNOVU ---------- */

  function nastavReset() {
    var tlacitko = document.querySelector(".reset");
    var potvrzeni = document.getElementById("reset-confirm");
    var smazat = potvrzeni.querySelector(".reset-yes");
    var zrusit = potvrzeni.querySelector(".reset-no");

    function ukaz(otevrit) {
      potvrzeni.hidden = !otevrit;
      tlacitko.setAttribute("aria-expanded", otevrit ? "true" : "false");
      (otevrit ? zrusit : tlacitko).focus();
    }

    tlacitko.addEventListener("click", function () { ukaz(potvrzeni.hidden); });
    zrusit.addEventListener("click", function () { ukaz(false); });
    potvrzeni.addEventListener("keydown", function (e) { if (e.key === "Escape") ukaz(false); });

    smazat.addEventListener("click", function () {
      try { window.localStorage.removeItem(KLIC_ULOZISTE); } catch (e) { /* nevadí */ }
      document.querySelectorAll("textarea[data-tip]").forEach(function (pole) { pole.value = ""; });
      // Zpět na úvod bez # v adrese a načíst znovu
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      window.location.reload();
    });
  }


  /* ---------- 8. SNÍH V ÚVODNÍ SCÉNĚ ---------- */

  function nahodne(seed) {
    // jednoduchý generátor, aby hvězdy byly pokaždé na stejném místě
    var x = seed;
    return function () {
      x = (x * 9301 + 49297) % 233280;
      return x / 233280;
    };
  }

  function vyzdobScenu() {
    var scena = document.querySelector(".hero-scene");
    if (!scena) return;
    var rnd = nahodne(42);

    var hvezdy = scena.querySelector(".hero-stars");
    for (var i = 0; i < 60; i++) {
      hvezdy.appendChild(svg("circle", {
        cx: (rnd() * 1120).toFixed(1),
        cy: (rnd() * 230).toFixed(1),
        r: (0.6 + rnd() * 1.3).toFixed(2),
        fill: "#fff",
        opacity: (0.35 + rnd() * 0.6).toFixed(2)
      }));
    }

    var snih = scena.querySelector(".hero-snow");
    for (var j = 0; j < 55; j++) {
      var vlocka = svg("circle", {
        cx: (rnd() * 1120).toFixed(1),
        cy: (rnd() * 380).toFixed(1),
        r: (1 + rnd() * 2.2).toFixed(2),
        "class": "flake",
        opacity: (0.5 + rnd() * 0.5).toFixed(2)
      });
      var trvani = 9 + rnd() * 9;
      vlocka.style.animationDuration = trvani.toFixed(1) + "s";
      vlocka.style.animationDelay = (-rnd() * trvani).toFixed(1) + "s";
      snih.appendChild(vlocka);
    }
  }


  /* ---------- SPUŠTĚNÍ ---------- */

  vytvorMenu();
  vytvorStrankovani();
  // Grafy kreslíme až po zobrazení stránek, aby šla zjistit barva papíru
  stranky.forEach(function (s) { s.classList.add("is-active"); });
  document.querySelectorAll("[data-chart]").forEach(nakresliGraf);
  document.querySelectorAll(".quiz").forEach(nastavKviz);
  nastavTipy();
  nastavReset();
  vyzdobScenu();
  window.addEventListener("hashchange", zobrazStranku);
  zobrazStranku();
})();
