const DOM = {
    tabs: document.querySelectorAll('.nav-menu li'),
    tabContents: document.querySelectorAll('.tab-content'),
    totSlots: document.getElementById('tot-slots'),
    availSlots: document.getElementById('avail-slots'),
    occSlots: document.getElementById('occ-slots'),
    revenue: document.getElementById('revenue'),
    floorsContainer: document.getElementById('floors-container'),
    toastContainer: document.getElementById('toast-container'),
    errorModal: document.getElementById('error-modal'),
    slotModal: document.getElementById('slot-details-modal'),
    capacityAlert: document.getElementById('capacity-alert'),
    dbTableBody: document.getElementById('db-table-body'),

    // Portal Elements
    portalContainer: document.getElementById('portal-container'),
    mainApp: document.getElementById('main-dashboard-app'),
    portalTabUser: document.getElementById('tab-user'),
    portalTabAdmin: document.getElementById('tab-admin'),
    secPublic: document.getElementById('public-search'),
    secAdmin: document.getElementById('admin-login'),
    secRegister: document.getElementById('admin-register')
};

// --- Portal / Login Logic ---
let isAdminLogged = false;
let showingRegister = false;

function switchPortalTab(tab) {
    DOM.portalTabUser.classList.remove('active');
    DOM.portalTabAdmin.classList.remove('active');
    DOM.secPublic.classList.add('hidden');
    DOM.secAdmin.classList.add('hidden');
    if (DOM.secRegister) DOM.secRegister.classList.add('hidden');
    showingRegister = false;

    if (tab === 'user') {
        DOM.portalTabUser.classList.add('active');
        DOM.secPublic.classList.remove('hidden');
    } else {
        DOM.portalTabAdmin.classList.add('active');
        DOM.secAdmin.classList.remove('hidden');
    }
}

function toggleRegister() {
    showingRegister = !showingRegister;
    if (showingRegister) {
        DOM.secAdmin.classList.add('hidden');
        DOM.secRegister.classList.remove('hidden');
    } else {
        DOM.secRegister.classList.add('hidden');
        DOM.secAdmin.classList.remove('hidden');
    }
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = document.getElementById('admin-user').value;
    const pass = document.getElementById('admin-pass').value;

    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user, password: pass })
        });
        const data = await res.json();

        if (res.ok) {
            isAdminLogged = true;
            document.getElementById('panel-admin-name').textContent = user.toUpperCase();
            DOM.portalContainer.classList.add('hidden');
            DOM.mainApp.classList.remove('hidden');
            showToast(data.message, "success");
            fetchSystemData();
        } else {
            showToast(data.error, "error");
        }
    } catch (err) { showToast("Network Error", "error"); }
});

if (document.getElementById('register-form')) {
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const user = document.getElementById('reg-user').value;
        const pass = document.getElementById('reg-pass').value;

        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user, password: pass })
            });
            const data = await res.json();

            if (res.ok) {
                showToast("Registration successful! Logging you in...", "success");
                isAdminLogged = true;
                document.getElementById('panel-admin-name').textContent = user.toUpperCase();
                DOM.portalContainer.classList.add('hidden');
                DOM.mainApp.classList.remove('hidden');
                fetchSystemData();
            } else {
                showToast(data.error, "error");
            }
        } catch (err) { showToast("Network Error", "error"); }
    });
}

function logoutAdmin() {
    isAdminLogged = false;
    DOM.mainApp.classList.add('hidden');
    DOM.portalContainer.classList.remove('hidden');
    document.getElementById('login-form').reset();
    showToast("Logged out securely");
}

async function publicSearchVehicle() {
    const q = document.getElementById('public-veh-no').value;
    if (!q) return showToast("Enter a vehicle number", "error");

    try {
        const res = await fetch('/api/search_vehicle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: q })
        });
        const data = await res.json();

        if (res.ok) {
            document.getElementById('pub-slot-no').textContent = data.slot;
            document.getElementById('pub-floor').textContent = data.floor;
            document.getElementById('pub-landmark').textContent = data.landmark || "General Parking";
            document.getElementById('pub-timein').textContent = data.time_in;
            document.getElementById('public-result').classList.remove('hidden');
        } else {
            document.getElementById('public-result').classList.add('hidden');
            showToast(data.error, 'error');
        }
    } catch (e) { showToast("Network Error", "error"); }
}

function scanALPR() {
    showToast("Initializing ALPR Camera...", "warning");
    setTimeout(() => {
        // Mock a scanned Indian license plate
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const state = ["KA", "MH", "TN", "DL", "TS", "GJ"][Math.floor(Math.random() * 6)];
        const rto = Math.floor(Math.random() * 90 + 10);
        const l1 = chars[Math.floor(Math.random() * 26)];
        const l2 = chars[Math.floor(Math.random() * 26)];
        const num = Math.floor(Math.random() * 9000 + 1000);

        document.getElementById('entry-vehicle-no').value = `${state}${rto}${l1}${l2}${num}`;
        showToast("License Plate Scanned Successfully!", "success");
    }, 1200);
}

// --- Navigation ---
DOM.tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        DOM.tabs.forEach(t => t.classList.remove('active'));
        DOM.tabContents.forEach(c => c.classList.add('hidden'));

        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.remove('hidden');

        // Fix Three.js canvas size if switching to 3D tab
        if (tab.dataset.tab === 'threed-park') {
            const container = document.getElementById('threed-container');
            if (typeof isParkSceneInitialized !== 'undefined' && isParkSceneInitialized && typeof parkCamera !== 'undefined' && parkRenderer) {
                if (container.clientWidth > 0 && container.clientHeight > 0) {
                    parkCamera.aspect = container.clientWidth / container.clientHeight;
                    parkCamera.updateProjectionMatrix();
                    parkRenderer.setSize(container.clientWidth, container.clientHeight);
                }
            }
        }

        // Ensure to hide preview if tabs are switched
        if (tab.dataset.tab === 'exit') {
            checkoutQueryTarget = null;
            document.getElementById('checkout-preview').classList.add('hidden');
            document.getElementById('bill-result').classList.add('hidden');
            document.getElementById('exit-search-form').reset();
        }
    });
});

function showToast(msg, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    DOM.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function closeErrorModal() {
    DOM.errorModal.classList.add('hidden');
}

// --- Data Fetching ---
let latestSystemSlots = [];

async function fetchSystemData() {
    if (!isAdminLogged) return; // Only fetch if admin is logged in

    try {
        const res = await fetch('/api/data');
        const data = await res.json();

        if (!res.ok) {
            if (data.error) {
                document.getElementById('error-msg').textContent = data.error;
                DOM.errorModal.classList.remove('hidden');
            }
            return;
        }

        latestSystemSlots = data.slots || [];

        DOM.totSlots.textContent = data.total_slots;
        DOM.availSlots.textContent = data.available_slots;
        DOM.occSlots.textContent = data.occupied_slots;
        DOM.revenue.textContent = data.today_revenue.toFixed(2);

        if (data.available_slots <= 2 && data.total_slots > 0) {
            DOM.capacityAlert.classList.remove('hidden');
            DOM.capacityAlert.textContent = data.available_slots === 0 ? "⚠️ Parking FULL. No entries allowed." : "⚠️ Only few slots left!";
        } else {
            DOM.capacityAlert.classList.add('hidden');
        }

        renderFloors(data.floors, data.slots);
        renderDatabase(data.vehicles);
        if (typeof render3DPark === 'function') {
            render3DPark(data.slots);
        }

        const exitSelect = document.getElementById('exit-query');
        if (exitSelect && exitSelect.tagName === 'SELECT') {
            const currentVal = exitSelect.value;
            exitSelect.innerHTML = '<option value="">-- Select a Vehicle to Checkout --</option>';
            const occupied = (data.slots || []).filter(s => s.status === 'Occupied');
            if (occupied.length === 0) {
                exitSelect.innerHTML += '<option value="" disabled>No vehicles parked</option>';
            } else {
                occupied.forEach(s => {
                    const opt = document.createElement('option');
                    opt.value = s.vehicle;
                    opt.textContent = `${s.vehicle} (Slot: ${s.slot_no})`;
                    exitSelect.appendChild(opt);
                });
                if (Array.from(exitSelect.options).some(o => o.value === currentVal)) {
                    exitSelect.value = currentVal;
                }
            }
        }
    } catch (err) {
        console.error(err);
    }
}

function getVehicleIcon(type) {
    if (type === '2-wheeler') return '🛵';
    if (type === '4-wheeler') return '🚗';
    if (type === 'EV') return '⚡🚗';
    return '';
}

function get3DVehicleImage(type, vehicleNo) {
    let imgName = 'sedan.png';
    let hue = 0;
    if (type === '2-wheeler') {
        imgName = 'bike.png';
    } else {
        let sum = 0;
        if (vehicleNo) {
            for (let i = 0; i < vehicleNo.length; i++) {
                sum += vehicleNo.charCodeAt(i);
            }
        }
        hue = (sum * 45) % 360;
        imgName = sum % 2 === 0 ? 'suv.png' : 'sedan.png';
    }
    return { path: `/static/images/${imgName}`, hue: hue };
}

function renderFloors(floorsData, slotsData) {
    DOM.floorsContainer.innerHTML = '';

    const floorsMap = {};
    slotsData.forEach(slot => {
        if (!floorsMap[slot.floor]) floorsMap[slot.floor] = [];
        floorsMap[slot.floor].push(slot);
    });

    for (const [floorName, slots] of Object.entries(floorsMap)) {
        const stats = floorsData[floorName];

        const section = document.createElement('div');
        section.className = 'floor-section';

        const header = document.createElement('div');
        header.className = 'floor-header';
        header.innerHTML = `
            <h3>Level ${floorName} <span style="font-size: 12px; color: #a0a5ba; font-weight: normal; margin-left: 10px;">[${stats.free} Free / ${stats.total} Total]</span></h3>
        `;

        const grid = document.createElement('div');
        grid.className = 'slots-grid parking-lot';

        slots.forEach(slot => {
            const el = document.createElement('div');
            el.className = `slot parking-space ${slot.status.toLowerCase()}`;

            let vehHtml = `<span class="slot-status ${slot.status.toLowerCase()}">${slot.status}</span>`;
            if (slot.vehicle) {
                vehHtml = `<span class="veh-icon">${getVehicleIcon(slot.vehicle_type)}</span><span class="veh-no">${slot.vehicle}</span>`;
            }
            if (slot.status === 'Reserved') {
                vehHtml = `<span class="slot-status text-warning">RESERVED</span><span class="veh-no">${slot.vehicle}</span>`;
            }

            let extraIcon = '';
            if (slot.category === 'Disabled') extraIcon = `<div class="floor-marking">♿</div>`;
            else if (slot.category === 'EV') extraIcon = `<div class="floor-marking text-green">⚡</div>`;
            else if (slot.category === 'VIP') extraIcon = `<div class="floor-marking text-warning">⭐ VIP</div>`;

            let timerHtml = '';
            if (slot.status === 'Occupied' && slot.time_in) {
                const now = new Date();
                const tIn = new Date(slot.time_in);
                const diffMs = now - tIn;
                const hrs = Math.floor(diffMs / 3600000);
                const mins = Math.floor((diffMs % 3600000) / 60000);
                timerHtml = `<div style="color: #fff; font-size: 11px; margin-top: 5px; font-weight:700;">⏱️ ${hrs}h ${mins}m</div>`;
            }

            if (slot.status === 'Occupied' || slot.status === 'Reserved') {
                el.style.cursor = 'pointer';
                el.setAttribute('onclick', `openSlotModal('${slot.slot_no}')`);
            }

            el.innerHTML = `
                <div class="slot-no">${slot.slot_no}</div>
                ${extraIcon}
                <div class="veh-info">
                    ${vehHtml}
                    ${timerHtml}
                </div>
            `;
            grid.appendChild(el);
        });

        section.appendChild(header);
        section.appendChild(grid);
        DOM.floorsContainer.appendChild(section);
    }
}

function renderDatabase(vehicles) {
    DOM.dbTableBody.innerHTML = '';
    if (!vehicles || vehicles.length === 0) {
        DOM.dbTableBody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px;">No vehicles completely registered yet.</td></tr>';
        return;
    }

    vehicles.forEach(v => {
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid #333';
        const dDate = new Date(v.last_seen);
        tr.innerHTML = `
            <td style="padding: 12px; font-weight: bold;">${v.vehicle_number}</td>
            <td style="padding: 12px;">${v.vehicle_type}</td>
            <td style="padding: 12px;">${v.visits}</td>
            <td style="padding: 12px;">${dDate.toLocaleString()}</td>
        `;
        DOM.dbTableBody.appendChild(tr);
    });
}

let parkScene, parkCamera, parkRenderer, parkControls, parkGroup;
let raycaster, mouse;
let slotMeshes = [];
let isParkSceneInitialized = false;

function create3DCar(colorHex, type) {
    const group = new THREE.Group();

    // High-fidelity materials
    const bodyMat = new THREE.MeshPhysicalMaterial({
        color: colorHex, metalness: 0.8, roughness: 0.1, clearcoat: 1.0, envMapIntensity: 1.0
    });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x010101, roughness: 0.95 });
    const windowMat = new THREE.MeshPhysicalMaterial({
        color: 0x050505, metalness: 1.0, roughness: 0.05, transparent: true, opacity: 0.9, transmission: 0.9
    });
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 });

    if (type === '2-wheeler') {
        const w = 2.0, l = 8.0, h = 4.0;
        // Body frame
        const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), bodyMat);
        frame.position.y = h / 2 + 0.5;
        frame.castShadow = true;
        group.add(frame);

        // Seat
        const seat = new THREE.Mesh(new THREE.BoxGeometry(w * 1.1, 0.6, l * 0.5), blackMat);
        seat.position.set(0, h + 0.5, -1.0);
        group.add(seat);

        // Tires
        const tr = 1.8;
        const tireGeo = new THREE.CylinderGeometry(tr, tr, 0.8, 32);
        tireGeo.rotateZ(Math.PI / 2);
        const wF = new THREE.Mesh(tireGeo, blackMat); wF.position.set(0, tr, l / 2 - 0.5); group.add(wF);
        const wB = new THREE.Mesh(tireGeo, blackMat); wB.position.set(0, tr, -l / 2 + 0.5); group.add(wB);

        // Handlebars
        const hgeo = new THREE.CylinderGeometry(0.2, 0.2, 4); hgeo.rotateZ(Math.PI / 2);
        const hb = new THREE.Mesh(hgeo, blackMat); hb.position.set(0, h + 0.8, l / 3); group.add(hb);
    } else {
        const isSUV = (type === 'EV' || Math.random() > 0.5);
        // Life-sized dimensions relative to slotWidth 10, slotLength 18
        const w = 8.0, l = 16.0, h = isSUV ? 5.0 : 3.5;

        // Shadow Plane on ground
        const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.2, l * 1.1), shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.05;
        group.add(shadow);

        // Main Body (Chassis)
        const bodyGeo = new THREE.BoxGeometry(w, h, l);
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = h / 2 + 1.5;
        body.castShadow = true;
        group.add(body);

        // Cockpit / Windows
        const cw = w * 0.9, cl = l * 0.6, ch = isSUV ? 3.0 : 2.5;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cl), windowMat);
        cabin.position.set(0, h + 1.5 + (ch / 2) - 0.5, isSUV ? 0 : -2);
        group.add(cabin);

        // Side Mirrors
        const mirrorGeo = new THREE.BoxGeometry(1.2, 0.8, 0.4);
        const mL = new THREE.Mesh(mirrorGeo, bodyMat); mL.position.set(w / 2 + 0.5, h + 1.5, l / 4); group.add(mL);
        const mR = new THREE.Mesh(mirrorGeo, bodyMat); mR.position.set(-w / 2 - 0.5, h + 1.5, l / 4); group.add(mR);

        // Wheels
        const wr = isSUV ? 2.0 : 1.8;
        const tireGeo = new THREE.CylinderGeometry(wr, wr, 1.5, 32);
        tireGeo.rotateZ(Math.PI / 2);
        const offsetX = w / 2, offsetZ = l / 2 - 3.0;

        [[-offsetX, wr, offsetZ], [offsetX, wr, offsetZ], [-offsetX, wr, -offsetZ], [offsetX, wr, -offsetZ]].forEach(p => {
            const tire = new THREE.Mesh(tireGeo, blackMat);
            tire.position.set(...p);
            tire.castShadow = true;
            group.add(tire);
            // Alloy Rims
            const rim = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.7, wr * 0.7, 1.6, 16), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 1, roughness: 0.2 }));
            rim.rotateZ(Math.PI / 2); rim.position.set(...p); group.add(rim);
        });

        // Headlights (3D Mesh instead of Planes)
        const hlGeo = new THREE.BoxGeometry(1.8, 0.8, 0.4);
        const hlL = new THREE.Mesh(hlGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        hlL.position.set(w / 2 - 1.2, h + 1, l / 2 + 0.1); group.add(hlL);
        const hlR = new THREE.Mesh(hlGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        hlR.position.set(-w / 2 + 1.2, h + 1, l / 2 + 0.1); group.add(hlR);
    }
    return group;
}

function init3DScene() {
    const container = document.getElementById('threed-container');
    if (!container || typeof THREE === 'undefined') return;

    if (parkRenderer) container.innerHTML = '';

    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    container.addEventListener('mousemove', (e) => {
        const rect = container.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    });

    container.addEventListener('click', () => {
        if (!parkCamera || !parkGroup) return;
        raycaster.setFromCamera(mouse, parkCamera);
        const intersects = raycaster.intersectObjects(parkGroup.children, true);
        if (intersects.length > 0) {
            for (let i = 0; i < intersects.length; i++) {
                let obj = intersects[i].object;
                while (obj && obj !== parkGroup) {
                    if (obj.userData && obj.userData.slotNo) {
                        if (typeof openSlotModal === 'function') openSlotModal(obj.userData.slotNo);
                        return;
                    }
                    obj = obj.parent;
                }
            }
        }
    });

    hudContainer = document.createElement('div');
    hudContainer.style.position = 'absolute';
    hudContainer.style.top = '0';
    hudContainer.style.left = '0';
    hudContainer.style.width = '100%';
    hudContainer.style.height = '100%';
    hudContainer.style.pointerEvents = 'none';
    hudContainer.style.overflow = 'hidden';
    hudContainer.style.zIndex = '5';
    container.appendChild(hudContainer);

    parkScene = new THREE.Scene();
    parkScene.background = new THREE.Color(0x0a0f1d);
    parkScene.fog = new THREE.FogExp2(0x0a0f1d, 0.0025);

    parkCamera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 1, 1000);
    // Dynamic starting position based on responsive width could be added, but start high and wide:
    parkCamera.position.set(80, 100, 100);

    parkRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    parkRenderer.setSize(container.clientWidth, container.clientHeight);
    parkRenderer.setPixelRatio(window.devicePixelRatio);
    parkRenderer.shadowMap.enabled = true;
    parkRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(parkRenderer.domElement);

    if (THREE.OrbitControls) {
        parkControls = new THREE.OrbitControls(parkCamera, parkRenderer.domElement);
        parkControls.enableDamping = true;
        parkControls.dampingFactor = 0.05;
        parkControls.rotateSpeed = 0.8;
        parkControls.zoomSpeed = 1.2;
        parkControls.maxPolarAngle = Math.PI / 2 - 0.05;
        parkControls.minDistance = 20;
        parkControls.maxDistance = 400;
        parkControls.autoRotate = true;
        parkControls.autoRotateSpeed = 0.5;
    }

    const gridHelper = new THREE.GridHelper(500, 50, 0x1e272e, 0x1e272e);
    gridHelper.position.y = -0.5;
    parkScene.add(gridHelper);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    parkScene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xaabbff, 0.8);
    dirLight.position.set(50, 100, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    parkScene.add(dirLight);

    const pointLight = new THREE.PointLight(0x00f3ff, 0.8, 200);
    pointLight.position.set(0, 30, 0);
    parkScene.add(pointLight);

    parkGroup = new THREE.Group();
    parkScene.add(parkGroup);

    window.addEventListener('resize', () => {
        if (!container || !parkCamera || !parkRenderer) return;
        parkCamera.aspect = container.clientWidth / container.clientHeight;
        parkCamera.updateProjectionMatrix();
        parkRenderer.setSize(container.clientWidth, container.clientHeight);
    });

    isParkSceneInitialized = true;

    function animate3D() {
        requestAnimationFrame(animate3D);
        if (parkControls) parkControls.update();

        const time = Date.now() * 0.003;

        // Ensure size is correct if it was previously hidden
        const container = document.getElementById('threed-container');
        if (container && container.clientWidth > 0 && parkRenderer && parkRenderer.domElement.width !== container.clientWidth * window.devicePixelRatio) {
            parkCamera.aspect = container.clientWidth / container.clientHeight;
            parkCamera.updateProjectionMatrix();
            parkRenderer.setSize(container.clientWidth, container.clientHeight);
        }

        slotMeshes.forEach(sm => {
            // Static position for 3D modeled vehicle
        });

        parkRenderer.render(parkScene, parkCamera);
    }
    animate3D();
}

function reset3DCamera() {
    if (parkCamera && parkControls) {
        parkCamera.position.set(80, 100, 100);
        parkControls.target.set(0, 0, 0);
        parkControls.update();
        showToast("Camera Reset to Home Position", "success");
    }
}

function render3DPark(slotsData) {
    if (typeof THREE === 'undefined') return;
    if (!isParkSceneInitialized) init3DScene();
    if (!parkGroup) return;

    // Clear out old meshes safely
    while (parkGroup.children.length > 0) {
        parkGroup.remove(parkGroup.children[0]);
    }
    slotMeshes = [];

    if (!slotsData || slotsData.length === 0) return;

    const floorsMap = {};
    slotsData.forEach(slot => {
        if (!floorsMap[slot.floor]) floorsMap[slot.floor] = [];
        floorsMap[slot.floor].push(slot);
    });

    const floorNames = Object.keys(floorsMap).sort();
    const slotWidth = 10;
    const slotLength = 18;
    const gapX = 4;
    const gapZ = 8;
    const cols = Math.ceil(Math.sqrt(slotsData.length / floorNames.length)); // adaptive columns
    const floorHeight = 40;

    floorNames.forEach((floor, fIdx) => {
        const slots = floorsMap[floor];
        const currentFloorY = fIdx * floorHeight;

        const rows = Math.ceil(slots.length / cols);
        const floorW = cols * (slotWidth + gapX) + 20;
        const floorL = rows * (slotLength + gapZ) + 20;

        // Ground Floor / Base Level setup
        const floorGeo = new THREE.PlaneGeometry(floorW, floorL);
        const floorMat = new THREE.MeshPhongMaterial({
            color: 0x151b29,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.05, // Almost fully transparent
            emissive: 0x010101
        });
        const floorMesh = new THREE.Mesh(floorGeo, floorMat);
        floorMesh.rotation.x = -Math.PI / 2;
        floorMesh.position.y = currentFloorY - 0.1;
        floorMesh.receiveShadow = true;
        parkGroup.add(floorMesh);

        // Cyberpunk-style columns supporting floors
        if (fIdx > 0) {
            for (let i = 0; i < 4; i++) {
                const colGeo = new THREE.CylinderGeometry(1.5, 1.5, floorHeight, 16);
                const colMat = new THREE.MeshPhongMaterial({ color: 0x222d3d, emissive: 0x050510 });
                const col = new THREE.Mesh(colGeo, colMat);
                col.castShadow = true;
                col.receiveShadow = true;
                col.position.set((i % 2 === 0 ? 1 : -1) * floorW / 2.2, currentFloorY - floorHeight / 2, (i < 2 ? 1 : -1) * floorL / 2.2);
                parkGroup.add(col);
            }
        }

        slots.forEach((slot, sIdx) => {
            const row = Math.floor(sIdx / cols);
            const col = sIdx % cols;

            const posX = (col - Math.min(slots.length, cols) / 2) * (slotWidth + gapX) + slotWidth / 2 + gapX;
            const posZ = (row - rows / 2) * (slotLength + gapZ) + slotLength / 2 + gapZ;

            const isOcc = (slot.status === 'Occupied' || slot.status === 'Reserved');
            // Futuristic subtle colors: Red for Occupied, Orange for Reserved, Subtle Blue for Free
            const slotColor = isOcc ? (slot.status === 'Reserved' ? '#ff9f43' : '#ff6b6b') : '#00d2d3';
            const threeColor = new THREE.Color(slotColor);

            // Glowing edges for slot
            const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(slotWidth, 0.2, slotLength));
            const edgesMat = new THREE.LineBasicMaterial({ color: threeColor, transparent: true, opacity: 0.4 });
            const slotLine = new THREE.LineSegments(edgesGeo, edgesMat);
            slotLine.position.set(posX, currentFloorY + 0.1, posZ);
            parkGroup.add(slotLine);

            const baseMat = new THREE.MeshPhongMaterial({ color: threeColor, transparent: true, opacity: 0.08 });
            const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(slotWidth, 0.2, slotLength), baseMat);
            baseMesh.position.set(posX, currentFloorY + 0.1, posZ);
            baseMesh.receiveShadow = true;
            parkGroup.add(baseMesh);

            if (isOcc) {
                const startY = currentFloorY + 0.1;

                let sum = 0;
                if (slot.vehicle) {
                    for (let i = 0; i < slot.vehicle.length; i++) sum += slot.vehicle.charCodeAt(i);
                }

                // Pick a realistic varied color for standard cars!
                const palette = [0xd63031, 0x0984e3, 0x00b894, 0xfdcb6e, 0x2d3436, 0xecf0f1, 0x6c5ce7, 0xe17055];
                const rColor = palette[sum % palette.length];

                const finalHex = slot.vehicle_type === 'EV' ? 0x0984e3 : (slot.vehicle_type === '2-wheeler' ? 0xfdcb6e : rColor);

                const carGroup = create3DCar(finalHex, slot.vehicle_type);
                carGroup.position.set(posX, startY, posZ);
                // Assign slotNo so Raycaster can click it!
                carGroup.userData = { slotNo: slot.slot_no };
                parkGroup.add(carGroup);

                slotMeshes.push({
                    carMesh: carGroup,
                    baseY: startY,
                    isOccupied: true
                });
            } else {
                slotMeshes.push({
                    carMesh: baseMesh,
                    isOccupied: false
                });
            }
        });
    });
}

// --- Entry Form ---
document.getElementById('entry-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        vehicle_number: document.getElementById('entry-vehicle-no').value,
        vehicle_type: document.getElementById('entry-type').value,
        priority: document.getElementById('entry-priority').value,
        email: document.getElementById('entry-email').value
    };

    try {
        const res = await fetch('/api/entry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (res.ok) {
            const lmark = data.slot.landmark || 'Main Area';
            showToast(`Allocated Slot: ${data.slot.slot_no}`, 'success');
            setTimeout(() => alert(`Tell Customer:\nPark at Level ${data.slot.floor}, Slot ${data.slot.slot_no}\nDirection: ${lmark}`), 300);

            document.getElementById('entry-form').reset();
            fetchSystemData();
        } else {
            showToast(data.error, 'error');
        }
    } catch (e) { showToast("Network Error", 'error'); }
});

// --- Checkout Process ---
let checkoutQueryTarget = null;

// Step 1: Pre-Exit Search
document.getElementById('exit-search-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('exit-query').value;

    try {
        const res = await fetch('/api/search_vehicle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query })
        });
        const data = await res.json();

        if (res.ok) {
            checkoutQueryTarget = query; // store for final confirmation
            document.getElementById('prev-veh').textContent = data.vehicle;
            document.getElementById('prev-slot').textContent = data.slot;
            document.getElementById('prev-timein').textContent = data.time_in;
            document.getElementById('prev-bill').textContent = "₹" + data.total_amount.toFixed(2);

            document.getElementById('checkout-preview').classList.remove('hidden');
            document.getElementById('bill-result').classList.add('hidden');
        } else {
            showToast(data.error, 'error');
        }
    } catch (e) { showToast("Network Error", 'error'); }
});

// Step 2: Finalize Checkout
document.getElementById('btn-confirm-checkout').addEventListener('click', async () => {
    if (!checkoutQueryTarget) return;

    try {
        const res = await fetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: checkoutQueryTarget })
        });
        const data = await res.json();

        if (res.ok) {
            const bill = data.bill;
            lastBillEmail = bill.email || null;
            currentBill = bill;

            // Automatically send the email if the owner's email was provided
            if (lastBillEmail && lastBillEmail.includes('@')) {
                showToast("Checkout Successful & Emailing Receipt to Customer...");
                emailBill(true);
            } else {
                showToast("Vehicle Checked Out Successfully!");
            }

            const details = `
                <div style="background: white; color: black; padding: 30px; font-family: 'Space Mono', monospace; border: 2px dashed #000; box-sizing: border-box;">
                    <div style="text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px;">
                        <h2 style="color: #000; font-weight:900; margin: 0; font-size: 28px; letter-spacing: 2px;">NEXGEN PARK</h2>
                        <p style="color: #000; font-size: 11px; margin-top: 5px;">AUTOMATED SMART RECEIPT</p>
                        <p style="color: #000; font-size: 12px; margin-top: 2px; font-weight: bold;">TKT ID: ${bill.ticket_id}</p>
                    </div>
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>VEHICLE NUM:</span> <span style="float: right; font-weight: bold;">${bill.vehicle}</span></p>
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>TYPE:</span> <span style="float: right; font-weight: bold;">${bill.vehicle_type || 'Unknown'}</span></p>
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>SLOT  &  LVL:</span> <span style="float: right; font-weight: bold;">${bill.slot}</span></p>
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>LOCATION:</span> <span style="float: right; font-weight: bold; font-size: 12px;">${bill.landmark || 'Main Building'}</span></p>
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>TIME IN:</span> <span style="float: right; font-weight: bold; font-size: 13px;">${bill.time_in_str}</span></p>
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>TIME OUT:</span> <span style="float: right; font-weight: bold; font-size: 13px;">${bill.time_out_str}</span></p>
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>DURATION:</span> <span style="float: right; font-weight: bold;">${bill.duration_hours.toFixed(2)} HRS</span></p>
                    <hr style="border-top: 2px dashed #000; margin: 15px 0;">
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>BASE FEE:</span> <span style="float: right; font-weight: bold;">₹${bill.base_fee.toFixed(2)}</span></p>
                    <p style="color: #000; font-weight:bold; margin: 8px 0; font-size: 14px;"><span>PENALTY:</span> <span style="float: right;">+₹${bill.penalty.toFixed(2)}</span></p>
                    <p style="color: #000; margin: 8px 0; font-size: 14px;"><span>GST:</span> <span style="float: right; font-weight: bold;">+₹${bill.gst.toFixed(2)}</span></p>
                    <p style="color: #000; font-size: 22px; font-weight: 900; margin-top: 15px; border-top: 2px solid #000; padding-top: 10px; text-align: center;">
                        <span style="display:block;">TOTAL CHARGE</span> 
                        <span style="display:block; margin-top: 10px;">₹${bill.amount.toFixed(2)}</span>
                    </p>
                    <div style="text-align: center; margin-top: 20px; font-size: 10px;">
                        <p>|| ||| | ||| || || | | |||</p>
                        <p>THANK YOU. DRIVE SAFE.</p>
                    </div>
                </div>
            `;
            document.getElementById('bill-details').innerHTML = details;
            document.getElementById('bill-result').classList.remove('hidden');
            document.getElementById('checkout-preview').classList.add('hidden');
            document.getElementById('exit-search-form').reset();
            checkoutQueryTarget = null;

            fetchSystemData();
        } else {
            showToast(data.error, 'error');
        }
    } catch (e) { showToast("Network Error", 'error'); }
});

// --- Booking Form ---
document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        vehicle_number: document.getElementById('book-vehicle-no').value,
        vehicle_type: document.getElementById('book-type').value,
    };

    try {
        const res = await fetch('/api/book', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (res.ok) {
            showToast(data.message);
            const resDiv = document.getElementById('booking-result');
            resDiv.innerHTML = `<p class="text-warning" style="margin:0;">Booking Confirmed! Your Ticket ID: <strong>${data.ticket_id}</strong>. Arrive within 30 min.</p>`;
            resDiv.classList.remove('hidden');
            document.getElementById('booking-form').reset();
            fetchSystemData();
        } else {
            showToast(data.error, 'error');
        }
    } catch (e) { showToast("Network Error", 'error'); }
});

// --- Actions ---
let lastBillEmail = null;
let currentBill = null;

function printBill() {
    const element = document.getElementById('bill-details');

    const opt = {
        margin: 0.5,
        filename: 'Parking_Invoice.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
    showToast("PDF rendering started!", "success");
}

async function emailBill(silent = false) {
    let emailToUse = lastBillEmail;

    if (!emailToUse || !emailToUse.includes('@')) {
        emailToUse = prompt("No owner email found. Please enter Gmail address:");
    }

    if (emailToUse && emailToUse.includes('@')) {
        if (!silent) showToast("Sending secure email to " + emailToUse + "...", "warning");
        try {
            // We'll reconstruct the basic bill details if we haven't tracked them perfectly
            const elementStr = document.getElementById('bill-details').innerText;
            const res = await fetch('/api/email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: emailToUse, bill: currentBill })
            });
            const data = await res.json();

            if (res.ok) {
                if (!silent) showToast("Bill successfully sent to " + emailToUse + " via Gmail integration!", "success");
            } else {
                showToast("Email Error: " + data.error, "error");
                if (data.error && data.error.includes("line 269")) {
                    alert("Developer Action Required: You must open app.py (line 269) and insert your specific Gmail address and 16-digit App Password to securely send real emails.");
                }
            }
        } catch (e) {
            showToast("Network Error whilst emailing", "error");
        }
    } else {
        showToast("Invalid or missing email address.", "error");
    }
}

// Init - Start disabled until login
setInterval(fetchSystemData, 10000);

// --- Mission Control Clock ---
function updateMissionClock() {
    const pDay = document.getElementById('panel-day');
    if (!pDay) return; // Prevent errors before DOM full load if called early

    const now = new Date();
    const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const months = ['JANUARY', 'FEB', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUG', 'SEPT', 'OCT', 'NOV', 'DEC'];

    pDay.textContent = days[now.getDay()];
    document.getElementById('panel-date').textContent = `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;

    // 24 Hour Time
    document.getElementById('panel-time-standard').textContent = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}
setInterval(updateMissionClock, 1000);
updateMissionClock();

// --- Form Persistence (Accidental Close Recovery) ---
const persistFields = ['entry-vehicle-no', 'entry-type', 'entry-priority'];

window.addEventListener('DOMContentLoaded', () => {
    // Purge entry email from local storage so developer's email isn't autofilled
    localStorage.removeItem('persist_entry-email');

    persistFields.forEach(id => {
        const val = localStorage.getItem('persist_' + id);
        const el = document.getElementById(id);
        if (val && el) el.value = val;

        if (el) {
            el.addEventListener('input', () => {
                localStorage.setItem('persist_' + id, el.value);
            });
        }
    });
});

// --- Slot Telemetry Modal ---
function closeSlotModal() {
    if (DOM.slotModal) DOM.slotModal.classList.add('hidden');
}

function openSlotModal(slotNo) {
    const slot = latestSystemSlots.find(s => s.slot_no === slotNo);
    if (!slot || slot.status === 'Free') return;

    let durationHtml = 'N/A';
    if (slot.time_in) {
        const now = new Date();
        const tIn = new Date(slot.time_in);
        const diffMs = now - tIn;
        const hrs = Math.floor(diffMs / 3600000);
        const mins = Math.floor((diffMs % 3600000) / 60000);
        durationHtml = `<span style="color:var(--warning); font-weight:bold;">${hrs} Hrs ${mins} Mins</span>`;
    }

    const tInDate = slot.time_in ? new Date(slot.time_in).toLocaleString() : 'N/A';

    document.getElementById('sd-body').innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom: 15px;">
            <div style="color:var(--accent); font-size:12px; text-transform:uppercase;">Identified Vehicle</div>
            <div style="font-size:18px; font-weight:900; color:#fff; letter-spacing:1px;">${slot.vehicle || 'Unknown'}</div>
        </div>
        
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 15px; background: rgba(0,0,0,0.2); padding: 15px; border-radius: 6px;">
            <div><span style="color:#7f8fa6; font-size:12px;">NODE ALIAS</span><br><span style="font-weight:bold; color:#fff;">${slot.slot_no} (Lvl ${slot.floor})</span></div>
            <div><span style="color:#7f8fa6; font-size:12px;">CATEGORY</span><br><span style="font-weight:bold; color:var(--success);">${slot.category}</span></div>
            <div><span style="color:#7f8fa6; font-size:12px;">VEHICLE TYPE</span><br><span style="font-weight:bold; color:#fff;">${slot.vehicle_type || 'Unknown'}</span></div>
            <div><span style="color:#7f8fa6; font-size:12px;">RESTRICTIONS</span><br><span style="font-weight:bold; color:#fff;">${slot.allowed_type}</span></div>
            <div style="grid-column: span 2;"><span style="color:#7f8fa6; font-size:12px;">PHYSICAL LANDMARK</span><br><span style="font-weight:bold; color:#f1c40f;">${slot.landmark}</span></div>
        </div>

        <div style="margin-top: 15px; background: rgba(0,0,0,0.2); padding: 15px; border-radius: 6px;">
            <div style="margin-bottom: 8px;"><span style="color:#7f8fa6; font-size:12px;">ACTIVE SINCE</span><br><span style="font-weight:bold; color:#fff;">${tInDate}</span></div>
            <div><span style="color:#7f8fa6; font-size:12px;">LIVE DURATION</span><br>${durationHtml}</div>
        </div>
    `;

    document.getElementById('sd-btn-checkout').onclick = () => {
        closeSlotModal();
        // Switch to exit tab
        DOM.tabs.forEach(t => t.classList.remove('active'));
        DOM.tabContents.forEach(c => c.classList.add('hidden'));

        const exitTabNode = Array.from(DOM.tabs).find(t => t.dataset.tab === 'exit');
        if (exitTabNode) exitTabNode.classList.add('active');
        document.getElementById('exit').classList.remove('hidden');

        // Execute quick search
        document.getElementById('exit-query').value = slot.vehicle;
        document.getElementById('exit-search-form').dispatchEvent(new Event('submit'));
    };

    DOM.slotModal.classList.remove('hidden');
}

