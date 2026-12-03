
"use strict";

/* =================================
   AHMED OS - MAIN SYSTEM
================================= */

const $ = id => document.getElementById(id);

const STORAGE = {
    tasks: "animeAhmedTasks",
    points: "animeAhmedPoints"
};

let tasks = JSON.parse(localStorage.getItem(STORAGE.tasks) || "[]");
let points = Number(localStorage.getItem(STORAGE.points) || 0);

let timerSeconds = 25 * 60;
let timerInterval = null;
let currentMission = "";
let notificationsEnabled = false;
let prayerTimings = null;
const notifiedPrayers = new Set();

const prayerNames = {
    Fajr: "الفجر",
    Dhuhr: "الظهر",
    Asr: "العصر",
    Maghrib: "المغرب",
    Isha: "العشاء"
};

/* =================================
   DATE
================================= */

function getLocalDate() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

$("today").textContent = new Date().toLocaleDateString("ar-EG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
});

/* =================================
   NAVIGATION
================================= */

function goTo(sectionId) {
    const section = $(sectionId);

    if (section) {
        section.scrollIntoView({ behavior: "smooth" });
    }
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});

/* =================================
   SAVE SYSTEM
================================= */

function saveData() {
    localStorage.setItem(STORAGE.tasks, JSON.stringify(tasks));
    localStorage.setItem(STORAGE.points, String(points));
}

/* =================================
   TASK SYSTEM
================================= */

function addTask() {
    const input = $("taskInput");
    const value = input.value.trim();

    if (!value) {
        input.focus();
        return;
    }

    tasks.push({
        id: Date.now() + Math.random(),
        text: value,
        done: false,
        rewarded: false
    });

    input.value = "";

    saveData();
    renderTasks();
}

$("addTask").addEventListener("click", addTask);

$("taskInput").addEventListener("keydown", event => {
    if (event.key === "Enter") addTask();
});

function renderTasks() {
    const list = $("taskList");
    list.innerHTML = "";

    tasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-item";

        if (task.done) item.classList.add("done");

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "task-check";
        checkbox.checked = task.done;

        checkbox.addEventListener("change", () => {
            task.done = checkbox.checked;

            if (task.done && !task.rewarded) {
                task.rewarded = true;
                points += 10;
            }

            saveData();
            renderTasks();
        });

        const text = document.createElement("span");
        text.textContent = task.text;

        const remove = document.createElement("button");
        remove.className = "delete-task";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "حذف المهمة");

        remove.addEventListener("click", () => {
            tasks = tasks.filter(t => t.id !== task.id);
            saveData();
            renderTasks();
        });

        item.append(checkbox, text, remove);
        list.appendChild(item);
    });

    $("emptyTasks").style.display =
        tasks.length === 0 ? "block" : "none";

    updateStats();
}

/* =================================
   PLAYER LEVEL & ACHIEVEMENTS
================================= */

function unlockBadge(id, unlocked) {
    $(id).classList.toggle("unlocked", unlocked);
}

function updateStats() {
    const completed = tasks.filter(t => t.done).length;

    const percentage = tasks.length
        ? Math.round(completed / tasks.length * 100)
        : 0;

    const level = Math.floor(points / 100) + 1;

    $("xp").textContent = points;
    $("completed").textContent = completed;
    $("percentage").textContent = percentage + "%";

    $("level").textContent = String(level).padStart(2, "0");

    unlockBadge("badge1", completed >= 1);
    unlockBadge("badge2", completed >= 5);
    unlockBadge("badge3",
        Number(localStorage.getItem("animeFocusSessions") || 0) >= 1
    );

    unlockBadge("badge4", getPrayerCount() === 5);
}

/* =================================
   POMODORO TIMER
================================= */

function updateTimer() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;

    $("timer").textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

function startTimer() {
    if (timerInterval !== null) return;

    const subject = $("studySubject").value;
    const mission = $("studyMission").value.trim();

    if (!currentMission) {
        if (!subject || !mission) {
            $("timerStatus").textContent =
                "اختار المادة واكتب المهمة الأول.";

            $("studySubject").focus();
            return;
        }

        currentMission = subject + " — " + mission;

        $("missionStatus").textContent =
            "مهمتك الحالية: " + currentMission;
    }

    $("timerStatus").textContent =
        "أنت الآن في جلسة تركيز. استمر! ✨";

    timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
            timerSeconds--;
            updateTimer();
        } else {
            finishTimer();
        }
    }, 1000);
}

function pauseTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    $("timerStatus").textContent = "تم إيقاف الجلسة مؤقتاً.";
}

function resetTimer() {
    pauseTimer();

    timerSeconds = 25 * 60;
    currentMission = "";

    updateTimer();

    $("timerStatus").textContent = "ابدأ جلسة جديدة وقت ما تكون جاهز.";
    $("missionStatus").textContent = "حدد المادة والمهمة قبل البدء.";
}

function finishTimer() {
    pauseTimer();

    points += 15;

    let sessions = Number(
        localStorage.getItem("animeFocusSessions") || 0
    );

    sessions++;

    localStorage.setItem("animeFocusSessions", String(sessions));

    saveData();
    updateStats();

    $("timerStatus").textContent = "أحسنت! انتهت جلسة التركيز 🎉";

    alert(
        "أحسنت يا أحمد! 🎉\n\n" +
        "أنهيت جلسة التركيز بنجاح.\n" +
        "حصلت على 15 نقطة خبرة."
    );

    timerSeconds = 25 * 60;
    currentMission = "";

    $("studyMission").value = "";
    $("missionStatus").textContent = "حدد مهمتك القادمة.";

    updateTimer();
}

$("startTimer").addEventListener("click", startTimer);
$("pauseTimer").addEventListener("click", pauseTimer);
$("resetTimer").addEventListener("click", resetTimer);

/* =================================
   DAILY PRAYER TRACKER
================================= */

function prayerStorageKey() {
    return "animePrayer_" + getLocalDate();
}

function getSavedPrayers() {
    return JSON.parse(
        localStorage.getItem(prayerStorageKey()) || "{}"
    );
}

function getPrayerCount() {
    const saved = getSavedPrayers();

    return Object.values(saved).filter(Boolean).length;
}

function updatePrayers() {
    const saved = {};

    document.querySelectorAll(".prayer-check").forEach(check => {
        saved[check.value] = check.checked;
    });

    localStorage.setItem(
        prayerStorageKey(),
        JSON.stringify(saved)
    );

    const completed = getPrayerCount();

    $("prayerCount").textContent = completed + " / 5";

    $("prayerProgress").style.width =
        (completed / 5 * 100) + "%";

    const messages = [
        "ابدأ بالمحافظة على صلاتك 🤍",
        "بداية جميلة، ربنا يثبتك.",
        "استمر، كل خطوة مهمة.",
        "أحسنت، واصل المحافظة على صلاتك.",
        "باقي صلاة واحدة، ربنا يعينك.",
        "ما شاء الله! ربنا يتقبل منك ويثبتك 🤍"
    ];

    $("prayerMessage").textContent = messages[completed];

    updateStats();
}

function loadPrayers() {
    const saved = getSavedPrayers();

    document.querySelectorAll(".prayer-check").forEach(check => {
        check.checked = saved[check.value] === true;

        check.addEventListener("change", updatePrayers);
    });

    updatePrayers();
}

/* =================================
   REAL PRAYER TIMINGS
   ALADHAN API
================================= */

async function loadPrayerTimings() {
    const city = $("city").value.trim();
    const country = $("country").value.trim();

    if (!city || !country) {
        $("prayerTimes").textContent =
            "اكتب المدينة والدولة أولاً.";

        return;
    }

    $("prayerTimes").textContent = "جاري تحميل المواقيت...";

    $("loadTimings").disabled = true;

    try {
        const url =
            "https://api.aladhan.com/v1/timingsByCity?city=" +
            encodeURIComponent(city) +
            "&country=" +
            encodeURIComponent(country) +
            "&method=5";

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Prayer API unavailable");
        }

        const result = await response.json();

        if (result.code !== 200 || !result.data) {
            throw new Error("Invalid prayer data");
        }

        const timings = result.data.timings;

        prayerTimings = timings;

        const date = result.data.date.readable;

        $("prayerDate").textContent =
            "تاريخ اليوم: " + date + " — " + city;

        const prayers = [
            ["Fajr", "الفجر", "🌅"],
            ["Dhuhr", "الظهر", "☀️"],
            ["Asr", "العصر", "🌤️"],
            ["Maghrib", "المغرب", "🌇"],
            ["Isha", "العشاء", "🌙"]
        ];

        $("prayerTimes").innerHTML = "";

        prayers.forEach(([key, name, emoji]) => {
            const card = document.createElement("div");
            card.className = "time-card";

            const title = document.createElement("span");
            title.textContent = emoji + " " + name;

            const time = document.createElement("strong");
            time.textContent = timings[key].split(" ")[0];

            card.append(title, time);

            $("prayerTimes").appendChild(card);
        });

        checkPrayerReminders();

    } catch (error) {
        $("prayerTimes").textContent =
            "تعذر تحميل المواقيت. تحقق من الإنترنت واسم المدينة.";

        console.error(error);

    } finally {
        $("loadTimings").disabled = false;
    }
}

$("loadTimings").addEventListener("click", loadPrayerTimings);

/* =================================
   PRAYER NOTIFICATIONS
================================= */

async function enableNotifications() {
    if (!("Notification" in window)) {
        alert("المتصفح لا يدعم إشعارات النظام.");
        return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
        notificationsEnabled = true;

        alert(
            "تم السماح بالإشعارات.\n" +
            "تذكيرات الصلاة تعمل عندما يكون الموقع مفتوحاً."
        );

        checkPrayerReminders();

    } else {
        alert("لم يتم السماح بالإشعارات من المتصفح.");
    }
}

$("enableNotifications").addEventListener(
    "click",
    enableNotifications
);

function checkPrayerReminders() {
    if (!notificationsEnabled || !prayerTimings) return;

    const now = new Date();

    const currentHour = String(now.getHours()).padStart(2, "0");
    const currentMinute = String(now.getMinutes()).padStart(2, "0");

    const currentTime = currentHour + ":" + currentMinute;

    Object.entries(prayerNames).forEach(([key, name]) => {
        const prayerTime = prayerTimings[key].split(" ")[0];
        const uniqueKey = getLocalDate() + "_" + key;

        if (
            currentTime === prayerTime &&
            !notifiedPrayers.has(uniqueKey)
        ) {
            notifiedPrayers.add(uniqueKey);

            new Notification("حان وقت صلاة " + name, {
                body: "توقف قليلاً وخذ وقتك للصلاة 🤍"
            });
        }
    });
}

setInterval(checkPrayerReminders, 30000);

/* =================================
   DAILY REFRESH
================================= */

let currentDate = getLocalDate();

setInterval(() => {
    if (getLocalDate() !== currentDate) {
        currentDate = getLocalDate();

        notifiedPrayers.clear();

        loadPrayers();
        loadPrayerTimings();

        $("today").textContent = new Date().toLocaleDateString(
            "ar-EG",
            {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            }
        );
    }
}, 30000);

/* =================================
   START APPLICATION
================================= */

renderTasks();
loadPrayers();
updateTimer();

loadPrayerTimings();

console.log("AHMED OS ANIME SYSTEM READY!");
d