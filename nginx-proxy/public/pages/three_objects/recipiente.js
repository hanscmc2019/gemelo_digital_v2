import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ============================
// FUNCIÓN RECIPIENTE
// id       : nombre identificador, ej: 'TK-01'
// color    : número hexadecimal del líquido, ej: 0x1a9fff
// level    : nivel de llenado de 0.0 a 1.0
// temp     : temperatura en °C, ej: 45.2
//
// Retorna: { group, update({ color, level, temp }) }
// ============================
export function createRecipiente(options = {}) {

    const {
        position = { x: 0, y: 0, z: 0 },
        rotation = { x: 0, y: 0, z: 0 },
        scale = 1,
        id = 'RCP-00',
        color = 0x1a9fff,
        level = 0.5,
        temp = 25.0
    } = options;

    const group = new THREE.Group();

    const RADIUS = 1.0;
    const HEIGHT = 4.0;

    // --- Materiales ---
    const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x607d8b,
        metalness: 0.80,
        roughness: 0.30,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
    });

    const capMat = new THREE.MeshStandardMaterial({
        color: 0x455a64,
        metalness: 0.85,
        roughness: 0.25
    });

    const liquidMat = new THREE.MeshStandardMaterial({
        color: color,
        metalness: 0.0,
        roughness: 0.15,
        transparent: true,
        opacity: 0.85
    });

    // ============================================================
    // CUERPO (cilindro hueco - solo paredes laterales)
    // ============================================================
    const body = new THREE.Mesh(
        new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, 48, 1, true),
        bodyMat
    );
    body.position.y = HEIGHT / 2;
    body.castShadow = true;
    group.add(body);

    // ============================================================
    // TAPA INFERIOR
    // ============================================================
    const bottom = new THREE.Mesh(
        new THREE.CylinderGeometry(RADIUS, RADIUS, 0.08, 48),
        capMat
    );
    bottom.position.y = 0.04;
    group.add(bottom);

    // ============================================================
    // TAPA SUPERIOR
    // ============================================================
    const top = new THREE.Mesh(
        new THREE.CylinderGeometry(RADIUS, RADIUS, 0.08, 48),
        capMat
    );
    top.position.y = HEIGHT - 0.04;
    group.add(top);

    // ============================================================
    // LÍQUIDO INTERIOR
    // Geometría a altura completa; se escala en Y según level.
    // ============================================================
    const liquid = new THREE.Mesh(
        new THREE.CylinderGeometry(RADIUS - 0.02, RADIUS - 0.02, HEIGHT, 48),
        liquidMat
    );
    group.add(liquid);

    // ============================================================
    // ETIQUETA CSS2D (parte inferior del recipiente)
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

    // Filas de la etiqueta
    const rowId = document.createElement('div');
    const rowLevel = document.createElement('div');
    const rowTemp = document.createElement('div');

    rowId.style.color = '#7bc8ff';
    rowId.style.fontWeight = 'bold';

    labelDiv.appendChild(rowId);
    labelDiv.appendChild(rowLevel);
    labelDiv.appendChild(rowTemp);

    const label = new CSS2DObject(labelDiv);
    // Posición en la parte inferior del grupo (y = -0.5 para quedar debajo)
    label.position.set(0, -0.75, 0);
    group.add(label);

    // ============================================================
    // ESTADO INICIAL
    // ============================================================
    function applyState(lvl, col, temperature) {
        const clamped = Math.max(0.001, Math.min(1.0, lvl));
        liquid.scale.y = clamped;
        liquid.position.y = (HEIGHT * clamped) / 2 + 0.08;
        if (col !== undefined) liquidMat.color.set(col);

        rowId.textContent = `Recipiente: ${id}`;
        rowLevel.textContent = `Nivel: ${Math.round(clamped * 100)}%`;
        rowTemp.textContent = `Temperatura: ${temperature !== undefined ? temperature.toFixed(1) : temp.toFixed(1)} °C`;
    }

    applyState(level, color, temp);

    // ============================================================
    // TRANSFORMACIONES
    // ============================================================
    group.position.set(position.x, position.y, position.z);
    group.rotation.set(rotation.x, rotation.y, rotation.z);
    group.scale.setScalar(scale);

    // ============================================================
    // API PÚBLICA
    // update({ color, level, temp }) — todos opcionales
    // ============================================================
    let currentLevel = level;
    let currentTemp = temp;

    function update({ color: newColor, level: newLevel, temp: newTemp } = {}) {
        if (newLevel !== undefined) currentLevel = newLevel;
        if (newTemp !== undefined) currentTemp = newTemp;
        applyState(currentLevel, newColor, currentTemp);
    }

    return { group, update };
}
