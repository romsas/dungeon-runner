'use strict';
/* ============================================================
   js3d/state.js — Konstantos, pagalbinės, bendra būsena ir GPU resursai
   ============================================================ */

const ROOM_W = 14;
const ROOM_H = 20;
const STICK_R = 99;
const KNOB_R = 32;

const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const cv = document.getElementById('game');
const hud = document.getElementById('hud');
const hx = hud.getContext('2d');

const G = {
  W: 0,
  H: 0,
  DPR: 1,
  renderer: null,
  scene: null,
  camera: null,
  player3D: null,
  floorMesh: null,

  run: { hp: 100, maxHp: 100, score: 0, room: 1 },
  roomCleared: false,
  gameStarted: false,

  enemies3D: [],
  bullets3D: [],
  roomContent: { walls: [], waters: [] },
  wallMeshes: [],
  waterMeshes: [],

  playerPos: { x: 0, z: ROOM_H / 2 - 3 },
  playerAngle: Math.PI, // žiūri į viršų (-z)
  shootT: 0.15,

  stick: { active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0, dx: 0, dy: 0, power: 0 },
  lastError: null,
};

// Bendri Three.js geometrijos ir medžiagų resursai (0 GPU nutekėjimų per šūvius/kambarius)
const SHARED = {};
function initSharedResources() {
  SHARED.wallMat = new THREE.MeshStandardMaterial({ color: 0x39435c, roughness: 0.85 });
  SHARED.waterMat = new THREE.MeshStandardMaterial({
    color: 0x1e88e5, transparent: true, opacity: 0.65, roughness: 0.2, metalness: 0.1,
  });

  // Žaidėjo strėlė
  SHARED.arrowShaftGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6);
  SHARED.arrowShaftMat = new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.5 });
  SHARED.arrowTipGeo = new THREE.ConeGeometry(0.05, 0.18, 6);
  SHARED.arrowTipMat = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.7, roughness: 0.2 });
  SHARED.fletchGeo = new THREE.PlaneGeometry(0.12, 0.18);
  SHARED.fletchMat = new THREE.MeshStandardMaterial({ color: 0xef5350, roughness: 0.6, side: THREE.DoubleSide });

  // Priešų kulka
  SHARED.enemyBulletGeo = new THREE.SphereGeometry(0.1, 8, 8);
  SHARED.enemyBulletMat = new THREE.MeshStandardMaterial({
    color: 0xf06292, emissive: 0xf06292, emissiveIntensity: 0.7,
  });

  // Bendros priešų dalys
  SHARED.darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3 });
  SHARED.redEyeMat = new THREE.MeshStandardMaterial({ color: 0xff3d3d, emissive: 0xff3d3d, emissiveIntensity: 0.8 });
  SHARED.spiderEyeMat = new THREE.MeshStandardMaterial({ color: 0xffd54a, emissive: 0xffd54a, emissiveIntensity: 0.6 });
  SHARED.impHornMat = new THREE.MeshStandardMaterial({ color: 0x8b0000, roughness: 0.5 });
  SHARED.impEyeMat = new THREE.MeshStandardMaterial({ color: 0xffeb3b, emissive: 0xffeb3b, emissiveIntensity: 1 });
  SHARED.impWingMat = new THREE.MeshStandardMaterial({
    color: 0xc62828, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.9,
  });
  SHARED.enemyMats = {
    skeleton: new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.6 }),
    spider: new THREE.MeshStandardMaterial({ color: 0x5e4a78, roughness: 0.6 }),
    imp: new THREE.MeshStandardMaterial({ color: 0xef5350, roughness: 0.6 }),
  };
}
