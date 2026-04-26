import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ============================
// FUNCIÓN MOTOR
// id  : nombre identificador, ej: 'MOT-01'
// rpm : velocidad en RPM
// v   : voltaje en V
// a   : corriente en A
//
// Retorna: { group, update({ rpm, v, a }) }
// ============================
export function createIndustrialMotor(options = {}) {

    const {
        position = { x: 0, y: 0, z: 0 },
        rotation = { x: 0, y: 0, z: 0 },
        scale = 1,
        id  = 'MOT-00',
        rpm = 0,
        v   = 0,
        a   = 0
    } = options;

    const group = new THREE.Group();

    const rotorMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a7db4,
        metalness: 0.85,
        roughness: 0.35,
        emissive: 0x001133,
        emissiveIntensity: 0.12
    });

    // Rotor
    const rotor = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.2, 2.6, 48),
        rotorMaterial
    );
    rotor.rotation.z = Math.PI / 2;
    rotor.position.y = 1.2;
    group.add(rotor);

    // Brida
    const flangeGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.12, 24);
    const flangeMat = new THREE.MeshStandardMaterial({ color: 0xbc9a6c, metalness: 0.7, roughness: 0.4 });
    const flange = new THREE.Mesh(flangeGeo, flangeMat);
    flange.rotation.z = Math.PI / 2;
    flange.position.x = 1.28;
    flange.position.y = 1.2;
    flange.castShadow = true;
    group.add(flange);

    // Eje
    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 1, 32),
        new THREE.MeshStandardMaterial({
            color: 0xc0d0e0,
            metalness: 0.95,
            roughness: 0.25,
            emissive: 0x111111,
            emissiveIntensity: 0.05
        })
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(1.6, 1.2, 0);
    group.add(shaft);

    // Caja
    const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.85, 1),
        rotorMaterial
    );
    box.position.set(0.5, 2.7, 0);
    group.add(box);

    // Base
    const base = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.2, 2.4),
        rotorMaterial
    );
    base.position.y = 0.1;
    group.add(base);

    // ============================================================
    // ETIQUETA CSS2D (parte inferior del motor)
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

    const rowId  = document.createElement('div');
    const rowRpm = document.createElement('div');
    const rowVA  = document.createElement('div');

    rowId.style.color = '#7bc8ff';
    rowId.style.fontWeight = 'bold';

    labelDiv.appendChild(rowId);
    labelDiv.appendChild(rowRpm);
    labelDiv.appendChild(rowVA);

    const label = new CSS2DObject(labelDiv);
    label.position.set(0, -0.75, 0);
    group.add(label);

    // ============================================================
    // ESTADO INICIAL
    // ============================================================
    function applyState(curRpm, curV, curA) {
        rowId.textContent  = `Motor: ${id}`;
        rowRpm.textContent = `Velocidad: ${curRpm} RPM`;
        rowVA.textContent  = `V: ${curV} A: ${curA}`;
    }

    applyState(rpm, v, a);

    // Transformaciones
    group.position.set(position.x, position.y, position.z);
    group.rotation.set(rotation.x, rotation.y, rotation.z);
    group.scale.setScalar(scale);

    // ============================================================
    // API PÚBLICA
    // update({ rpm, v, a }) — todos opcionales
    // ============================================================
    let curRpm = rpm, curV = v, curA = a;

    function update({ rpm: newRpm, v: newV, a: newA } = {}) {
        if (newRpm !== undefined) curRpm = newRpm;
        if (newV   !== undefined) curV   = newV;
        if (newA   !== undefined) curA   = newA;
        applyState(curRpm, curV, curA);
    }

    return { group, update };
}
