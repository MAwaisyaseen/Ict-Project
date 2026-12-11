const cities = {
  "Islamabad": [33.6844, 73.0479],
  "Karachi": [24.8607, 67.0011],
  "Lahore": [31.5204, 74.3587],
  "Peshawar": [34.0151, 71.5249],
  "Quetta": [30.1798, 66.9750],
  "Multan": [30.1575, 71.5249],
  "Faisalabad": [31.4504, 73.1350],
  "Rawalpindi": [33.5651, 73.0169],
  "Hyderabad": [25.3960, 68.3578],
  "Sialkot": [32.4945, 74.5229],
  "Gilgit": [35.9208, 74.3089],
  "Muzaffarabad": [34.3700, 73.4711],
  "Sukkur": [27.7052, 68.8574],
  "Bahawalpur": [29.3956, 71.6836],
  "Gwadar": [25.1264, 62.3225]
};

const prayerNames = [
  "Fajr",
  "Sunrise",
  "Dhuhr",
  "Asr",
  "Maghrib",
  "Isha"
];

let selectedCity = "Islamabad";
let currentData = null;
let lastFetchKey = "";

const $ = id => document.getElementById(id);
function localDate() {
  const d = new Date();

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fillCities() {
  ["cityHome", "cityPrayer"].forEach(id => {
    const s = $(id);

    s.innerHTML = Object.keys(cities)
      .map(c => `<option>${c}</option>`)
      .join("");

    s.value = selectedCity;
  });
}
function nav(page) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.toggle("active", p.id === page);
  });

  document.querySelectorAll("nav button").forEach(b => {
    b.classList.toggle("active", b.dataset.page === page);
  });

  if (page === "calendar") {
    renderCalendar();
  }
}

document.querySelectorAll("nav button").forEach(b => {
  b.addEventListener("click", () => nav(b.dataset.page));
});

$("cityHome").addEventListener("change", e => {
  changeCity(e.target.value);
});

$("cityPrayer").addEventListener("change", e => {
  changeCity(e.target.value);
});

// Change selected city
function changeCity(city) {
  selectedCity = city;

  $("cityHome").value = city;
  $("cityPrayer").value = city;

  loadPrayer($("prayerDate").value || localDate());
}

$("prayerDate").value = localDate();
$("calendarMonth").value = localDate().slice(0, 7);

$("todayBtn").addEventListener("click", () => {
  $("prayerDate").value = localDate();
  loadPrayer(localDate());
});


$("prayerDate").addEventListener("change", () => {
  loadPrayer($("prayerDate").value);
});


$("calendarType").addEventListener("change", renderCalendar);
$("calendarMonth").addEventListener("change", renderCalendar);

function formatTime(t) {
  return t?.split(" ")[0] || "—";
}

async function loadPrayer(date = localDate()) {
  const key = `${selectedCity}-${date}`;

  lastFetchKey = key;

  const [lat, lon] = cities[selectedCity];

  $("cityTitle").textContent = selectedCity;

  $("prayerHeading").textContent =
    `Prayer times — ${selectedCity} (${date})`;

  $("prayerTable").textContent = "Loading prayer times…";
  $("homePrayerTable").textContent = "Loading prayer times…";

  try {
    const url =
      `https://api.aladhan.com/v1/timings/${date}` +
      `?latitude=${lat}&longitude=${lon}&method=1`;

    const res = await fetch(url);

    if (!res.ok) {
      throw new Error("API response error");
    }

    const json = await res.json();

    if (json.code !== 200) {
      throw new Error("Could not load timings");
    }
    if (lastFetchKey !== key) {
      return;
    }

    currentData = json.data;

    const t = currentData.timings;
    const rows = prayerNames.map(n => `
      <tr>
        <td>${n}</td>
        <td><strong>${formatTime(t[n])}</strong></td>
      </tr>
    `).join("");

    const table = `
      <table>
        <thead>
          <tr>
            <th>Prayer</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
    $("prayerTable").innerHTML = table;
    $("homePrayerTable").innerHTML = table;

    $("gregDate").textContent =
      currentData.date.readable;

    $("hijriDate").textContent =
      `Hijri: ${currentData.date.hijri.day} ` +
      `${currentData.date.hijri.month.en} ` +
      `${currentData.date.hijri.year}`;
    $("liveDate").textContent =
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      });

    updateNextPrayer();

  } catch (err) {
    $("prayerTable").innerHTML =
      "<p>Unable to load prayer times. Please check your internet connection and try again.</p>";

    $("homePrayerTable").innerHTML =
      $("prayerTable").innerHTML;

    $("nextPrayer").textContent = "Unavailable";
  }
}

function updateNextPrayer() {
  if (!currentData) return;

  const t = currentData.timings;
  const now = new Date();

  const names = [
    "Fajr",
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha"
  ];

  let next = null;
  let nextDate = null;

  // Find next prayer time
  for (const name of names) {
    const [h, m] = formatTime(t[name])
      .split(":")
      .map(Number);

    const d = new Date();

    d.setHours(h, m, 0, 0);

    if (d > now) {
      next = name;
      nextDate = d;
      break;
    }
  }
  if (!next) {
    next = "Fajr";

    nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + 1);

    const [h, m] = formatTime(t.Fajr)
      .split(":")
      .map(Number);

    nextDate.setHours(h, m, 0, 0);
  }

  $("nextPrayer").textContent = next;

  $("nextTime").textContent =
    nextDate.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });

  const diff = Math.max(0, nextDate - now);

  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor(diff % 3600000 / 60000);
  const secs = Math.floor(diff % 60000 / 1000);

  $("nextCountdown").textContent =
    `Time remaining: ${hrs}h ${mins}m ${secs}s`;
}
function renderCalendar() {
  const type = $("calendarType").value;

  const month =
    $("calendarMonth").value ||
    localDate().slice(0, 7);

  const [y, m] = month.split("-").map(Number);

  const first = new Date(y, m - 1, 1);

  const days = new Date(y, m, 0).getDate();

  const offset = first.getDay();

  $("calendarHeading").textContent =
    type === "gregorian"
      ? first.toLocaleDateString(undefined, {
          month: "long",
          year: "numeric"
        })
      : `Hijri calendar view · ${first.toLocaleDateString(undefined, {
          month: "long",
          year: "numeric"
        })}`;

  $("calendarSummary").textContent =
    type === "gregorian"
      ? "Gregorian calendar (Christian calendar)"
      : "Hijri / Islamic calendar dates are shown using calculated conversion; local moon sighting can differ.";

  let cells = [
    "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"
  ].map(d => `<div class="day head">${d}</div>`).join("");
  for (let i = 0; i < offset; i++) {
    cells += '<div class="day"></div>';
  }

  for (let d = 1; d <= days; d++) {
    const today =
      type === "gregorian" &&
      y === new Date().getFullYear() &&
      m === new Date().getMonth() + 1 &&
      d === new Date().getDate();

    cells += `
      <div class="day ${today ? "today" : ""}">
        ${d}
      </div>
    `;
  }

  $("calendarGrid").innerHTML = cells;
}

fillCities();
loadPrayer();
renderCalendar();

setInterval(() => {
  updateNextPrayer();
  if (localDate() !== $("prayerDate").value) {
    $("prayerDate").value = localDate();

    $("calendarMonth").value =
      localDate().slice(0, 7);

    loadPrayer(localDate());
    renderCalendar();
  }
}, 1000);

