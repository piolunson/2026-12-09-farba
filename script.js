(function () {
  "use strict";

  var KEY = "farba.v1";
  var roomTpl = document.getElementById("room-tpl");
  var openingTpl = document.getElementById("opening-tpl");
  var roomsEl = document.getElementById("rooms");
  var emptyEl = document.getElementById("empty");
  var reserveInput = document.getElementById("reserve");
  var state = load();

  reserveInput.value = state.reserve;
  renderRooms();
  updateSummary();
  save();

  document.getElementById("add-room").addEventListener("click", function () {
    var room = blankRoom();
    state.rooms.push(room);
    save();
    var node = renderRoom(room);
    roomsEl.append(node);
    toggleEmpty();
    node.querySelector("[data-field=name]").focus();
    updateSummary();
  });

  document.getElementById("clear").addEventListener("click", function (event) {
    if (!arm(event.currentTarget, "Wyczyścić?")) return;
    state.rooms = [];
    save();
    roomsEl.replaceChildren();
    toggleEmpty();
    updateSummary();
  });

  document.getElementById("copy").addEventListener("click", function () {
    var text = shoppingText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setStatus("Skopiowano listę zakupów.");
      }, function () {
        setStatus("Zaznacz tekst na liście poniżej — schowek jest niedostępny.");
        document.querySelector(".plain").open = true;
      });
    } else {
      setStatus("Zaznacz tekst na liście poniżej — schowek jest niedostępny.");
      document.querySelector(".plain").open = true;
    }
  });

  reserveInput.addEventListener("input", function () {
    state.reserve = reserveInput.value;
    save();
    roomsEl.querySelectorAll(".room").forEach(updateRoomResult);
    updateSummary();
  });

  roomsEl.addEventListener("input", onEdit);
  roomsEl.addEventListener("change", onEdit);
  roomsEl.addEventListener("click", onClick);

  document.addEventListener("click", function (event) {
    if (!event.target.closest("[data-action], #clear")) {
      document.querySelectorAll(".is-confirm").forEach(disarm);
    }
  });

  function onEdit(event) {
    var article = event.target.closest(".room");
    if (!article) return;
    syncRoom(article);
    updateChrome(article);
    updateRoomResult(article);
    save();
    updateSummary();
  }

  function onClick(event) {
    var btn = event.target.closest("button");
    if (!btn) return;
    var article = btn.closest(".room");
    var action = btn.dataset.action;
    if (action === "delete-room") {
      if (!arm(btn, "Usunąć?")) return;
      var id = article.dataset.id;
      state.rooms = state.rooms.filter(function (room) { return room.id !== id; });
      article.remove();
      save();
      toggleEmpty();
      updateSummary();
    }
    if (action === "add-opening") {
      var room = roomById(article.dataset.id);
      var opening = { id: uid(), kind: "okno", w: "", h: "" };
      room.openings.push(opening);
      var node = renderOpening(opening);
      article.querySelector("[data-openings]").append(node);
      save();
      node.querySelector("[data-ofield=w]").focus();
    }
    if (action === "delete-opening") {
      if (!arm(btn, "Usunąć?")) return;
      var row = btn.closest(".opening");
      var room = roomById(article.dataset.id);
      room.openings = room.openings.filter(function (op) { return op.id !== row.dataset.id; });
      row.remove();
      syncRoom(article);
      updateRoomResult(article);
      save();
      updateSummary();
    }
  }

  function arm(btn, label) {
    if (btn.dataset.confirm === "1") {
      disarm(btn);
      return true;
    }
    document.querySelectorAll(".is-confirm").forEach(disarm);
    btn.dataset.confirm = "1";
    btn.dataset.label = btn.textContent;
    btn.textContent = label;
    btn.classList.add("is-confirm");
    return false;
  }

  function disarm(btn) {
    if (btn.dataset.label) btn.textContent = btn.dataset.label;
    btn.dataset.confirm = "";
    btn.classList.remove("is-confirm");
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw == null) return seed();
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.rooms)) return seed();
      data.reserve = data.reserve == null ? "10" : String(data.reserve);
      data.rooms = data.rooms.map(normalizeRoom);
      return data;
    } catch (err) {
      return seed();
    }
  }

  function seed() {
    return { reserve: "10", rooms: [exampleRoom()] };
  }

  function exampleRoom() {
    return normalizeRoom({
      id: uid(),
      name: "Salon",
      mode: "room",
      length: "5",
      width: "4",
      height: "2,6",
      walls: true,
      ceiling: false,
      coats: "2",
      coverage: "10",
      canSize: "2.5",
      customCan: "",
      price: "",
      openings: [
        { id: uid(), kind: "okno", w: "1,4", h: "1,2" },
        { id: uid(), kind: "drzwi", w: "0,9", h: "2" }
      ]
    });
  }

  function blankRoom() {
    return normalizeRoom({
      id: uid(),
      name: "Pomieszczenie",
      mode: "room",
      length: "",
      width: "",
      height: "2,6",
      walls: true,
      ceiling: false,
      coats: "2",
      coverage: "10",
      canSize: "2.5",
      customCan: "",
      price: "",
      openings: []
    });
  }

  function normalizeRoom(room) {
    room = room || {};
    var openings = Array.isArray(room.openings) ? room.openings : [];
    return {
      id: String(room.id || uid()),
      name: clip(room.name, "Pomieszczenie"),
      mode: room.mode === "wall" ? "wall" : "room",
      length: str(room.length),
      width: str(room.width),
      height: str(room.height),
      walls: room.walls !== false,
      ceiling: !!room.ceiling,
      coats: ["1", "2", "3", "4"].indexOf(String(room.coats)) >= 0 ? String(room.coats) : "2",
      coverage: room.coverage == null ? "10" : str(room.coverage),
      canSize: ["0.75", "2.5", "5", "10", "custom"].indexOf(String(room.canSize)) >= 0 ? String(room.canSize) : "2.5",
      customCan: str(room.customCan),
      price: str(room.price),
      openings: openings.map(function (op) {
        return {
          id: String(op.id || uid()),
          kind: op.kind === "drzwi" ? "drzwi" : "okno",
          w: str(op.w),
          h: str(op.h)
        };
      })
    };
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      setStatus("");
    } catch (err) {
      setStatus("Nie udało się zapisać danych w tej przeglądarce.");
    }
  }

  function renderRooms() {
    roomsEl.replaceChildren();
    state.rooms.forEach(function (room) {
      roomsEl.append(renderRoom(room));
    });
    toggleEmpty();
  }

  function renderRoom(room) {
    var node = roomTpl.content.firstElementChild.cloneNode(true);
    node.dataset.id = room.id;
    prefixIds(node, room.id);
    node.querySelector("[data-field=name]").value = room.name;
    node.querySelector("[data-field=mode]").value = room.mode;
    node.querySelector("[data-field=coats]").value = room.coats;
    node.querySelector("[data-field=length]").value = room.length;
    node.querySelector("[data-field=width]").value = room.width;
    node.querySelector("[data-field=height]").value = room.height;
    node.querySelector("[data-field=walls]").checked = room.walls;
    node.querySelector("[data-field=ceiling]").checked = room.ceiling;
    node.querySelector("[data-field=coverage]").value = room.coverage;
    node.querySelector("[data-field=canSize]").value = room.canSize;
    node.querySelector("[data-field=customCan]").value = room.customCan;
    node.querySelector("[data-field=price]").value = room.price;
    var list = node.querySelector("[data-openings]");
    room.openings.forEach(function (op) { list.append(renderOpening(op)); });
    updateChrome(node);
    updateRoomResult(node);
    return node;
  }

  function renderOpening(op) {
    var node = openingTpl.content.firstElementChild.cloneNode(true);
    node.dataset.id = op.id;
    node.querySelector("[data-ofield=kind]").value = op.kind;
    node.querySelector("[data-ofield=w]").value = op.w;
    node.querySelector("[data-ofield=h]").value = op.h;
    return node;
  }

  function prefixIds(root, prefix) {
    root.querySelectorAll("[id]").forEach(function (el) {
      el.id = prefix + "-" + el.id;
    });
    root.querySelectorAll("label[for]").forEach(function (el) {
      el.htmlFor = prefix + "-" + el.htmlFor;
    });
    var hint = root.querySelector("[aria-describedby]");
    if (hint) hint.setAttribute("aria-describedby", prefix + "-" + hint.getAttribute("aria-describedby"));
  }

  function syncRoom(article) {
    var room = roomById(article.dataset.id);
    if (!room) return;
    room.name = clip(field(article, "name").value, "Pomieszczenie");
    room.mode = field(article, "mode").value === "wall" ? "wall" : "room";
    room.coats = field(article, "coats").value;
    room.length = field(article, "length").value;
    room.width = field(article, "width").value;
    room.height = field(article, "height").value;
    room.walls = field(article, "walls").checked;
    room.ceiling = field(article, "ceiling").checked;
    room.coverage = field(article, "coverage").value;
    room.canSize = field(article, "canSize").value;
    room.customCan = field(article, "customCan").value;
    room.price = field(article, "price").value;
    room.openings = Array.prototype.map.call(article.querySelectorAll(".opening"), function (row) {
      return {
        id: row.dataset.id,
        kind: row.querySelector("[data-ofield=kind]").value === "drzwi" ? "drzwi" : "okno",
        w: row.querySelector("[data-ofield=w]").value,
        h: row.querySelector("[data-ofield=h]").value
      };
    });
  }

  function updateChrome(article) {
    var wall = field(article, "mode").value === "wall";
    article.classList.toggle("is-wall", wall);
    var custom = field(article, "canSize").value === "custom";
    article.querySelector(".custom-can").hidden = !custom;
  }

  function updateRoomResult(article) {
    var room = roomById(article.dataset.id);
    var box = article.querySelector("[data-result]");
    var reserve = reservePct();
    box.replaceChildren();
    box.classList.remove("is-error");
    clearInvalid(article);
    if (!reserve.ok) {
      if (isEmpty(room)) {
        box.append(p("Podaj wymiary, a policzę farbę."));
        return;
      }
      box.classList.add("is-error");
      box.append(p("Popraw zapas w podsumowaniu (liczba od 0 do 300)."));
      return;
    }
    var result = calc(room, reserve.value);
    if (result.state === "empty") {
      box.append(p("Podaj wymiary, a policzę farbę."));
      return;
    }
    if (result.state === "error") {
      box.classList.add("is-error");
      markInvalid(article, result);
      var list = document.createElement("ul");
      result.errors.forEach(function (msg) {
        var li = document.createElement("li");
        li.textContent = msg;
        list.append(li);
      });
      box.append(list);
      return;
    }
    var rows = document.createElement("dl");
    rows.className = "rows";
    addRow(rows, room.mode === "wall" ? "Ściana" : "Ściany", area(result.wallsArea));
    if (room.mode !== "wall") addRow(rows, "Sufit", result.ceilingArea > 0 ? area(result.ceilingArea) : "—");
    addRow(rows, "Otwory", area(result.openingsArea));
    addRow(rows, "Netto", area(result.net));
    addRow(rows, "Do pokrycia", area(result.withReserve));
    addRow(rows, "Farba", liters(result.liters));
    addRow(rows, "Puszki", result.cans + " × " + liters(result.can));
    addRow(rows, "Koszt", result.cost == null ? "—" : money(result.cost));
    box.append(rows);
    if (result.clipped) box.append(p("Otwory są większe niż malowana powierzchnia — przyjęto 0 m²."));
  }

  function updateSummary() {
    var reserve = reservePct();
    var note = document.getElementById("sum-note");
    var breakdown = document.getElementById("can-breakdown");
    breakdown.replaceChildren();
    if (!reserve.ok) {
      setTotals("—", "—", "—", "—");
      note.textContent = "Podaj zapas jako liczbę od 0 do 300.";
      document.getElementById("plaintext").textContent = shoppingText();
      return;
    }
    var ok = [];
    var skipped = 0;
    state.rooms.forEach(function (room) {
      var result = calc(room, reserve.value);
      if (result.state === "ok") ok.push({ room: room, result: result });
      else if (result.state === "error") skipped += 1;
    });
    if (!ok.length) {
      setTotals("—", "—", "—", "—");
      note.textContent = skipped ? "Uzupełnij wymiary, żeby zobaczyć sumę." : "Dodaj pomieszczenie z wymiarami.";
      document.getElementById("plaintext").textContent = shoppingText();
      return;
    }
    var areaSum = 0;
    var literSum = 0;
    var canSum = 0;
    var costSum = 0;
    var priced = 0;
    var groups = {};
    ok.forEach(function (item) {
      areaSum += item.result.withReserve;
      literSum += item.result.liters;
      canSum += item.result.cans;
      var key = String(item.result.can);
      groups[key] = (groups[key] || 0) + item.result.cans;
      if (item.result.cost != null) {
        costSum += item.result.cost;
        priced += 1;
      }
    });
    var costText = "—";
    if (priced === ok.length) costText = money(costSum);
    else if (priced > 0) costText = money(costSum);
    setTotals(area(areaSum), liters(literSum), String(canSum), costText);
    Object.keys(groups).map(Number).sort(function (a, b) { return a - b; }).forEach(function (size) {
      var li = document.createElement("li");
      var name = document.createElement("span");
      name.textContent = liters(size);
      var count = document.createElement("span");
      count.textContent = groups[String(size)] + " szt.";
      li.append(name, count);
      breakdown.append(li);
    });
    if (skipped && priced > 0 && priced < ok.length) {
      note.textContent = "Pominięto " + skipped + " z błędami. Cena jest niepełna — brak jej w części pomieszczeń.";
    } else if (skipped) {
      note.textContent = "Pominięto pomieszczenia z błędnymi wymiarami (" + skipped + ").";
    } else if (priced > 0 && priced < ok.length) {
      note.textContent = "Koszt jest niepełny — nie każde pomieszczenie ma cenę puszki.";
    } else {
      note.textContent = "";
    }
    document.getElementById("plaintext").textContent = shoppingText();
  }

  function shoppingText() {
    var reserve = reservePct();
    var lines = ["Farba — lista zakupów"];
    if (!reserve.ok) {
      lines.push("Popraw zapas (0–300%), żeby policzyć listę.");
      return lines.join("\n");
    }
    lines.push("Zapas: " + fmt(reserve.value, reserve.value % 1 ? 1 : 0) + "%", "");
    var any = false;
    var literSum = 0;
    var canSum = 0;
    var costSum = 0;
    var priced = 0;
    var counted = 0;
    state.rooms.forEach(function (room) {
      var result = calc(room, reserve.value);
      if (result.state !== "ok") return;
      any = true;
      counted += 1;
      literSum += result.liters;
      canSum += result.cans;
      lines.push(room.name + (room.mode === "wall" ? " (ściana)" : ""));
      lines.push("  do pokrycia " + area(result.withReserve));
      lines.push("  " + liters(result.liters) + " → " + result.cans + " × " + liters(result.can));
      if (result.cost != null) {
        lines.push("  " + money(result.cost));
        costSum += result.cost;
        priced += 1;
      }
      lines.push("");
    });
    if (!any) {
      lines.push("Brak policzonych pomieszczeń.");
      return lines.join("\n");
    }
    lines.push("Razem: " + liters(literSum) + ", " + canSum + " puszek");
    if (priced === counted) lines.push("Koszt: " + money(costSum));
    else if (priced > 0) lines.push("Koszt (niepełny): " + money(costSum));
    return lines.join("\n").replace(/\n$/, "");
  }

  function calc(room, reserve) {
    if (isEmpty(room)) return { state: "empty" };
    var L = num(room.length);
    var W = num(room.width);
    var H = num(room.height);
    var coats = num(room.coats);
    var coverage = num(room.coverage);
    var can = room.canSize === "custom" ? num(room.customCan) : num(room.canSize);
    var price = String(room.price).trim() === "" ? null : num(room.price);
    var errors = [];
    if (room.mode === "wall") {
      if (!(L > 0)) errors.push("Podaj szerokość ściany większą od zera.");
      if (!(H > 0)) errors.push("Podaj wysokość większą od zera.");
    } else {
      if (!(L > 0)) errors.push("Podaj długość większą od zera.");
      if (!(W > 0)) errors.push("Podaj szerokość większą od zera.");
      if (!(H > 0)) errors.push("Podaj wysokość większą od zera.");
      if (!room.walls && !room.ceiling) errors.push("Zaznacz ściany albo sufit.");
    }
    if (!(coats > 0)) errors.push("Wybierz liczbę warstw.");
    if (!(coverage > 0)) errors.push("Wydajność musi być większa od zera.");
    if (!(can > 0)) errors.push("Pojemność puszki musi być większa od zera.");
    if (price != null && !(price >= 0)) errors.push("Cena nie może być ujemna.");
    var openingsArea = 0;
    (room.openings || []).forEach(function (op) {
      var wEmpty = String(op.w).trim() === "";
      var hEmpty = String(op.h).trim() === "";
      if (wEmpty && hEmpty) return;
      var w = num(op.w);
      var h = num(op.h);
      if (wEmpty || hEmpty || !(w >= 0) || !(h >= 0)) {
        errors.push("Uzupełnij oba wymiary każdego otworu liczbami nieujemnymi.");
        return;
      }
      openingsArea += w * h;
    });
    if (errors.length) return { state: "error", errors: unique(errors) };
    var wallsArea = 0;
    var ceilingArea = 0;
    if (room.mode === "wall") wallsArea = L * H;
    else {
      if (room.walls) wallsArea = 2 * (L + W) * H;
      if (room.ceiling) ceilingArea = L * W;
    }
    var gross = wallsArea + ceilingArea;
    var net = Math.max(0, gross - openingsArea);
    var withReserve = net * coats * (1 + reserve / 100);
    var litersNeeded = withReserve / coverage;
    return {
      state: "ok",
      wallsArea: wallsArea,
      ceilingArea: ceilingArea,
      openingsArea: openingsArea,
      net: net,
      withReserve: withReserve,
      liters: litersNeeded,
      cans: cansNeeded(litersNeeded, can),
      can: can,
      cost: price == null ? null : cansNeeded(litersNeeded, can) * price,
      clipped: openingsArea > gross + 1e-9
    };
  }

  function isEmpty(room) {
    var dims = room.mode === "wall" ? [room.length] : [room.length, room.width];
    var dimsEmpty = dims.every(function (value) { return String(value).trim() === ""; });
    var openingsEmpty = (room.openings || []).every(function (op) {
      return String(op.w).trim() === "" && String(op.h).trim() === "";
    });
    return dimsEmpty && openingsEmpty;
  }

  function markInvalid(article, result) {
    var text = result.errors.join(" ");
    if (text.indexOf("szerokość ściany") >= 0 || text.indexOf("długość") >= 0) field(article, "length").setAttribute("aria-invalid", "true");
    if (text.indexOf("szerokość większą") >= 0) field(article, "width").setAttribute("aria-invalid", "true");
    if (text.indexOf("wysokość") >= 0) field(article, "height").setAttribute("aria-invalid", "true");
    if (text.indexOf("Wydajność") >= 0) field(article, "coverage").setAttribute("aria-invalid", "true");
    if (text.indexOf("Pojemność") >= 0) field(article, "customCan").setAttribute("aria-invalid", "true");
    if (text.indexOf("Cena") >= 0) field(article, "price").setAttribute("aria-invalid", "true");
    if (text.indexOf("otworu") >= 0) {
      article.querySelectorAll(".opening").forEach(function (row) {
        var w = row.querySelector("[data-ofield=w]");
        var h = row.querySelector("[data-ofield=h]");
        var wEmpty = w.value.trim() === "";
        var hEmpty = h.value.trim() === "";
        if (wEmpty && hEmpty) return;
        if (wEmpty || !(num(w.value) >= 0)) w.setAttribute("aria-invalid", "true");
        if (hEmpty || !(num(h.value) >= 0)) h.setAttribute("aria-invalid", "true");
      });
    }
  }

  function clearInvalid(article) {
    article.querySelectorAll("[aria-invalid]").forEach(function (el) {
      el.removeAttribute("aria-invalid");
    });
  }

  function reservePct() {
    var n = num(state.reserve);
    if (n == null || Number.isNaN(n) || n < 0 || n > 300) return { ok: false };
    return { ok: true, value: n };
  }

  function cansNeeded(litersNeeded, can) {
    if (!(litersNeeded > 0)) return 0;
    var raw = litersNeeded / can;
    var nearest = Math.round(raw);
    if (Math.abs(raw - nearest) < 1e-6) return nearest;
    return Math.ceil(raw);
  }

  function setTotals(areaText, literText, cansText, costText) {
    document.getElementById("total-area").textContent = areaText;
    document.getElementById("total-liters").textContent = literText;
    document.getElementById("total-cans").textContent = cansText;
    document.getElementById("total-cost").textContent = costText;
  }

  function addRow(dl, label, value) {
    var wrap = document.createElement("div");
    var dt = document.createElement("dt");
    var dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value;
    wrap.append(dt, dd);
    dl.append(wrap);
  }

  function toggleEmpty() {
    emptyEl.hidden = state.rooms.length > 0;
  }

  function roomById(id) {
    return state.rooms.filter(function (room) { return room.id === id; })[0];
  }

  function field(article, name) {
    return article.querySelector('[data-field="' + name + '"]');
  }

  function num(value) {
    var s = String(value == null ? "" : value).trim().replace(/\s+/g, "").replace(",", ".");
    if (s === "") return null;
    var n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function fmt(n, digits) {
    return new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(n);
  }

  function area(n) { return fmt(n, 1) + "\u00a0m²"; }
  function liters(n) {
    return new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(n) + "\u00a0l";
  }
  function money(n) { return fmt(n, 2) + "\u00a0zł"; }

  function p(text) {
    var el = document.createElement("p");
    el.textContent = text;
    return el;
  }

  function setStatus(text) {
    document.getElementById("status").textContent = text;
  }

  function unique(list) {
    return list.filter(function (item, index) { return list.indexOf(item) === index; });
  }

  function str(value) {
    return value == null ? "" : String(value);
  }

  function clip(value, fallback) {
    var text = str(value).trim();
    return (text || fallback).slice(0, 80);
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }
})();
