const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Card tilt and glow
document.querySelectorAll(".tilt").forEach(function (el) {
  el.addEventListener("pointermove", function (e) {
    const b = el.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    el.style.setProperty("--x", x * 100 + "%");
    el.style.setProperty("--y", y * 100 + "%");
    if (!still) el.style.transform = "perspective(900px) rotateX(" + (0.5 - y) * 8 + "deg) rotateY(" + (x - 0.5) * 8 + "deg)";
  });
  el.addEventListener("pointerleave", function () { el.style.transform = ""; });
});

// Sections appear on scroll
if (!still) {
  const watcher = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.animate(
        [{ opacity: 0, transform: "translateY(60px)" }, { opacity: 1, transform: "none" }],
        { duration: 800, easing: "ease-out" }
      );
      watcher.unobserve(entry.target);
    });
  }, { threshold: 0.1 });
  document.querySelectorAll("section").forEach(function (s) { watcher.observe(s); });
}

// 3D scene
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100);
camera.position.z = 14;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("bg"), alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

// Makes a list of random points
function cloud(count, place) {
  const list = [];
  for (let i = 0; i < count; i++) list.push.apply(list, place());
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
  return g;
}

// Stars
const stars = new THREE.Points(
  cloud(900, function () { return [(Math.random() - 0.5) * 50, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 20]; }),
  new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.05 })
);
scene.add(stars);

const planet = new THREE.Group();
scene.add(planet);
const fading = []; // parts that fade when you scroll
function addPart(part) {
  part.material.transparent = true;
  part.material.depthWrite = false;
  fading.push({ material: part.material, opacity: part.material.opacity });
  planet.add(part);
  return part;
}

// Glowing heart
const c = document.createElement("canvas");
c.width = c.height = 256;
const ctx = c.getContext("2d");
const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
glow.addColorStop(0, "rgba(255,255,255,1)");
glow.addColorStop(0.15, "rgba(103,232,249,0.9)");
glow.addColorStop(0.45, "rgba(124,58,237,0.45)");
glow.addColorStop(1, "rgba(124,58,237,0)");
ctx.fillStyle = glow;
ctx.fillRect(0, 0, 256, 256);
const heart = addPart(new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending })));

// Swirling particles
const swirl = addPart(new THREE.Points(
  cloud(1200, function () {
    const r = 0.5 + Math.random() * 2.2, a = Math.random() * Math.PI * 2;
    return [Math.cos(a) * r, (Math.random() - 0.5) * (3 - r) * 0.7, Math.sin(a) * r];
  }),
  new THREE.PointsMaterial({ color: 0x67e8f9, size: 0.05, blending: THREE.AdditiveBlending })
));

// Gyroscope rings
const rings = [1.5, 2, 2.5].map(function (size, i) {
  return addPart(new THREE.Mesh(
    new THREE.TorusGeometry(size, 0.025, 8, 100),
    new THREE.MeshBasicMaterial({ color: i === 1 ? 0x67e8f9 : 0xa78bfa, opacity: 0.8 })
  ));
});

// Skill words
function label(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 128;
  const t = canvas.getContext("2d");
  t.font = "bold 58px sans-serif";
  t.textAlign = "center";
  t.textBaseline = "middle";
  t.shadowColor = "#8b5cf6";
  t.shadowBlur = 20;
  t.fillStyle = "#ffffff";
  t.fillText(text, 256, 64);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }));
  sprite.scale.set(3, 0.75, 1);
  return sprite;
}

const skills = ["Figma", "UI/UX", "Laravel", "PHP", "JavaScript", "Python", "C#", "C++", "Selenium", "Jira", "TestRail", "Git", "HTML", "CSS"];
skills.forEach(function (name, i) {
  const y = 1 - (i + 0.5) * 2 / skills.length;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.4;
  const word = addPart(label(name));
  word.position.set(Math.cos(a) * r * 4.5, y * 4.5, Math.sin(a) * r * 4.5);
});

let mx = 0, my = 0;
addEventListener("pointermove", function (e) {
  mx = e.clientX / innerWidth - 0.5;
  my = e.clientY / innerHeight - 0.5;
});

function render(time) {
  const t = time * 0.001;
  planet.rotation.y = t * 0.25 + mx * 1.5;
  planet.rotation.x = my * 0.6;
  const beat = 3.6 + Math.sin(t * 2.5) * 0.5; // heartbeat
  heart.scale.set(beat, beat, 1);
  swirl.rotation.y = t * 1.2;
  rings.forEach(function (ring, i) {
    ring.rotation.x = t * (0.5 + i * 0.2);
    ring.rotation.y = t * (0.8 - i * 0.2);
  });
  stars.rotation.y = t * 0.03 + scrollY * 0.0002;

  const fade = Math.max(0.15, 1 - scrollY / innerHeight);
  fading.forEach(function (f) { f.material.opacity = f.opacity * fade; });
  renderer.render(scene, camera);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const wide = innerWidth > 800;
  planet.position.x = wide ? 3 : 0;
  planet.position.z = wide ? -1 : -9;
  render(0);
}
addEventListener("resize", resize);
resize();

function loop(time) {
  render(time);
  requestAnimationFrame(loop);
}
if (!still) requestAnimationFrame(loop);