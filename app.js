import * as THREE from "three";

const { DateTime } = luxon;

const API_KEY = "a4a78586d2b94b7a820152132252912";
const CITY = "Pune";

// =====================
// THREE (MINIMAL BACKGROUND)
// =====================
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 20, 70);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(devicePixelRatio);
document.body.appendChild(renderer.domElement);

// Soft ambient only
scene.add(new THREE.AmbientLight(0xffffff, 0.6));

// Sun & Moon
const sun = new THREE.Mesh(
    new THREE.SphereGeometry(3.5, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xffc400 })
);

const moon = new THREE.Mesh(
    new THREE.SphereGeometry(3, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xdedede })
);

scene.add(sun, moon);

// Stars (night only)
const stars = new THREE.Group();
for (let i = 0; i < 800; i++) {
    const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.3),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    s.position.set(
        (Math.random() - 0.5) * 600,
        Math.random() * 300,
        (Math.random() - 0.5) * 600
    );
    stars.add(s);
}
scene.add(stars);

// =====================
// DATA STORAGE
// =====================
let astroData = null;
let windSpeed = 0;

// =====================
// WEATHER FETCH
// =====================
async function loadPuneData() {
    const res = await fetch(
        `https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${CITY}&days=1`
    );
    const data = await res.json();

    astroData = data.forecast.forecastday[0].astro;
    windSpeed = data.current.wind_kph;

    // Dashboard update
    document.getElementById("wind").innerText = `${windSpeed} kph`;
    document.getElementById("sunrise").innerText = astroData.sunrise;
    document.getElementById("sunset").innerText = astroData.sunset;
    document.getElementById("moonrise").innerText = astroData.moonrise;
    document.getElementById("moonset").innerText = astroData.moonset;
}

// =====================
// TIME-ACCURATE POSITIONING
// =====================
function updateCelestialPositions() {
    if (!astroData) return;

    const now = DateTime.local();

    const today = now.toFormat("yyyy-MM-dd");

    const sunRise = DateTime.fromFormat(
        `${today} ${astroData.sunrise}`,
        "yyyy-MM-dd hh:mm a"
    );
    const sunSet = DateTime.fromFormat(
        `${today} ${astroData.sunset}`,
        "yyyy-MM-dd hh:mm a"
    );

    const moonRise = DateTime.fromFormat(
        `${today} ${astroData.moonrise}`,
        "yyyy-MM-dd hh:mm a"
    );
    const moonSet = DateTime.fromFormat(
        `${today} ${astroData.moonset}`,
        "yyyy-MM-dd hh:mm a"
    );

    // ---------- SUN ----------
    if (now >= sunRise && now <= sunSet) {
        const progress =
            now.diff(sunRise).as("minutes") /
            sunSet.diff(sunRise).as("minutes");

        const angle = Math.PI * progress;

        sun.visible = true;
        moon.visible = false;
        stars.visible = false;

        sun.position.set(
            -60 + progress * 120,
            Math.sin(angle) * 40,
            -120
        );

        scene.background = new THREE.Color(0x87ceeb);
    }

    // ---------- MOON ----------
    else if (now >= moonRise && now <= moonSet) {
        const progress =
            now.diff(moonRise).as("minutes") /
            moonSet.diff(moonRise).as("minutes");

        const angle = Math.PI * progress;

        moon.visible = true;
        sun.visible = false;
        stars.visible = true;

        moon.position.set(
            -60 + progress * 120,
            Math.sin(angle) * 35,
            -120
        );

        scene.background = new THREE.Color(0x050515);
    }

    // ---------- BELOW HORIZON ----------
    else {
        sun.visible = false;
        moon.visible = false;
        stars.visible = true;
        scene.background = new THREE.Color(0x02030a);
    }
}

// =====================
// LOOP
// =====================
function animate() {
    requestAnimationFrame(animate);

    document.getElementById("time").innerText =
        DateTime.local().toFormat("HH:mm:ss");

    updateCelestialPositions();
    renderer.render(scene, camera);
}

// =====================
loadPuneData();
setInterval(loadPuneData, 60000);
animate();
