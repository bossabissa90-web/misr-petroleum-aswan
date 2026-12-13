const MAX_COMP = 13500;
const STATION_DISTANCE = 250; // متر للوصول لمحطة البنزين
let selectedFuel = "سولار";

const comp = {
  1: { type: "سولار", amount: 0 },
  2: { type: "سولار", amount: 0 }
};

const fuelBtns = document.querySelectorAll(".fuel-btn");
const fillC1Btn = document.getElementById("fill-c1-btn");
const fillC2Btn = document.getElementById("fill-c2-btn");
const clearC1Btn = document.getElementById("clear-c1-btn");
const clearC2Btn = document.getElementById("clear-c2-btn");
const startDriveBtn = document.getElementById("start-drive-btn");
const backDepotBtn = document.getElementById("back-depot-btn");
const depotMsg = document.getElementById("depot-msg");

const depotScreen = document.getElementById("depot-screen");
const driveScreen = document.getElementById("drive-screen");

const stationPanel = document.getElementById("station-panel");
const stationStatus = document.getElementById("station-status");
const engineOffBtn = document.getElementById("engine-off-btn");
const hose1Btn = document.getElementById("hose1-btn");
const hose2Btn = document.getElementById("hose2-btn");

fuelBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    fuelBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedFuel = btn.dataset.fuel;
  });
});

function updateDepotUI() {
  for (const id of [1, 2]) {
    const amtEl = document.getElementById(`c${id}-amount`);
    const typeEl = document.getElementById(`c${id}-type`);
    const barEl = document.getElementById(`c${id}-bar`);
    amtEl.textContent = comp[id].amount;
    typeEl.textContent = comp[id].type;
    const pct = Math.min(100, (comp[id].amount / MAX_COMP) * 100);
    barEl.style.width = `${pct}%`;
    barEl.style.background = pct >= 95 ? "#f59e0b" : "#22c55e";
  }
  const total = comp[1].amount + comp[2].amount;
  document.getElementById("total-load").textContent = total;
}

let fillInterval = null;
function startFilling(id) {
  stopFilling();
  if (comp[id].amount === 0) {
    comp[id].type = selectedFuel;
  } else if (comp[id].type !== selectedFuel) {
    depotMsg.textContent = `العين ${id} معباة بـ ${comp[id].type}، فرّغها الأول لتغيير النوع.`;
    return;
  }
  depotMsg.textContent = "";
  fillInterval = setInterval(() => {
    if (comp[id].amount < MAX_COMP) {
      comp[id].amount = Math.min(MAX_COMP, comp[id].amount + 250);
      updateDepotUI();
    } else {
      stopFilling();
      depotMsg.textContent = `العين ${id} وصلت للحد الأقصى (13,500).`;
    }
  }, 50);
}

function stopFilling() {
  clearInterval(fillInterval);
  fillInterval = null;
}

fillC1Btn.addEventListener("mousedown", () => startFilling(1));
fillC1Btn.addEventListener("touchstart", (e) => { e.preventDefault(); startFilling(1); });
fillC1Btn.addEventListener("mouseup", stopFilling);
fillC1Btn.addEventListener("mouseleave", stopFilling);
fillC1Btn.addEventListener("touchend", stopFilling);

fillC2Btn.addEventListener("mousedown", () => startFilling(2));
fillC2Btn.addEventListener("touchstart", (e) => { e.preventDefault(); startFilling(2); });
fillC2Btn.addEventListener("mouseup", stopFilling);
fillC2Btn.addEventListener("mouseleave", stopFilling);
fillC2Btn.addEventListener("touchend", stopFilling);

clearC1Btn.addEventListener("click", () => {
  comp[1].amount = 0;
  updateDepotUI();
  depotMsg.textContent = "تم تفريغ العين الأولى.";
});

clearC2Btn.addEventListener("click", () => {
  comp[2].amount = 0;
  updateDepotUI();
  depotMsg.textContent = "تم تفريغ العين الثانية.";
});

// محرك القيادة والمحطة
const canvas = document.getElementById("road-canvas");
const ctx = canvas.getContext("2d");

let driving = false;
let atStation = false;
let engineOff = false;
let hose1Active = false;
let hose2Active = false;
let hose1Done = false;
let hose2Done = false;
let unloadInterval = null;

let animId = null;
let speed = 0;
let distance = 0;
let truckX = 145;
const truckW = 50;
const truckH = 85;
const truckY = canvas.height - 105;

// مكان الركن المحدد في المحطة
const parkSpot = { x: 130, y: 80, w: 80, h: 105 };

let keys = { gas: false, brake: false, left: false, right: false };
let obstacles = [];
let roadOffset = 0;

function bindHold(el, prop) {
  el.addEventListener("mousedown", () => (keys[prop] = true));
  el.addEventListener("touchstart", (e) => { e.preventDefault(); keys[prop] = true; });
  el.addEventListener("mouseup", () => (keys[prop] = false));
  el.addEventListener("mouseleave", () => (keys[prop] = false));
  el.addEventListener("touchend", () => (keys[prop] = false));
}

bindHold(document.getElementById("gas-btn"), "gas");
bindHold(document.getElementById("brake-btn"), "brake");
bindHold(document.getElementById("left-btn"), "left");
bindHold(document.getElementById("right-btn"), "right");

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") keys.gas = true;
  if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") keys.brake = true;
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") keys.gas = false;
  if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") keys.brake = false;
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
});

function refreshCargoHUD() {
  const total = comp[1].amount + comp[2].amount;
  document.getElementById("hud-load").textContent = total;
  document.getElementById("hud-c1").textContent = `عين 1: ${comp[1].amount} (${comp[1].type})`;
  document.getElementById("hud-c2").textContent = `عين 2: ${comp[2].amount} (${comp[2].type})`;
}

startDriveBtn.addEventListener("click", () => {
  const total = comp[1].amount + comp[2].amount;
  if (total === 0) {
    depotMsg.textContent = "عبي وقود في عين واحدة على الأقل قبل الخروج من المستودع!";
    return;
  }
  depotScreen.classList.add("hidden");
  driveScreen.classList.remove("hidden");
  stationPanel.classList.add("hidden");

  atStation = false;
  engineOff = false;
  hose1Active = false;
  hose2Active = false;
  hose1Done = comp[1].amount === 0;
  hose2Done = comp[2].amount === 0;
  clearInterval(unloadInterval);

  engineOffBtn.disabled = false;
  engineOffBtn.textContent = "🔌 إطفاء البنزين (المحرك)";
  hose1Btn.disabled = true;
  hose2Btn.disabled = true;
  hose1Btn.classList.remove("done");
  hose2Btn.classList.remove("done");
  hose1Btn.textContent = "🚿 تنزيل خرطوم العين 1 وتفريغها";
  hose2Btn.textContent = "🚿 تنزيل خرطوم العين 2 وتفريغها";

  refreshCargoHUD();
  document.getElementById("drive-msg").textContent = "دوس بنزين واتجه لمحطة البنزين على بعد 250 متر.";

  speed = 0;
  distance = 0;
  truckX = (canvas.width - truckW) / 2;
  obstacles = [];
  driving = true;
  loopDrive();
});

backDepotBtn.addEventListener("click", () => {
  driving = false;
  clearInterval(unloadInterval);
  cancelAnimationFrame(animId);
  driveScreen.classList.add("hidden");
  depotScreen.classList.remove("hidden");
  updateDepotUI();
});

engineOffBtn.addEventListener("click", () => {
  if (speed > 1) {
    stationStatus.textContent = "أوقف الشاحنة تماماً (السرعة 0) الأول قبل إطفاء البنزين!";
    return;
  }
  const insideSpot =
    truckX >= parkSpot.x - 15 &&
    truckX + truckW <= parkSpot.x + parkSpot.w + 15;

  if (!insideSpot) {
    stationStatus.textContent = "اركن الشاحنة في المربع الأصفر المحدد في المحطة الأول!";
    return;
  }

  engineOff = true;
  engineOffBtn.disabled = true;
  engineOffBtn.textContent = "✅ تم إطفاء البنزين (آمن للتفريغ)";
  stationStatus.textContent = "البنزين مطفأ. نزّل خرطوم العين الأولى لتفريغها، ثم خرطوم العين الثانية.";

  if (!hose1Done) {
    hose1Btn.disabled = false;
  } else if (!hose2Done) {
    hose2Btn.disabled = false;
  }
});

function startUnloadingComp(id, btn, onComplete) {
  clearInterval(unloadInterval);
  btn.disabled = true;
  stationStatus.textContent = `جاري تفريغ العين ${id} عبر الخرطوم...`;

  unloadInterval = setInterval(() => {
    if (comp[id].amount > 0) {
      comp[id].amount = Math.max(0, comp[id].amount - 450);
      refreshCargoHUD();
    } else {
      clearInterval(unloadInterval);
      btn.classList.add("done");
      btn.textContent = `✅ تم تفريغ العين ${id} بالكامل`;
      onComplete();
    }
  }, 60);
}

hose1Btn.addEventListener("click", () => {
  if (!engineOff || hose1Done) return;
  hose1Active = true;
  startUnloadingComp(1, hose1Btn, () => {
    hose1Active = false;
    hose1Done = true;
    if (!hose2Done) {
      hose2Btn.disabled = false;
      stationStatus.textContent = "تم تفريغ العين الأولى. الآن نزّل خرطوم العين الثانية.";
    } else {
      finishDelivery();
    }
  });
});

hose2Btn.addEventListener("click", () => {
  if (!engineOff || hose2Done) return;
  hose2Active = true;
  startUnloadingComp(2, hose2Btn, () => {
    hose2Active = false;
    hose2Done = true;
    finishDelivery();
  });
});

function finishDelivery() {
  stationStatus.textContent = "🎉 تم تفريغ العينين بنجاح في محطة البنزين! يمكنك العودة للمستودع لرحلة جديدة.";
  document.getElementById("drive-msg").textContent = "✅ اكتملت مهمة تسليم الوقود لمحطة البنزين.";
}

function spawnObstacle() {
  const lanes = [45, 145, 245];
  const x = lanes[Math.floor(Math.random() * lanes.length)];
  obstacles.push({ x, y: -40, w: 42, h: 32 });
}

function loopDrive() {
  if (!driving) return;

  const totalLoad = comp[1].amount + comp[2].amount;
  const heavyFactor = 1 - (totalLoad / 27000) * 0.25;

  if (engineOff) {
    speed = 0;
  } else if (keys.gas) {
    speed = Math.min(115, speed + 1.3 * heavyFactor);
  } else if (keys.brake) {
    speed = Math.max(0, speed - 2.8);
  } else {
    speed = Math.max(0, speed - 0.5);
  }

  const steerSpeed = !engineOff && speed > 2 ? 4.2 : 0;
  if (keys.left) truckX = Math.max(20, truckX - steerSpeed);
  if (keys.right) truckX = Math.min(canvas.width - truckW - 20, truckX + steerSpeed);

  const pxPerFrame = (speed / 115) * 6.0;

  if (!atStation) {
    roadOffset = (roadOffset + pxPerFrame) % 40;
    distance = Math.min(STATION_DISTANCE, distance + pxPerFrame * 0.35);

    if (speed > 10 && Math.random() < 0.022 && distance < STATION_DISTANCE - 40) {
      spawnObstacle();
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      obstacles[i].y += pxPerFrame + 1.4;
      const ob = obstacles[i];

      if (
        truckX < ob.x + ob.w &&
        truckX + truckW > ob.x &&
        truckY < ob.y + ob.h &&
        truckY + truckH > ob.y
      ) {
        speed = 0;
        driving = false;
        document.getElementById("drive-msg").textContent = "💥 اصطدام على الطريق! ارجع للمستودع لإعادة المحاولة.";
      }

      if (ob.y > canvas.height + 50) {
        obstacles.splice(i, 1);
      }
    }

    if (distance >= STATION_DISTANCE) {
      atStation = true;
      obstacles = [];
      stationPanel.classList.remove("hidden");
      document.getElementById("drive-msg").textContent = "🏢 وصلت لمحطة البنزين! ادخل مكان الركن المحدد وأوقف السيارة.";
    }
  }

  drawScene();
  document.getElementById("speed-val").textContent = Math.round(speed);
  document.getElementById("rem-dist-val").textContent = Math.max(0, Math.round(STATION_DISTANCE - distance));

  animId = requestAnimationFrame(loopDrive);
}

function drawScene() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // أرضية الطريق أو ساحة المحطة
  ctx.fillStyle = atStation ? "#1e293b" : "#263238";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // حواف الطريق
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(10, 0, 6, canvas.height);
  ctx.fillRect(canvas.width - 16, 0, 6, canvas.height);

  if (!atStation) {
    // خطوط الحارات أثناء السير
    ctx.fillStyle = "#cbd5e1";
    for (let y = -40 + roadOffset; y < canvas.height; y += 40) {
      ctx.fillRect(112, y, 4, 22);
      ctx.fillRect(224, y, 4, 22);
    }

    // العوائق
    for (const ob of obstacles) {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText("خطر", ob.x + 10, ob.y + 20);
    }
  } else {
    // لافتة ومكان الركن داخل محطة البنزين
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(70, 16, 200, 32);
    ctx.strokeStyle = "#fbbf24";
    ctx.strokeRect(70, 16, 200, 32);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("محطة بنزين - منطقة التفريغ", 94, 36);

    ctx.strokeStyle = "#fde047";
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(parkSpot.x, parkSpot.y, parkSpot.w, parkSpot.h);
    ctx.setLineDash([]);
    ctx.fillStyle = "#fde047";
    ctx.font = "11px sans-serif";
    ctx.fillText("مكان الركن", parkSpot.x + 16, parkSpot.y + parkSpot.h + 15);
  }

  // الصهريج (عينين)
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(truckX, truckY + 24, truckW, 42);
  ctx.strokeStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(truckX, truckY + 45);
  ctx.lineTo(truckX + truckW, truckY + 45);
  ctx.stroke();

  // كابينة الشاحنة
  ctx.fillStyle = engineOff ? "#64748b" : "#f59e0b";
  ctx.fillRect(truckX + 4, truckY, truckW - 8, 22);

  // رسم الخرطومين وقت التفريغ
  if (hose1Active) {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(truckX + truckW, truckY + 34);
    ctx.lineTo(canvas.width - 20, truckY + 34);
    ctx.stroke();
  }
  if (hose2Active) {
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(truckX + truckW, truckY + 56);
    ctx.lineTo(canvas.width - 20, truckY + 56);
    ctx.stroke();
  }
}

updateDepotUI();
