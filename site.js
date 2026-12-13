"use strict";

const menuButton = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");
const compactNav = window.matchMedia("(max-width: 61.5rem)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function showMenu(expanded) {
  menuButton.setAttribute("aria-expanded", String(expanded));
  siteNav.hidden = compactNav.matches && !expanded;
}

function updateNavigation() {
  menuButton.hidden = !compactNav.matches;
  showMenu(false);
}

menuButton.addEventListener("click", () => {
  showMenu(menuButton.getAttribute("aria-expanded") !== "true");
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    showMenu(false);
    menuButton.focus();
  }
});
compactNav.addEventListener("change", updateNavigation);
updateNavigation();

if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const reveals = document.querySelectorAll(
    ".heart-stage, .section-header, .focus-card, .split > *, .events-layout > *, .impact-wall, .inline-note, .final-call"
  );
  const observer = new IntersectionObserver((entries) => {
    let delay = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.style.setProperty("--reveal-delay", `${delay}ms`);
      entry.target.classList.add("has-revealed");
      observer.unobserve(entry.target);
      delay = Math.min(delay + 65, 130);
    }
  }, { threshold: 0.08 });
  reveals.forEach((element) => observer.observe(element));
}

const heartStage = document.querySelector("[data-heart-stage]");
if (heartStage) {
  const trace = heartStage.querySelector(".trace");
  const context = trace.getContext("2d");
  const pulseButton = heartStage.querySelector(".pulse-toggle");
  const wave = [[0, 0], [16, -6], [26, 0], [35, 8], [46, -36], [57, 27],
    [69, 0], [80, -8], [94, 0]];
  const spacing = trace.width / 2;
  let animationFrame;
  let startedAt;

  function drawTrace(offset, amplitude, active = false) {
    if (!context) return;
    const baseline = 66;
    context.clearRect(0, 0, trace.width, trace.height);
    context.beginPath();
    context.moveTo(-spacing, baseline);
    for (let start = offset - spacing; start < trace.width; start += spacing) {
      for (const [x, y] of wave) {
        context.lineTo(start + x, baseline + y * amplitude);
      }
    }
    context.lineTo(trace.width + spacing, baseline);
    context.strokeStyle = active ? "#a71d45" : "#be4b70";
    context.lineWidth = active ? 2.5 : 1.6;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
  }

  function beatShape(phase, center, width) {
    const distance = Math.min(Math.abs(phase - center) / width, 1);
    return (1 + Math.cos(Math.PI * distance)) / 2;
  }

  function animatePulse(time) {
    startedAt ??= time;
    const elapsed = time - startedAt;
    const gentle = reducedMotion.matches;
    const phase = (elapsed % 1160) / 1160;
    if (gentle && elapsed >= 550) {
      setPulse(false);
      return;
    }
    const expansion = beatShape(phase, 0.12, 0.10) + 0.62 * beatShape(phase, 0.32, 0.09);
    const contraction = beatShape(phase, 0.23, 0.07);
    const intensity = gentle ? 0.45 : 1;
    heartStage.style.setProperty("--beat-x", 1 + intensity * (0.145 * expansion - 0.035 * contraction));
    heartStage.style.setProperty("--beat-y", 1 + intensity * (0.09 * expansion - 0.045 * contraction));
    const offset = gentle ? 108 - 18 * expansion : (108 + spacing * (1 - phase)) % spacing;
    drawTrace(offset, 1 + intensity * 0.5 * expansion, true);
    animationFrame = requestAnimationFrame(animatePulse);
  }

  function updatePulse() {
    cancelAnimationFrame(animationFrame);
    startedAt = undefined;
    heartStage.style.removeProperty("--beat-x");
    heartStage.style.removeProperty("--beat-y");
    const active = pulseButton.getAttribute("aria-pressed") === "true";
    drawTrace(108, 1, active);
    if (active) {
      animationFrame = requestAnimationFrame(animatePulse);
    }
  }

  function setPulse(active) {
    heartStage.classList.toggle("is-pulsing", active);
    pulseButton.setAttribute("aria-pressed", String(active));
    updatePulse();
  }

  drawTrace(108, 1);
  pulseButton.hidden = false;
  pulseButton.addEventListener("click", () => {
    setPulse(pulseButton.getAttribute("aria-pressed") !== "true");
  });
  reducedMotion.addEventListener("change", updatePulse);

  const motion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const resetHeart = () => {
    heartStage.classList.remove("is-tilting");
    for (const property of ["--turn-x", "--turn-y", "--move-x", "--move-y"]) {
      heartStage.style.removeProperty(property);
    }
  };
  let touchDrag;
  heartStage.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || !event.isPrimary || reducedMotion.matches || event.target.closest("button")) return;
    touchDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    heartStage.setPointerCapture(event.pointerId);
  });
  heartStage.addEventListener("pointermove", (event) => {
    const dragging = touchDrag?.id === event.pointerId;
    if (!dragging && (event.pointerType === "touch" || !motion.matches)) return;
    const bounds = heartStage.getBoundingClientRect();
    const clampTilt = (value) => Math.max(-0.5, Math.min(0.5, value));
    const x = clampTilt(dragging ? (event.clientX - touchDrag.x) / 140 : (event.clientX - bounds.left) / bounds.width - 0.5);
    const y = clampTilt(dragging ? (event.clientY - touchDrag.y) / 140 : (event.clientY - bounds.top) / bounds.height - 0.5);
    heartStage.classList.add("is-tilting");
    heartStage.style.setProperty("--turn-x", `${y * -20}deg`);
    heartStage.style.setProperty("--turn-y", `${x * 29}deg`);
    heartStage.style.setProperty("--move-x", `${x * 17}px`);
    heartStage.style.setProperty("--move-y", `${y * 17}px`);
  });
  heartStage.addEventListener("lostpointercapture", (event) => {
    if (touchDrag?.id !== event.pointerId) return;
    touchDrag = undefined;
    resetHeart();
  });
  heartStage.addEventListener("pointerleave", resetHeart);
  motion.addEventListener("change", resetHeart);
}

for (const visual of document.querySelectorAll("[data-project-visual]")) {
  const model = visual.querySelector(".project-object");
  const button = visual.querySelector(".project-spin");
  for (const side of ["back", "left", "right", "top", "bottom"]) {
    const face = document.createElement("span");
    face.className = `project-face project-face--${side}`;
    model.append(face);
  }

  let rotation;
  button.hidden = false;
  button.addEventListener("click", () => {
    rotation?.cancel();
    if (reducedMotion.matches || typeof model.animate !== "function") {
      model.classList.toggle("is-turned");
      return;
    }
    model.classList.remove("is-turned");
    rotation = model.animate(
      [{ transform: "rotateX(-17deg) rotateY(-28deg)" }, { transform: "rotateX(-17deg) rotateY(332deg)" }],
      { duration: 850, easing: "cubic-bezier(.32, .08, .2, 1)" }
    );
  });
  reducedMotion.addEventListener("change", () => rotation?.cancel());
}

const impactWall = document.querySelector("[data-impact-wall]");
if (impactWall) {
  const photos = CLUB_GALLERY.photos.filter((photo) => photo.src && photo.alt);
  const photo = impactWall.querySelector(".wall-photo");
  const image = photo.querySelector("img");
  const caption = photo.querySelector("figcaption");
  const controls = impactWall.querySelector(".photo-controls");
  const layers = impactWall.querySelectorAll(".photo-layer img");
  const defaultImage = image.getAttribute("src");
  const defaultAlt = image.alt;
  let photoIndex = 0;

  function showPhoto() {
    const entry = photos[photoIndex];
    photo.classList.add("has-photo");
    image.alt = entry.alt;
    image.src = entry.src;
    caption.textContent = entry.caption || entry.alt;
    if (photos.length > 1) caption.append(` (${photoIndex + 1} of ${photos.length})`);
    layers.forEach((layer, index) => {
      const offset = index + 1;
      if (offset >= photos.length) return;
      layer.src = photos[(photoIndex + offset) % photos.length].src;
      layer.hidden = false;
    });
  }

  image.addEventListener("error", () => {
    if (!photo.classList.contains("has-photo")) return;
    photo.classList.remove("has-photo");
    image.src = defaultImage;
    image.alt = defaultAlt;
    caption.textContent = "Photo unavailable.";
  });
  layers.forEach((layer) => layer.addEventListener("error", () => { layer.hidden = true; }));
  if (photos.length) showPhoto();
  if (photos.length > 1) {
    controls.hidden = false;
    controls.addEventListener("click", (event) => {
      const button = event.target.closest("[data-photo-step]");
      if (!button) return;
      photoIndex = (photoIndex + Number(button.dataset.photoStep) + photos.length) % photos.length;
      showPhoto();
    });
  }

  const results = impactWall.querySelector(".impact-stats");
  const labels = {
    members: "Members",
    volunteerHours: "Volunteer hours",
    projects: "Projects completed",
    fundsRaised: "Funds raised",
    peopleReached: "People reached",
  };
  const numberFormat = new Intl.NumberFormat("en-US");
  const currencyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  for (const [key, label] of Object.entries(labels)) {
    const value = CLUB_GALLERY.impact[key];
    if (!Number.isFinite(value) || value < 0) continue;
    const group = document.createElement("div");
    const term = document.createElement("dt");
    const total = document.createElement("dd");
    term.textContent = label;
    total.textContent = (key === "fundsRaised" ? currencyFormat : numberFormat).format(value);
    group.append(term, total);
    results.append(group);
  }
  if (results.childElementCount > 0) {
    impactWall.querySelector(".impact-empty").hidden = true;
    results.hidden = false;
  }
}

const calendar = document.querySelector("[data-calendar]");
if (calendar) {
  const today = new Date();
  const monthLabel = calendar.querySelector("#calendar-month");
  const table = calendar.querySelector(".calendar-table");
  const controls = calendar.querySelector(".calendar-controls");
  const days = table.tBodies[0];
  const eventList = calendar.querySelector("#calendar-events");
  const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
  const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const padDate = (number) => String(number).padStart(2, "0");
  let visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  let monthAnimations = [];

  function renderEventList(events) {
    eventList.replaceChildren();
    if (!events.length) {
      const message = document.createElement("p");
      message.textContent = "No events posted for this month.";
      eventList.append(message);
      return;
    }

    const list = document.createElement("ul");
    for (const event of events) {
      const item = document.createElement("li");
      const date = document.createElement("time");
      date.dateTime = event.date;
      date.textContent = dateFormatter.format(new Date(event.date));
      const title = document.createElement("strong");
      title.textContent = event.title;
      item.append(date, " · ", title);
      if (event.details) {
        const details = document.createElement("p");
        details.textContent = event.details;
        item.append(details);
      }
      list.append(item);
    }
    eventList.append(list);
  }

  function renderCalendar() {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const monthName = monthFormatter.format(visibleMonth);
    const datePrefix = `${year}-${padDate(month + 1)}-`;
    const events = CLUB_EVENTS.filter((event) => event.date.startsWith(datePrefix))
      .sort((first, second) => first.date.localeCompare(second.date));
    const eventDates = new Set(events.map((event) => Number(event.date.slice(-2))));
    const offset = visibleMonth.getDay();
    const lastDay = new Date(year, month + 1, 0).getDate();
    const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

    monthLabel.textContent = monthName;
    days.replaceChildren();
    for (let week = 0; week < Math.ceil((offset + lastDay) / 7); week++) {
      const row = days.insertRow();
      for (let column = 0; column < 7; column++) {
        const day = week * 7 + column - offset + 1;
        const cell = row.insertCell();
        if (day < 1 || day > lastDay) continue;
        const date = document.createElement("span");
        date.textContent = day;
        if (isCurrentMonth && day === today.getDate()) date.setAttribute("aria-current", "date");
        if (eventDates.has(day)) {
          cell.classList.add("has-events");
          date.setAttribute("aria-label", `${day}, event scheduled`);
        }
        cell.append(date);
      }
    }
    renderEventList(events);
  }

  for (const button of controls.querySelectorAll("[data-month-step]")) {
    button.addEventListener("click", () => {
      const step = Number(button.dataset.monthStep);
      visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + step, 1);
      monthAnimations.forEach((animation) => animation.cancel());
      monthAnimations = [];
      renderCalendar();
      if (!reducedMotion.matches && typeof days.animate === "function") {
        const keyframes = [
          { opacity: 0.35, transform: `translateX(${step * 8}px)` },
          { opacity: 1, transform: "translateX(0)" }
        ];
        const timing = { duration: 240, easing: "cubic-bezier(.2, .75, .25, 1)" };
        monthAnimations = [monthLabel, days, eventList].map((element) => element.animate(keyframes, timing));
      }
    });
  }
  reducedMotion.addEventListener("change", () => {
    monthAnimations.forEach((animation) => animation.cancel());
    monthAnimations = [];
  });

  renderCalendar();
  table.hidden = false;
  controls.hidden = false;
}
