import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const PHRASE = 'Ты — моя вселенная';
document.getElementById('phrase').textContent = PHRASE;

const LANGUAGES = [
    'I love you', 'Je t’aime', 'Te amo', 'Ich liebe dich',
    'Ti amo', 'Ik hou van je', 'Eu te amo', 'S’agapo',
    'Я тебя люблю', '我爱你', '愛してる', '사랑해',
    'Szeretlek', 'Miluji tě', 'Kocham cię', 'Te iubesc',
    'Jeg elsker deg', 'Jag älskar dig', 'Rakastan sinua',
    'Milujem ťa', 'Volim te', 'Ljubim te', 'Te dua',
    'Seni seviyorum', 'Ani ohev otach', 'Σ’ αγαπώ',
    'Mahal kita', 'Aku cinta kamu', 'Tôi yêu bạn',
    'Mina rakastan sind', 'Ma armastan sind', 'Aš tave myliu',
    'Es tevi mīlu', 'Te quiero', 'Eu amo-te', 'Tebe volim',
    'Te adoro', 'Ik zie je graag', 'Mám ťa rád',
    'Te iubesc mult', 'Jeg elsker dig', 'T’estimo',
    'Te amo mucho', 'Milujem ťa', 'Miluji tě',
    'Ich liebe dich sehr', 'Je t’aime fort', 'Ti voglio bene'
];

// ===== Адаптив: определяем мобилку =====
const isMobile = window.matchMedia('(max-width: 768px)').matches;

// ===== Сцена =====
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 0, isMobile ? 15 : 13);

scene.add(new THREE.AmbientLight(0xffffff, 0.7));

const light1 = new THREE.PointLight(0xff2d55, 2.5, 80);
light1.position.set(7, 6, 9);
scene.add(light1);

const light2 = new THREE.PointLight(0xff9ab5, 1.8, 80);
light2.position.set(-7, -5, 9);
scene.add(light2);

const light3 = new THREE.PointLight(0xffd0e0, 1.2, 80);
light3.position.set(0, 0, -12);
scene.add(light3);

function heartPoint(u, v) {
    const x = 16 * Math.pow(Math.sin(u), 3) * Math.cos(v);
    const y = (13 * Math.cos(u) - 5 * Math.cos(2*u) - 2 * Math.cos(3*u) - Math.cos(4*u)) * Math.cos(v);
    const z = 10 * Math.sin(v);
    return new THREE.Vector3(x, y, z).multiplyScalar(0.4);
}

const heartGroup = new THREE.Group();
scene.add(heartGroup);

// 1. Оболочка
const U_STEPS = isMobile ? 60 : 100;
const V_STEPS = isMobile ? 30 : 50;

const surfaceGeo = new THREE.BufferGeometry();
const surfacePositions = [];
const surfaceIndices = [];

for (let i = 0; i <= U_STEPS; i++) {
    const u = (i / U_STEPS) * Math.PI * 2;
    for (let j = 0; j <= V_STEPS; j++) {
        const v = (j / V_STEPS - 0.5) * Math.PI;
        const p = heartPoint(u, v);
        surfacePositions.push(p.x, p.y, p.z);
    }
}

for (let i = 0; i < U_STEPS; i++) {
    for (let j = 0; j < V_STEPS; j++) {
        const a = i * (V_STEPS + 1) + j;
        const b = a + 1;
        const c = a + (V_STEPS + 1);
        const d = c + 1;
        surfaceIndices.push(a, c, b);
        surfaceIndices.push(b, c, d);
    }
}

surfaceGeo.setAttribute('position', new THREE.Float32BufferAttribute(surfacePositions, 3));
surfaceGeo.setIndex(surfaceIndices);
surfaceGeo.computeVertexNormals();

const surfaceMat = new THREE.MeshPhysicalMaterial({
    color: 0xff2d55,
    transparent: true,
    opacity: 0.16,
    roughness: 0.15,
    metalness: 0.05,
    transmission: 0.5,
    thickness: 1.6,
    clearcoat: 1,
    clearcoatRoughness: 0.2,
    ior: 1.4,
    side: THREE.DoubleSide,
    depthWrite: false,
    emissive: 0xff1a44,
    emissiveIntensity: 0.45
});

const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
heartGroup.add(surfaceMesh);

// 2. Wireframe
const wireGeo = new THREE.WireframeGeometry(surfaceGeo);
const wireMat = new THREE.LineBasicMaterial({
    color: 0xff88aa,
    transparent: true,
    opacity: 0.12
});
const wireframe = new THREE.LineSegments(wireGeo, wireMat);
heartGroup.add(wireframe);

// 3. Ядро
const coreMat = new THREE.MeshBasicMaterial({ color: 0xff5577, transparent: true, opacity: 0.18 });
const core = new THREE.Mesh(new THREE.SphereGeometry(0.9, isMobile ? 16 : 32, isMobile ? 16 : 32), coreMat);
core.position.set(0, 0.15, 0);
heartGroup.add(core);

// 4. Второе сердце
const innerHeartMat = new THREE.MeshBasicMaterial({
    color: 0xff88aa,
    transparent: true,
    opacity: 0.12,
    wireframe: true
});
const innerHeart = new THREE.Mesh(surfaceGeo.clone(), innerHeartMat);
innerHeart.scale.set(0.65, 0.65, 0.65);
heartGroup.add(innerHeart);

// 5. Частицы по поверхности
const pointsCount = isMobile ? 2500 : 6500;
const pointsGeo = new THREE.BufferGeometry();
const pointsPositions = [];
const pointsColors = [];

const c1 = new THREE.Color(0xff2255);
const c2 = new THREE.Color(0xffb3cc);

for (let i = 0; i < pointsCount; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = (Math.random() - 0.5) * Math.PI;
    const p = heartPoint(u, v);

    const jitter = 0.05;
    p.x += (Math.random() - 0.5) * jitter;
    p.y += (Math.random() - 0.5) * jitter;
    p.z += (Math.random() - 0.5) * jitter;

    pointsPositions.push(p.x, p.y, p.z);

    const col = c1.clone().lerp(c2, Math.random());
    pointsColors.push(col.r, col.g, col.b);
}

pointsGeo.setAttribute('position', new THREE.Float32BufferAttribute(pointsPositions, 3));
pointsGeo.setAttribute('color', new THREE.Float32BufferAttribute(pointsColors, 3));

const pointsMat = new THREE.PointsMaterial({
    size: 0.05,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const points = new THREE.Points(pointsGeo, pointsMat);
heartGroup.add(points);

// 6. Внутренние частицы
const innerPointsCount = isMobile ? 500 : 1200;
const innerPointsGeo = new THREE.BufferGeometry();
const innerPointsPositions = [];
const innerPointsColors = [];

for (let i = 0; i < innerPointsCount; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = (Math.random() - 0.5) * Math.PI;
    const p = heartPoint(u, v).multiplyScalar(Math.random() * 0.9);

    innerPointsPositions.push(p.x, p.y, p.z);

    const col = c1.clone().lerp(c2, Math.random());
    innerPointsColors.push(col.r, col.g, col.b);
}

innerPointsGeo.setAttribute('position', new THREE.Float32BufferAttribute(innerPointsPositions, 3));
innerPointsGeo.setAttribute('color', new THREE.Float32BufferAttribute(innerPointsColors, 3));

const innerPointsMat = new THREE.PointsMaterial({
    size: 0.04,
    vertexColors: true,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const innerPoints = new THREE.Points(innerPointsGeo, innerPointsMat);
heartGroup.add(innerPoints);

// 7. Орбиты
const orbitGroup = new THREE.Group();
heartGroup.add(orbitGroup);

for (let k = 0; k < 3; k++) {
    const curvePoints = [];
    const radius = 4.2 + k * 0.6;
    const count = 120;

    for (let i = 0; i <= count; i++) {
        const a = (i / count) * Math.PI * 2;
        const y = Math.sin(a * 2 + k) * 0.9;
        curvePoints.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
    }

    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const tubeGeo = new THREE.TubeGeometry(curve, isMobile ? 100 : 200, 0.012, 8, true);
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0xff88aa, transparent: true, opacity: 0.3 });

    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    tube.rotation.x = k * 0.5;
    tube.rotation.z = k * 0.3;
    orbitGroup.add(tube);

    const orbitPtsGeo = new THREE.BufferGeometry();
    const orbitPtsPos = [];
    const orbitPtsCol = [];

    for (let i = 0; i < 120; i++) {
        const p = curve.getPoint(i / 120);
        orbitPtsPos.push(p.x, p.y, p.z);
        const col = c1.clone().lerp(c2, Math.random());
        orbitPtsCol.push(col.r, col.g, col.b);
    }

    orbitPtsGeo.setAttribute('position', new THREE.Float32BufferAttribute(orbitPtsPos, 3));
    orbitPtsGeo.setAttribute('color', new THREE.Float32BufferAttribute(orbitPtsCol, 3));

    const orbitPtsMat = new THREE.PointsMaterial({
        size: 0.06,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const orbitPts = new THREE.Points(orbitPtsGeo, orbitPtsMat);
    orbitPts.rotation.x = k * 0.5;
    orbitPts.rotation.z = k * 0.3;
    orbitGroup.add(orbitPts);
}

// 8. Искры
const sparksCount = isMobile ? 200 : 400;
const sparksGeo = new THREE.BufferGeometry();
const sparksPositions = new Float32Array(sparksCount * 3);
const sparksVelocities = [];
const sparksLife = [];

for (let i = 0; i < sparksCount; i++) {
    sparksPositions[i * 3] = 0;
    sparksPositions[i * 3 + 1] = 0;
    sparksPositions[i * 3 + 2] = 0;

    const dir = new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5
    ).normalize();

    sparksVelocities.push(dir.multiplyScalar(0.02 + Math.random() * 0.03));
    sparksLife.push(Math.random());
}

sparksGeo.setAttribute('position', new THREE.BufferAttribute(sparksPositions, 3));

const sparksMat = new THREE.PointsMaterial({
    color: 0xffaacc,
    size: 0.06,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const sparks = new THREE.Points(sparksGeo, sparksMat);
heartGroup.add(sparks);

// 9. Слова
function createTextSprite(text, color = 'rgba(255, 210, 225, 0.95)') {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    c.width = isMobile ? 128 : 256;
    c.height = isMobile ? 32 : 64;

    ctx.font = `italic ${isMobile ? 11 : 22}px "Cormorant Garamond", serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;

    const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.8,
        depthWrite: false
    });

    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.0, 0.5, 1);
    return sprite;
}

// ===== ВНУТРИ сердца — ПЛОТНО =====
const innerWords = new THREE.Group();
heartGroup.add(innerWords);

const REPEATS = isMobile ? 8 : 20;

LANGUAGES.forEach((word) => {
    for (let rep = 0; rep < REPEATS; rep++) {
        const sprite = createTextSprite(word, 'rgba(255, 210, 225, 0.55)');
        sprite.material.opacity = 0.10;

        const u = Math.random() * Math.PI * 2;
        const v = (Math.random() - 0.5) * Math.PI;
        const scale = 0.1 + Math.random() * 0.9;
        const p = heartPoint(u, v).multiplyScalar(scale);

        sprite.position.copy(p);
        sprite.scale.set(1.4, 0.35, 1);

        sprite.userData = {
            basePos: p.clone(),
            phase: Math.random() * Math.PI * 2,
            speed: 0.3 + Math.random() * 0.6,
            amp: 0.05 + Math.random() * 0.1
        };
        innerWords.add(sprite);
    }
});

// ===== СНАРУЖИ на сердце =====
const surfaceWords = new THREE.Group();
heartGroup.add(surfaceWords);

const surfaceCount = isMobile ? 20 : 40;

for (let i = 0; i < surfaceCount; i++) {
    const word = LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)];
    const sprite = createTextSprite(word, 'rgba(255, 220, 235, 0.95)');
    sprite.material.opacity = 0.85;
    sprite.scale.set(1.4, 0.35, 1);

    const u = Math.random() * Math.PI * 2;
    const v = (Math.random() - 0.5) * Math.PI;
    const p = heartPoint(u, v).multiplyScalar(1.02);

    sprite.position.copy(p);
    sprite.userData = {
        basePos: p.clone(),
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 0.5
    };
    surfaceWords.add(sprite);
}

// Пост-обработка (Bloom)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    isMobile ? 0.8 : 1.2,
    0.6,
    0.15
);
composer.addPass(bloomPass);

// ===== Вращение + приближение =====
let isDragging = false;
let prevX = 0;
let prevY = 0;
let targetRotY = 0;
let targetRotX = 0;
let rotY = 0;
let rotX = 0;

canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;

    targetRotY += dx * 0.006;
    targetRotX += dy * 0.004;
    targetRotX = Math.max(-0.9, Math.min(0.9, targetRotX));
});

canvas.addEventListener('pointerup', () => {
    isDragging = false;
});

// Зум колёсиком (ПК)
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    camera.position.z += e.deltaY * 0.01;
    camera.position.z = Math.max(7, Math.min(22, camera.position.z));
}, { passive: false });

// Пинч-зум (мобилка)
let touchStartDist = 0;

canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        touchStartDist = Math.sqrt(dx * dx + dy * dy);
    }
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (touchStartDist > 0) {
            const delta = (touchStartDist - dist) * 0.03;
            camera.position.z += delta;
            camera.position.z = Math.max(7, Math.min(22, camera.position.z));
            touchStartDist = dist;
        }
    }
}, { passive: true });

canvas.addEventListener('touchend', () => {
    touchStartDist = 0;
}, { passive: true });

// ===== Двойной пульс =====
function doublePulse(t) {
    const period = 1.1;
    const x = (t % period) / period;

    const beat1 = Math.exp(-Math.pow((x - 0.12) * 14, 2));
    const beat2 = Math.exp(-Math.pow((x - 0.32) * 16, 2)) * 0.75;

    return beat1 + beat2;
}

// ===== Анимация =====
const clock = new THREE.Clock();

function animate() {
    const t = clock.getElapsedTime();

    const pulse = doublePulse(t);
    const pulse2 = doublePulse(t - 0.2);

    rotY += (targetRotY - rotY) * 0.08;
    rotX += (targetRotX - rotX) * 0.08;

    if (!isDragging) targetRotY += 0.0015;

    heartGroup.rotation.y = rotY;
    heartGroup.rotation.x = rotX;

    const s = 1 + pulse * 0.04;
    surfaceMesh.scale.set(s, s, s);
    surfaceMat.emissiveIntensity = 0.35 + pulse * 0.35;

    wireframe.scale.set(s * 1.002, s * 1.002, s * 1.002);
    wireMat.opacity = 0.1 + pulse * 0.12;

    core.scale.setScalar(1 + pulse * 0.12);
    coreMat.opacity = 0.15 + pulse * 0.1;

    const innerScale = 0.65 + pulse2 * 0.05;
    innerHeart.scale.set(innerScale, innerScale, innerScale);
    innerHeartMat.opacity = 0.08 + pulse2 * 0.07;

    points.scale.set(s, s, s);
    pointsMat.size = 0.05 + pulse * 0.008;

    innerPoints.scale.set(s * 0.98, s * 0.98, s * 0.98);
    innerPointsMat.size = 0.04 + pulse2 * 0.006;

    // Искры
    const pos = sparksGeo.attributes.position.array;
    for (let i = 0; i < sparksCount; i++) {
        sparksLife[i] += 0.012;
        if (sparksLife[i] > 1) {
            sparksLife[i] = 0;
            pos[i * 3] = 0;
            pos[i * 3 + 1] = 0;
            pos[i * 3 + 2] = 0;
            const dir = new THREE.Vector3(
                Math.random() - 0.5,
                Math.random() - 0.5,
                Math.random() - 0.5
            ).normalize();
            sparksVelocities[i].copy(dir.multiplyScalar(0.02 + Math.random() * 0.03));
        }
        pos[i * 3] += sparksVelocities[i].x;
        pos[i * 3 + 1] += sparksVelocities[i].y;
        pos[i * 3 + 2] += sparksVelocities[i].z;
    }
    sparksGeo.attributes.position.needsUpdate = true;

    // Слова внутри — мутные
    innerWords.children.forEach((spr) => {
        const d = spr.userData;
        spr.position.y = d.basePos.y + Math.sin(t * d.speed + d.phase) * d.amp;
        spr.material.opacity = 0.07 + Math.sin(t * d.speed + d.phase) * 0.04;
        spr.scale.setScalar(1 + pulse * 0.02);
    });

    // Слова снаружи — видно
    surfaceWords.children.forEach((spr) => {
        const d = spr.userData;
        spr.position.y = d.basePos.y + Math.sin(t * d.speed + d.phase) * 0.05;
        spr.material.opacity = 0.75 + Math.sin(t * d.speed + d.phase) * 0.2;
    });

    orbitGroup.scale.set(1 + pulse * 0.015, 1 + pulse * 0.015, 1 + pulse * 0.015);

    composer.render();
    requestAnimationFrame(animate);
}
animate();

// Ресайз
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloomPass.setSize(window.innerWidth, window.innerHeight);
});

// HTML-слова по краям
function spawnLangWord() {
    const el = document.createElement('span');
    el.className = 'lang-word';
    el.textContent = LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)];
    el.style.fontSize = (Math.random() * 0.8 + 1.0) + 'rem';

    const side = Math.random() < 0.5 ? 'left' : 'right';
    const top = Math.random() * 70 + 10;

    el.style.top = top + 'vh';
    if (side === 'left') el.style.left = (Math.random() * 10 + 1) + 'vw';
    else el.style.right = (Math.random() * 10 + 1) + 'vw';

    el.style.animationDuration = (Math.random() * 5 + 6) + 's';

    document.body.appendChild(el);
    setTimeout(() => el.remove(), 12000);
}

setInterval(spawnLangWord, isMobile ? 1500 : 900);
spawnLangWord();