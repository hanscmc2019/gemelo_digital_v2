import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ============================
// FUNCIÓN TANQUE INDUSTRIAL
// id   : nombre identificador, ej: 'TNK-01'
// temp : temperatura en °C
// pres : presión en bar
//
// Retorna: { group, update({ temp, pres }) }
// ============================
export function createIndustrialTank(options = {}) {

    const {
        position = { x: 0, y: 0, z: 0 },
        rotation = { x: 0, y: 0, z: 0 },
        scale = 1,
        id = 'TNK-00',
        temp = 25.0,
        pres = 1.0
    } = options;

    const group = new THREE.Group();

    // --- Materiales ---
    const tankBodyMat = new THREE.MeshStandardMaterial({
        color: 0x5a8fa8,
        metalness: 0.82,
        roughness: 0.28,
        emissive: 0x001020,
        emissiveIntensity: 0.10
    });

    const steelMat = new THREE.MeshStandardMaterial({
        color: 0xb0bec5,
        metalness: 0.90,
        roughness: 0.22
    });

    const darkSteelMat = new THREE.MeshStandardMaterial({
        color: 0x455a64,
        metalness: 0.85,
        roughness: 0.30
    });

    // ============================================================
    // CUERPO PRINCIPAL DEL TANQUE (cilindro)
    // ============================================================
    const bodyGeo = new THREE.CylinderGeometry(1.8, 1.8, 5.0, 48);
    const body = new THREE.Mesh(bodyGeo, tankBodyMat);
    body.position.y = 0.1 + 2.5;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // ============================================================
    // TECHO CÓNICO
    // ============================================================
    const roofGeo = new THREE.ConeGeometry(1.85, 1.4, 48);
    const roof = new THREE.Mesh(roofGeo, tankBodyMat);
    roof.position.y = 0.1 + 5 + 0.7;
    roof.castShadow = true;
    group.add(roof);

    // ============================================================
    // BASE INFERIOR (disco plano)
    // ============================================================
    const bottomCapGeo = new THREE.CylinderGeometry(1.85, 1.85, 0.2, 48);
    const bottomCap = new THREE.Mesh(bottomCapGeo, darkSteelMat);
    bottomCap.position.y = 0.1;
    group.add(bottomCap);

    // ============================================================
    // ESCOTILLA SUPERIOR (cilindro corto + tapa)
    // ============================================================
    const hatchNeck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 0.35, 24),
        darkSteelMat
    );
    hatchNeck.position.set(0, 0.1 + 5 + 1.4, 0);
    group.add(hatchNeck);

    const hatchCover = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.1, 24),
        steelMat
    );
    hatchCover.position.set(0, 0.1 + 5 + 1.4 + 0.15, 0);
    group.add(hatchCover);

    // ============================================================
    // ETIQUETA CSS2D (parte inferior del tanque)
    // ============================================================
    const labelDiv = document.createElement('div');
    labelDiv.style.cssText = `
        background: rgba(5, 15, 25, 0.8);
        opacity: 0.7;
        color: #cde;
        font-family: 'Segoe UI', monospace, sans-serif;
        font-size: 9px;
        line-height: 1.6;
        padding: 6px 10px;
        border-radius: 6px;
        border-left: 3px solid #4db8ff;
        pointer-events: none;
        white-space: nowrap;
        box-shadow: 0 2px 8px rgba(0,0,0,0.5);
    `;

    const rowId = document.createElement('div');
    const rowTemp = document.createElement('div');
    const rowPres = document.createElement('div');

    rowId.style.color = '#7bc8ff';
    rowId.style.fontWeight = 'bold';

    labelDiv.appendChild(rowId);
    labelDiv.appendChild(rowTemp);
    labelDiv.appendChild(rowPres);

    const label = new CSS2DObject(labelDiv);
    label.position.set(0, -0.75, 0);
    group.add(label);

    // ============================================================
    // ESTADO INICIAL
    // ============================================================
    function applyState(curTemp, curPres) {
        rowId.textContent = `Tanque: ${id}`;
        rowTemp.textContent = `Temperatura: ${curTemp.toFixed(1)} °C`;
        rowPres.textContent = `Presion: ${curPres.toFixed(2)} bar`;
    }

    applyState(temp, pres);

    // ============================================================
    // TRANSFORMACIONES
    // ============================================================
    group.position.set(position.x, position.y, position.z);
    group.rotation.set(rotation.x, rotation.y, rotation.z);
    group.scale.setScalar(scale);

    // ============================================================
    // API PÚBLICA
    // update({ temp, pres }) — ambos opcionales
    // ============================================================
    let curTemp = temp, curPres = pres;

    function update({ temp: newTemp, pres: newPres } = {}) {
        if (newTemp !== undefined) curTemp = newTemp;
        if (newPres !== undefined) curPres = newPres;
        applyState(curTemp, curPres);
    }

    return { group, update };
}
