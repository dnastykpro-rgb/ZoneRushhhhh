// === ЧАСТЬ 1: НАСТРОЙКИ И ДАННЫЕ ===
const ARENA_RADIUS = 38;
const GRID_SIZE = 76;
const CELL_SIZE = (ARENA_RADIUS * 2) / GRID_SIZE;

const COLORS = [
    { name: 'Красный', hex: 0xff4757, css: '#ff4757', trail: 0xff8a93 },
    { name: 'Синий', hex: 0x1e90ff, css: '#1e90ff', trail: 0x70a1ff },
    { name: 'Зеленый', hex: 0x2ed573, css: '#2ed573', trail: 0x7bed9f },
    { name: 'Желтый', hex: 0xffa502, css: '#ffa502', trail: 0xeccc68 },
    { name: 'Фиолетовый', hex: 0x9b59b6, css: '#9b59b6', trail: 0xd291bc },
    { name: 'Бирюза', hex: 0x00d2d3, css: '#00d2d3', trail: 0x48dbfb }
];

const HATS = ['Нет', 'Корона', 'Кепка', 'Цилиндр', 'Рожки'];
const GLASSES = ['Нет', 'Темные', 'Монокль', 'Кибер'];
const BOT_NAMES = ['Shadow', 'AlexPro', 'King3D', 'Vortex', 'Ninja', 'Fox_YT', 'Tornado', 'Pixel', 'Blaze', 'Ghost'];

let playerProfile = {
    name: localStorage.getItem('zr_nickname') || '',
    colorIdx: parseInt(localStorage.getItem('zr_color')) || 0,
    hatIdx: parseInt(localStorage.getItem('zr_hat')) || 0,
    glassesIdx: parseInt(localStorage.getItem('zr_glasses')) || 0
};

// === ИНИЦИАЛИЗАЦИЯ THREE.JS ===
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1e272e);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.75);
dirLight.position.set(25, 45, 25);
dirLight.castShadow = true;
scene.add(dirLight);

// === ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ===
let gameState = 'MENU';
let menuCharacter = null;
let podiumGroup = new THREE.Group();
let arenaGroup = new THREE.Group();
scene.add(podiumGroup);
scene.add(arenaGroup);

let territoryGrid = [];
let territoryMeshes = [];
let entities = [];
let playerEntity = null;

let hasStartedMoving = false;
let joystickActive = false;
let joyVector = { x: 0, y: 0 };

// === ГЕНЕРАТОР 3D-ПЕРСОНАЖА ===
function createCharacterMesh(colorIdx, hatIdx, glassesIdx) {
    const group = new THREE.Group();
    const colorData = COLORS[colorIdx % COLORS.length];

    const matBody = new THREE.MeshStandardMaterial({ color: colorData.hex, roughness: 0.35 });
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), matBody);
    const bevelX = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.25, 1.25), matBody);
    const bevelY = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.52, 1.25), matBody);
    const bevelZ = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 1.52), matBody);
    core.castShadow = true;
    group.add(core, bevelX, bevelY, bevelZ);

    const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeBlack = new THREE.MeshBasicMaterial({ color: 0x111111 });

    [-0.32, 0.32].forEach(xPos => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.1), eyeWhite);
        eye.position.set(xPos, 0.15, 0.75);
        const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.12), eyeBlack);
        pupil.position.set(xPos, 0.15, 0.77);
        group.add(eye, pupil);
    });

    if (hatIdx === 1) {
        const gold = new THREE.MeshStandardMaterial({ color: 0xffd32a, metalness: 0.6, roughness: 0.2 });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 8), gold);
        base.position.y = 0.85;
        group.add(base);
        for (let i = 0; i < 4; i++) {
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), gold);
            const ang = (i * Math.PI) / 2;
            spike.position.set(Math.cos(ang) * 0.32, 1.05, Math.sin(ang) * 0.32);
            group.add(spike);
        }
    } else if (hatIdx === 2) {
        const capMat = new THREE.MeshStandardMaterial({ color: 0x2f3542 });
        const dome = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), capMat);
        dome.position.y = 0.85;
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.65), capMat);
        visor.position.set(0, 0.72, 0.7);
        group.add(dome, visor);
    } else if (hatIdx === 3) {
        const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e272e });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16), hatMat);
        brim.position.y = 0.8;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.65, 16), hatMat);
        top.position.y = 1.12;
        group.add(brim, top);
    } else if (hatIdx === 4) {
        const hornMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        [-0.45, 0.45].forEach(x => {
            const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 8), hornMat);
            horn.position.set(x, 0.95, 0);
            horn.rotation.z = x > 0 ? -0.3 : 0.3;
            group.add(horn);
        });
    }

    if (glassesIdx === 1) {
        const glassMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.34, 0.14), glassMat);
        frame.position.set(0, 0.15, 0.78);
        group.add(frame);
    } else if (glassesIdx === 2) {
        const gold = new THREE.MeshStandardMaterial({ color: 0xffd32a });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 16), gold);
        ring.position.set(0.32, 0.15, 0.8);
        group.add(ring);
    } else if (glassesIdx === 3) {
        const neon = new THREE.MeshBasicMaterial({ color: 0x00f2fe });
        const visor = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.25, 0.15), neon);
        visor.position.set(0, 0.16, 0.78);
        group.add(visor);
    }

    return group;
}
// === ЧАСТЬ 2: СЦЕНА МЕНЮ, АРЕНА И ЗАХВАТ ЗОНЫ ===
function setupMenuScene() {
    podiumGroup.clear();
    arenaGroup.visible = false;
    podiumGroup.visible = true;

    const podium = new THREE.Mesh(
        new THREE.CylinderGeometry(2.4, 2.8, 0.6, 32),
        new THREE.MeshStandardMaterial({ color: 0x2f3542, roughness: 0.4 })
    );
    podium.position.y = -1.1;
    podiumGroup.add(podium);

    updateMenuCharacter();
    camera.position.set(0, 1.8, 6.2);
    camera.lookAt(0, 0.2, 0);
}

function updateMenuCharacter() {
    if (menuCharacter) podiumGroup.remove(menuCharacter);
    menuCharacter = createCharacterMesh(playerProfile.colorIdx, playerProfile.hatIdx, playerProfile.glassesIdx);
    podiumGroup.add(menuCharacter);
}

function startMatch() {
    gameState = 'PLAYING';
    hasStartedMoving = false;
    joyVector = { x: 0, y: 0 };
    document.getElementById('start-hint').classList.remove('hidden');

    podiumGroup.visible = false;
    arenaGroup.visible = true;
    arenaGroup.clear();

    const floor = new THREE.Mesh(
        new THREE.CylinderGeometry(ARENA_RADIUS, ARENA_RADIUS - 1, 1.5, 64),
        new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.8 })
    );
    floor.position.y = -0.76;
    floor.receiveShadow = true;
    arenaGroup.add(floor);

    territoryGrid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
    territoryMeshes = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
    entities = [];

    playerEntity = spawnEntity(playerProfile.name, playerProfile.colorIdx, playerProfile.hatIdx, playerProfile.glassesIdx, false);

    for (let i = 0; i = GRID_SIZE || gz < 0 || gz >= GRID_SIZE) return;
    const pos = gridToWorld(gx, gz);
    if (Math.hypot(pos.x, pos.z) > ARENA_RADIUS - 0.5) return;
    if (territoryGrid[gx][gz] === entity) return;

    territoryGrid[gx][gz] = entity;

    if (!territoryMeshes[gx][gz]) {
        const tile = new THREE.Mesh(
            new THREE.BoxGeometry(CELL_SIZE * 1.02, 0.16, CELL_SIZE * 1.02),
            new THREE.MeshStandardMaterial({ color: COLORS[entity.colorIdx].hex })
        );
        tile.position.set(pos.x, 0.08, pos.z);
        arenaGroup.add(tile);
        territoryMeshes[gx][gz] = tile;
    } else {
        territoryMeshes[gx][gz].material.color.setHex(COLORS[entity.colorIdx].hex);
        territoryMeshes[gx][gz].visible = true;
    }
}

function spawnEntity(name, colorIdx, hatIdx, glassesIdx, isBot) {
    let sx = 0, sz = 0;
    for (let attempt = 0; attempt  arenaGroup.remove(m));
    entity.trailMeshes = [];
}

function captureZone(entity) {
    if (entity.trail.length === 0) return;

    entity.trail.forEach(pt => {
        const { gx, gz } = worldToGrid(pt.x, pt.z);
        claimCell(gx, gz, entity);
    });
    clearTrail(entity);

    const visited = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));
    const queue = [];
    visited.fill(true, 0, 1);
    queue.push({ cx: 0, cz: 0 });

    const dirs = [
        { dx: 1, dz: 0 },
        { dx: -1, dz: 0 },
        { dx: 0, dz: 1 },
        { dx: 0, dz: -1 }
    ];

    while (queue.length > 0) {
        const curr = queue.shift();
        for (const d of dirs) {
            const nx = curr.cx + d.dx;
            const nz = curr.cz + d.dz;
            if (nx >= 0 && nx < GRID_SIZE && nz >= 0 && nz  {
            if (gameState === 'PLAYING') {
                const idx = entities.indexOf(entity);
                if (idx > -1) entities.splice(idx, 1);
                spawnEntity(
                    BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)],
                    Math.floor(Math.random() * COLORS.length),
                    Math.floor(Math.random() * HATS.length),
                    Math.floor(Math.random() * GLASSES.length),
                    true
                );
            }
        }, 2000);
    }
}
// === ЧАСТЬ 3: ИГРОВОЙ ЦИКЛ, СТИК, БОТЫ И ИНТЕРФЕЙС ===
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (gameState === 'MENU' && menuCharacter) {
        menuCharacter.rotation.y += dt * 0.8;
    }

    if (gameState === 'PLAYING') {
        updateEntities(dt);
        updateCamera();
        updateHUD();
    }

    renderer.render(scene, camera);
}

function updateEntities(dt) {
    for (const ent of entities) {
        if (!ent.alive) continue;

        // Игрок ждет первого нажатия на стик!
        if (!ent.isBot && !hasStartedMoving) {
            continue;
        }

        if (!ent.isBot) {
            if (Math.hypot(joyVector.x, joyVector.y) > 0.1) {
                ent.angle = Math.atan2(joyVector.x, joyVector.y);
            }
        } else {
            ent.botTimer -= dt;
            const distFromCenter = Math.hypot(ent.mesh.position.x, ent.mesh.position.z);

            if (distFromCenter > ARENA_RADIUS - 4.5) {
                ent.botTargetAngle = Math.atan2(-ent.mesh.position.x, -ent.mesh.position.z);
            } else if (ent.botTimer <= 0) {
                ent.botTargetAngle = ent.angle + (Math.random() - 0.5) * 2.2;
                ent.botTimer = 0.8 + Math.random() * 1.2;
            }

            let diff = ent.botTargetAngle - ent.angle;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            ent.angle += Math.sign(diff) * Math.min(Math.abs(diff), dt * 4.5);
        }

        ent.mesh.rotation.y = ent.angle;
        ent.mesh.position.x += Math.sin(ent.angle) * ent.speed * dt;
        ent.mesh.position.z += Math.cos(ent.angle) * ent.speed * dt;

        if (Math.hypot(ent.mesh.position.x, ent.mesh.position.z) > ARENA_RADIUS) {
            killEntity(ent);
            continue;
        }

        const { gx, gz } = worldToGrid(ent.mesh.position.x, ent.mesh.position.z);
        if (territoryGrid[gx][gz] === ent) {
            if (ent.trail.length > 0) {
                captureZone(ent);
            }
        } else {
            addTrailPoint(ent);
        }

        for (const other of entities) {
            if (!other.alive) continue;
            const limit = (other === ent) ? other.trail.length - 5 : other.trail.length;
            for (let i = 0; i < limit; i++) {
                const pt = other.trail[i];
                if (Math.hypot(ent.mesh.position.x - pt.x, ent.mesh.position.z - pt.z) < 0.75) {
                    killEntity(other);
                    break;
                }
            }
        }
    }
}

function updateCamera() {
    if (!playerEntity) return;
    const targetX = playerEntity.mesh.position.x;
    const targetZ = playerEntity.mesh.position.z + 14;
    camera.position.x += (targetX - camera.position.x) * 0.1;
    camera.position.y += (18 - camera.position.y) * 0.1;
    camera.position.z += (targetZ - camera.position.z) * 0.1;
    camera.lookAt(playerEntity.mesh.position.x, 0, playerEntity.mesh.position.z - 1);
}

function updateHUD() {
    let totalValidCells = Math.PI * (GRID_SIZE / 2) * (GRID_SIZE / 2);
    let counts = new Map();
    entities.forEach(e => { if (e.alive) counts.set(e, 0); });

    for (let x = 0; x < GRID_SIZE; x++) {
        for (let z = 0; z < GRID_SIZE; z++) {
            const owner = territoryGrid[x][z];
            if (owner && counts.has(owner)) {
                counts.set(owner, counts.get(owner) + 1);
            }
        }
    }

    const myCells = counts.get(playerEntity) || 0;
    const myPct = ((myCells / totalValidCells) * 100).toFixed(1);
    document.getElementById('zone-percent').textContent = `${myPct}%`;
    document.getElementById('final-score').textContent = `${myPct}%`;

    const sorted = Array.from(counts.entries())
        .map(([ent, c]) => ({ name: ent.name, pct: ((c / totalValidCells) * 100).toFixed(1) }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 5);

    const lbList = document.getElementById('lb-list');
    lbList.innerHTML = sorted.map((item, idx) =>
        `<div class="lb-row"><span>${idx + 1}. ${item.name}</span><span>${item.pct}%</span></div>`
    ).join('');
}

// === УПРАВЛЕНИЕ СТИКОМ (TOUCH + MOUSE) ===
const joyZone = document.getElementById('joystick-zone');
const joyStick = document.getElementById('joystick-stick');
const maxDist = 36;

function handleJoyMove(clientX, clientY) {
    const rect = joyZone.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
    }

    joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
    joyVector = { x: dx / maxDist, y: dy / maxDist };

    if (!hasStartedMoving && dist > 5) {
        hasStartedMoving = true;
        document.getElementById('start-hint').classList.add('hidden');
    }
}

function resetJoy() {
    joystickActive = false;
    joyStick.style.transform = `translate(0px, 0px)`;
}

joyZone.addEventListener('touchstart', e => {
    joystickActive = true;
    const t = e.touches.item(0);
    handleJoyMove(t.clientX, t.clientY);
});
window.addEventListener('touchmove', e => {
    if (joystickActive) {
        const t = e.touches.item(0);
        handleJoyMove(t.clientX, t.clientY);
    }
});
window.addEventListener('touchend', resetJoy);

joyZone.addEventListener('mousedown', e => {
    joystickActive = true;
    handleJoyMove(e.clientX, e.clientY);
});
window.addEventListener('mousemove', e => {
    if (joystickActive) handleJoyMove(e.clientX, e.clientY);
});
window.addEventListener('mouseup', resetJoy);

// === UI И НАВИГАЦИЯ ===
function initUI() {
    if (!playerProfile.name) {
        document.getElementById('nickname-modal').classList.remove('hidden');
    } else {
        openMainMenu();
    }

    document.getElementById('save-nickname-btn').onclick = () => {
        const val = document.getElementById('nickname-input').value.trim();
        if (val.length < 2) return;
        playerProfile.name = val;
        localStorage.setItem('zr_nickname', val);
        document.getElementById('nickname-modal').classList.add('hidden');
        openMainMenu();
    };

    document.getElementById('change-nick-trigger').onclick = () => {
        document.getElementById('nickname-input').value = playerProfile.name;
        document.getElementById('nickname-modal').classList.remove('hidden');
    };

    document.getElementById('play-btn').onclick = () => {
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('hud').classList.remove('hidden');
        startMatch();
    };

    buildWardrobeUI();
    document.getElementById('open-wardrobe-btn').onclick = () => {
        document.getElementById('wardrobe-modal').classList.remove('hidden');
    };
    const closeWardrobe = () => document.getElementById('wardrobe-modal').classList.add('hidden');
    document.getElementById('close-wardrobe-btn').onclick = closeWardrobe;
    document.getElementById('apply-skin-btn').onclick = closeWardrobe;

    document.getElementById('restart-btn').onclick = () => {
        document.getElementById('gameover-modal').classList.add('hidden');
        document.getElementById('hud').classList.remove('hidden');
        startMatch();
    };
    document.getElementById('to-menu-btn').onclick = () => {
        document.getElementById('gameover-modal').classList.add('hidden');
        openMainMenu();
    };
}

function openMainMenu() {
    gameState = 'MENU';
    document.getElementById('display-nickname').textContent = playerProfile.name;
    document.getElementById('main-menu').classList.remove('hidden');
    setupMenuScene();
}

function buildWardrobeUI() {
    const colorRow = document.getElementById('color-options');
    COLORS.forEach((c, idx) => {
        const btn = document.createElement('button');
        btn.className = 'opt-btn' + (idx === playerProfile.colorIdx ? ' selected' : '');
        btn.style.backgroundColor = c.css;
        btn.onclick = () => {
            playerProfile.colorIdx = idx;
            localStorage.setItem('zr_color', idx);
            updateSelection(colorRow, idx);
            updateMenuCharacter();
        };
        colorRow.appendChild(btn);
    });

    const hatRow = document.getElementById('hat-options');
    HATS.forEach((h, idx) => {
        const btn = document.createElement('button');
        btn.className = 'opt-btn' + (idx === playerProfile.hatIdx ? ' selected' : '');
        btn.textContent = h;
        btn.onclick = () => {
            playerProfile.hatIdx = idx;
            localStorage.setItem('zr_hat', idx);
            updateSelection(hatRow, idx);
            updateMenuCharacter();
        };
        hatRow.appendChild(btn);
    });

    const glassRow = document.getElementById('glasses-options');
    GLASSES.forEach((g, idx) => {
        const btn = document.createElement('button');
        btn.className = 'opt-btn' + (idx === playerProfile.glassesIdx ? ' selected' : '');
        btn.textContent = g;
        btn.onclick = () => {
            playerProfile.glassesIdx = idx;
            localStorage.setItem('zr_glasses', idx);
            updateSelection(glassRow, idx);
            updateMenuCharacter();
        };
        glassRow.appendChild(btn);
    });
}

function updateSelection(container, activeIdx) {
    Array.from(container.children).forEach((child, i) => {
        child.classList.toggle('selected', i === activeIdx);
    });
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

initUI();
animate();
