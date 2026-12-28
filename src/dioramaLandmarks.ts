import * as THREE from "three";
import {
  PAL,
  FLOOR,
  mat,
  mesh,
  box,
  cyl,
  sphere,
  archRing,
  archSlab,
  archWall,
  plinth,
  lantern,
  checkerFloor,
  ownMaterials,
  pizzeria,
  cafe,
  trattoria,
  legoStore,
  gelateria,
  marketStall,
  enoteca,
  thermalSpa,
  belvedere,
  type Diorama,
} from "./dioramaBuilders";
import type { Cat } from "./spots";

function column(h: number, r: number, color: number, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.add(cyl(r * 0.85, r, h, color, 0, h / 2, 0, 14));
  g.add(box(r * 2.6, 0.06, r * 2.6, color, 0, h + 0.03, 0));
  g.add(box(r * 2.8, 0.05, r * 2.8, color, 0, 0.025, 0));
  // Fluting suggestion.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(box(0.012, h * 0.9, 0.012, PAL.driftwood, Math.cos(a) * r * 0.95, h / 2, Math.sin(a) * r * 0.95));
  }
  g.position.set(x, y, z);
  return g;
}

function crenels(g: THREE.Group, x0: number, x1: number, z: number, y: number, color: number, along: "x" | "z" = "x") {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.22));
  for (let i = 0; i <= n; i++) {
    if (i % 2) continue;
    const t = x0 + ((x1 - x0) * i) / n;
    if (along === "x") g.add(box(0.12, 0.14, 0.12, color, t, y, z));
    else g.add(box(0.12, 0.14, 0.12, color, z, y, t));
  }
}

function water(w: number, d: number, x: number, z: number) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    g.add(box(w - i * 0.12, 0.035, d - i * 0.08, i % 2 ? 0x4a8b90 : PAL.teal, x, FLOOR + 0.02 + i * 0.012, z, { rough: 0.25 }));
  }
  return g;
}

function boat(color = PAL.walnut) {
  const g = new THREE.Group();
  const hull = box(0.42, 0.08, 0.16, color, 0, 0.04, 0);
  g.add(hull);
  g.add(box(0.3, 0.03, 0.1, PAL.driftwood, 0, 0.09, 0));
  return g;
}

// Castel dell'Ovo: sea-glass stepped waves, causeway, crenellated battlements, cutaway vault.
function ovo(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.4, 3.4));
  g.add(water(4.1, 3.1, 0, 0));
  // Rocky islet.
  const rock = cyl(1.25, 1.45, 0.28, PAL.tuff, 0.35, FLOOR + 0.16, -0.1, 9, { flat: true });
  g.add(rock);
  // Causeway from the front-left.
  g.add(box(1.6, 0.08, 0.34, PAL.stone, -1.35, FLOOR + 0.2, 0.75));
  for (let i = 0; i < 4; i++) g.add(box(0.06, 0.16, 0.06, PAL.walnut, -1.9 + i * 0.42, FLOOR + 0.3, 0.9));
  g.add(box(1.6, 0.025, 0.025, PAL.walnut, -1.35, FLOOR + 0.38, 0.9));

  // Castle block, front-right quarter removed to show the vault.
  const stone = 0xd2b48a;
  g.add(box(1.7, 0.9, 0.18, stone, 0.35, FLOOR + 0.75, -0.95));
  g.add(box(0.18, 0.9, 1.3, stone, -0.5, FLOOR + 0.75, -0.3));
  g.add(box(0.9, 0.9, 0.18, stone, -0.05, FLOOR + 0.75, 0.45));
  g.add(box(0.18, 0.9, 0.55, stone, 1.2, FLOOR + 0.75, -0.65));
  // Vault chamber floor and arched vault.
  g.add(box(1.4, 0.04, 1.1, 0xb99a72, 0.3, FLOOR + 0.33, -0.2));
  const vault = mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 18, 1, true, 0, Math.PI), mat(0xc9ad86, { rough: 0.8 }), 0.3, FLOOR + 0.36, -0.2);
  vault.rotation.z = Math.PI / 2;
  vault.rotation.y = Math.PI / 2;
  g.add(vault);
  const glow = new THREE.PointLight(0xffae52, 2.4, 2.5, 1.5);
  glow.position.set(0.3, FLOOR + 0.7, -0.2);
  g.add(glow);
  const l = lantern();
  l.position.set(0.3, FLOOR + 0.62, -0.2);
  g.add(l);

  // Battlements.
  crenels(g, -0.5, 1.2, -0.95, FLOOR + 1.27, stone);
  crenels(g, -0.85, 0.45, -0.5, FLOOR + 1.27, stone, "z");
  // Corner tower.
  g.add(cyl(0.28, 0.32, 1.35, stone, 1.15, FLOOR + 0.98, -0.9, 12));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(box(0.1, 0.14, 0.1, stone, 1.15 + Math.cos(a) * 0.24, FLOOR + 1.72, -0.9 + Math.sin(a) * 0.24));
  }
  return { group: g, radius: 5.8, target: new THREE.Vector3(0, 0.8, 0) };
}

// Castel Sant'Elmo: star fortress on a stepped hill.
function elmo(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.2, 3.4));
  // Stepped wooden hill.
  const steps: [number, number, number][] = [
    [3.6, 2.9, PAL.driftwood],
    [3.0, 2.4, PAL.oak],
    [2.4, 1.9, PAL.driftwood],
  ];
  steps.forEach(([w, d, c], i) => g.add(box(w, 0.16, d, c, 0, FLOOR + 0.08 + i * 0.16, 0)));
  const top = FLOOR + 0.48;

  // Six-point star ramparts.
  const star = new THREE.Shape();
  const pts = 6;
  for (let i = 0; i < pts * 2; i++) {
    const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 0.62 : 1.25;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  star.closePath();
  const wallGeo = new THREE.ExtrudeGeometry(star, { depth: 0.55, bevelEnabled: false });
  wallGeo.rotateX(-Math.PI / 2);
  const walls = mesh(wallGeo, mat(0xc9a878));
  walls.position.y = top;
  g.add(walls);
  // Inner courtyard cut down into the star.
  const court = new THREE.Shape();
  for (let i = 0; i < pts * 2; i++) {
    const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 0.36 : 0.82;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) court.moveTo(x, y);
    else court.lineTo(x, y);
  }
  const courtGeo = new THREE.ExtrudeGeometry(court, { depth: 0.03, bevelEnabled: false });
  courtGeo.rotateX(-Math.PI / 2);
  const courtyard = mesh(courtGeo, mat(0xe4d2b0));
  courtyard.position.y = top + 0.5;
  g.add(courtyard);
  // Well in the courtyard.
  g.add(cyl(0.1, 0.11, 0.12, PAL.stone, 0, top + 0.58, 0, 12));

  // Bell turret.
  g.add(box(0.34, 0.7, 0.34, 0xd8bb92, 0.0, top + 0.9, -0.05));
  for (const dx of [-0.09, 0.09]) g.add(box(0.08, 0.2, 0.02, 0x3a271a, dx, top + 1.05, 0.125));
  const roof = mesh(new THREE.ConeGeometry(0.28, 0.26, 4), mat(PAL.terracotta), 0, top + 1.38, -0.05);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  g.add(sphere(0.035, PAL.copper, 0, top + 1.02, -0.05, { metal: 0.7 }));

  const warm = new THREE.PointLight(0xffae52, 1.6, 3, 1.5);
  warm.position.set(0, top + 1.0, 0.3);
  g.add(warm);
  return { group: g, radius: 5.6, target: new THREE.Vector3(0, 0.9, 0) };
}

// Piazza del Plebiscito: curved colonnade embracing a cutaway dome.
function plebiscito(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.4, 3.4));
  g.add(cyl(1.95, 1.95, 0.04, 0xd8c5a4, 0, FLOOR + 0.02, 0.1, 48));

  // Church body at the back, front sliced away to show the interior.
  g.add(box(1.5, 1.0, 0.14, PAL.parchment, 0, FLOOR + 0.54, -1.05));
  g.add(box(0.14, 1.0, 0.9, PAL.parchment, -0.75, FLOOR + 0.54, -0.6));
  g.add(box(0.14, 1.0, 0.9, PAL.parchment, 0.75, FLOOR + 0.54, -0.6));
  // Drum.
  g.add(cyl(0.78, 0.8, 0.3, PAL.parchment, 0, FLOOR + 1.18, -0.6, 28));
  // Ribbed dome, front half removed.
  const dome = mesh(
    new THREE.SphereGeometry(0.8, 28, 16, Math.PI * 0.15, Math.PI * 1.7, 0, Math.PI / 2),
    mat(0xb9c2b0, { rough: 0.6 }),
    0,
    FLOOR + 1.33,
    -0.6,
  );
  g.add(dome);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.2 + (i / 8) * Math.PI * 1.6;
    const rib = mesh(new THREE.TorusGeometry(0.81, 0.018, 6, 16, Math.PI / 2), mat(PAL.driftwood));
    rib.position.set(0, FLOOR + 1.33, -0.6);
    rib.rotation.y = a;
    g.add(rib);
  }
  g.add(cyl(0.1, 0.12, 0.16, PAL.parchment, 0, FLOOR + 2.18, -0.6, 12));
  // Warm backlit altar inside.
  g.add(box(0.5, 0.32, 0.18, PAL.driftwood, 0, FLOOR + 0.2, -0.95));
  g.add(box(0.3, 0.42, 0.04, 0xffd49a, 0, FLOOR + 0.62, -0.96, { emissive: 0xffb35a, ei: 1.3 }));
  const altar = new THREE.PointLight(0xffae52, 2.6, 2.6, 1.4);
  altar.position.set(0, FLOOR + 0.8, -0.6);
  g.add(altar);
  // Pediment over the front.
  const ped = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 3), mat(PAL.parchment));
  void ped;

  // Curved colonnade arms.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.08 + (i / 8) * Math.PI * 0.42;
      const x = side * Math.sin(a) * 1.75;
      const z = -0.55 + Math.cos(a) * 1.55;
      g.add(column(0.62, 0.055, PAL.parchment, x, FLOOR + 0.04, z));
    }
    // Entablature approximated by small blocks between columns.
  }
  // Colonnade roof band.
  const band = mesh(new THREE.TorusGeometry(1.75, 0.07, 8, 48, Math.PI * 1.05), mat(PAL.parchment));
  band.rotation.x = Math.PI / 2;
  band.rotation.z = -Math.PI * 0.02;
  band.position.set(0, FLOOR + 0.72, 1.0 - 1.55 + 0.0);
  band.position.z = -0.55;
  g.add(band);

  // Two statues on the square.
  for (const x of [-0.55, 0.55]) {
    g.add(box(0.16, 0.3, 0.16, PAL.stone, x, FLOOR + 0.19, 0.75));
    g.add(cyl(0.05, 0.07, 0.26, PAL.copper, x, FLOOR + 0.47, 0.75, 8, { metal: 0.5 }));
    g.add(sphere(0.05, PAL.copper, x, FLOOR + 0.63, 0.75, { metal: 0.5 }));
  }
  return { group: g, radius: 5.9, target: new THREE.Vector3(0, 0.9, 0) };
}

// Cappella Sansevero: baroque facade cutaway, vaulted ceiling, checkered floor, veiled sculpture.
function sansevero(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.0, 3.2));
  const chk = checkerFloor(3.2, 2.5, 0xf1eadc, 0x4a3a30, 8);
  chk.position.y = FLOOR + 0.01;
  g.add(chk);
  // Back wall with baroque pilasters.
  g.add(box(3.3, 1.7, 0.12, 0xe9dcc4, 0, FLOOR + 0.85, -1.25));
  for (const x of [-1.3, -0.5, 0.5, 1.3]) g.add(box(0.12, 1.6, 0.06, PAL.driftwood, x, FLOOR + 0.8, -1.17));
  // Left facade, ornate, with arched portal.
  const facade = archWall(2.5, 1.75, 0.14, 0.6, 0.85, 0xe2cfae);
  facade.rotation.y = Math.PI / 2;
  facade.position.set(-1.6, FLOOR, 0);
  g.add(facade);
  const portal = archRing(0.36, 0.05, PAL.copper);
  portal.rotation.y = Math.PI / 2;
  portal.position.set(-1.69, FLOOR + 0.85, 0);
  g.add(portal);
  const ped = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 3), mat(0xe2cfae));
  ped.rotation.z = Math.PI / 2;
  ped.rotation.x = Math.PI / 2;
  ped.position.set(-1.7, FLOOR + 1.95, 0);
  g.add(ped);

  // Vaulted ceiling over the back half: half cylinder.
  const vault = mesh(new THREE.CylinderGeometry(1.45, 1.45, 1.2, 24, 1, true, 0, Math.PI), mat(0xf0e2c8), 0, FLOOR + 1.55, -0.65);
  vault.rotation.z = Math.PI / 2;
  vault.scale.y = 1;
  g.add(vault);
  // Painted ceiling panel hint.
  g.add(box(0.9, 0.02, 0.6, 0x9fb7b0, 0, FLOOR + 2.05, -0.65, { rough: 0.6 }));

  // Central plinth with the veiled sculpture.
  g.add(box(0.6, 0.36, 0.42, PAL.walnut, 0.1, FLOOR + 0.18, -0.1));
  const body = sphere(0.2, PAL.parchment, 0.1, FLOOR + 0.5, -0.1, { rough: 0.45 });
  body.scale.set(1.5, 0.55, 0.8);
  g.add(body);
  const veil = mesh(new THREE.SphereGeometry(0.24, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xfbf6ec, { rough: 0.35, opacity: 0.85 }), 0.1, FLOOR + 0.5, -0.1);
  veil.scale.set(1.45, 0.7, 0.85);
  g.add(veil);
  g.add(sphere(0.09, PAL.parchment, -0.2, FLOOR + 0.56, -0.08, { rough: 0.45 }));
  const spot = new THREE.PointLight(0xffae52, 3.0, 2.6, 1.3);
  spot.position.set(0.1, FLOOR + 1.3, 0.2);
  g.add(spot);

  // Side sculptures.
  for (const x of [-0.95, 1.1]) {
    g.add(box(0.26, 0.4, 0.26, PAL.driftwood, x, FLOOR + 0.2, -0.85));
    g.add(cyl(0.07, 0.1, 0.42, PAL.parchment, x, FLOOR + 0.61, -0.85, 10, { rough: 0.45 }));
    g.add(sphere(0.07, PAL.parchment, x, FLOOR + 0.87, -0.85, { rough: 0.45 }));
  }
  return { group: g, radius: 5.5, target: new THREE.Vector3(0, 0.9, 0) };
}

// Napoli Sotterranea: street facade on top, lantern-lit tuff tunnels below.
function sotterranea(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.3, 3.3));
  // Underground block of tuff, front sliced open.
  g.add(box(3.8, 1.0, 0.14, PAL.tuff, 0, FLOOR - 0.0 + 0.5 - 0.0, -1.25));
  // Lower the underground: build it above plinth but visually "below" street by stacking street on top.
  const under = FLOOR;
  g.add(box(0.14, 1.0, 2.5, PAL.tuff, -1.85, under + 0.5, 0));
  g.add(box(3.7, 0.04, 2.5, 0xa8906e, 0, under + 0.02, 0));
  // Tunnels: arched cavities carved as dark arches on the back wall and a vault tube.
  for (const x of [-1.0, 0.2, 1.25]) {
    const a = archSlab(0.7, 0.35, 0.05, 0x3b2a1c);
    a.position.set(x, under + 0.04, -1.16);
    g.add(a);
  }
  const tunnel = mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.2, 20, 1, true, 0, Math.PI), mat(0xa88c68), -0.2, under + 0.04, -0.1);
  tunnel.rotation.x = Math.PI / 2;
  g.add(tunnel);
  // Cut the front of tunnel visually by leaving it open; add side tunnel arch.
  const side = archSlab(0.6, 0.3, 0.04, 0x3b2a1c);
  side.rotation.y = Math.PI / 2;
  side.position.set(1.0, under + 0.04, 0.3);
  g.add(side);
  // Cisterns.
  for (const x of [-1.3, 1.35]) {
    g.add(cyl(0.22, 0.24, 0.3, 0x8fa9a4, x, under + 0.19, 0.75, 14, { rough: 0.4 }));
    g.add(cyl(0.18, 0.18, 0.02, PAL.teal, x, under + 0.35, 0.75, 14, { rough: 0.2 }));
  }
  // Lanterns.
  for (const [x, z] of [[-1.0, -0.9], [0.2, -0.9], [1.25, -0.9], [-0.2, 0.4]] as const) {
    const l = lantern(1.2);
    l.position.set(x, under + 0.55, z);
    g.add(l);
  }
  const glow = new THREE.PointLight(0xffae52, 3.4, 4, 1.3);
  glow.position.set(-0.1, under + 0.6, -0.2);
  g.add(glow);

  // Street level slab and facade on top.
  const street = under + 1.02;
  g.add(box(3.9, 0.12, 2.6, 0x8d7a62, 0, street + 0.06, 0));
  g.add(box(3.8, 0.02, 0.5, 0x6f6254, 0, street + 0.13, 0.9));
  // Neapolitan facade with balconies.
  g.add(box(3.6, 1.25, 0.16, 0xd9a36f, -0.0, street + 0.75, -1.15));
  for (const x of [-1.2, -0.4, 0.4, 1.2]) {
    g.add(box(0.26, 0.42, 0.03, 0x4d6b5a, x, street + 0.95, -1.05));
    g.add(box(0.34, 0.03, 0.12, PAL.walnut, x, street + 0.72, -1.0));
    for (let i = 0; i < 4; i++) g.add(box(0.015, 0.1, 0.015, 0x2e2a26, x - 0.12 + i * 0.08, street + 0.78, -0.95));
  }
  const door = archSlab(0.42, 0.3, 0.04, PAL.walnut);
  door.position.set(0, street + 0.13, -1.05);
  g.add(door);
  // Laundry line.
  g.add(box(1.2, 0.01, 0.01, PAL.cream, -0.8, street + 1.2, -0.95));
  for (let i = 0; i < 4; i++) g.add(box(0.14, 0.18, 0.01, [PAL.cream, 0xc9d6d8, 0xe8c9b8, PAL.parchment][i], -1.25 + i * 0.3, street + 1.1, -0.94));
  return { group: g, radius: 5.8, target: new THREE.Vector3(0, 0.9, 0) };
}

// Maradona mural: tenement facade, Juliet balconies, scarves, shrine alcove.
function maradona(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(3.8, 3.0));
  g.add(box(3.3, 0.03, 2.5, 0x9a8a76, 0, FLOOR + 0.015, 0));
  // Tenement facade.
  g.add(box(2.8, 2.3, 0.18, 0xc98d62, 0, FLOOR + 1.15, -0.7));
  g.add(box(0.18, 2.3, 1.4, 0xbd8159, -1.4, FLOOR + 1.15, -0.05));
  // Windows and Juliet balconies.
  for (const [x, y] of [[-0.95, 1.75], [0.95, 1.75], [-0.95, 1.05], [0.95, 1.05]] as const) {
    if (x > 0 && y < 1.5) continue; // shrine takes this spot
    g.add(box(0.34, 0.56, 0.03, 0x3f5a4c, x, FLOOR + y, -0.6));
    g.add(box(0.44, 0.03, 0.14, PAL.driftwood, x, FLOOR + y - 0.28, -0.54));
    for (let i = 0; i < 5; i++) g.add(box(0.014, 0.14, 0.014, 0x2b2724, x - 0.18 + i * 0.09, FLOOR + y - 0.2, -0.48));
    g.add(box(0.42, 0.02, 0.02, 0x2b2724, x, FLOOR + y - 0.13, -0.48));
  }
  // Shrine alcove, warm lit, with painted portrait hint.
  const alcove = archSlab(0.62, 0.3, 0.06, 0x3a2416);
  alcove.position.set(0.95, FLOOR + 0.62, -0.6);
  g.add(alcove);
  const portrait = archSlab(0.5, 0.24, 0.02, 0x2b5f9e);
  portrait.position.set(0.95, FLOOR + 0.62, -0.56);
  g.add(portrait);
  g.add(sphere(0.09, 0xd9a57c, 0.95, FLOOR + 0.86, -0.54));
  g.add(box(0.2, 0.2, 0.02, 0x6fb3d9, 0.95, FLOOR + 0.7, -0.54));
  const shrine = new THREE.PointLight(0xffae52, 2.4, 2, 1.4);
  shrine.position.set(0.95, FLOOR + 0.9, -0.3);
  g.add(shrine);
  for (const dx of [-0.22, 0.22]) {
    g.add(cyl(0.025, 0.03, 0.1, 0xfff1d0, 0.95 + dx, FLOOR + 0.66, -0.48, 8, { emissive: 0xffc070, ei: 1.2 }));
  }
  // Street altar shelf with flowers.
  g.add(box(0.8, 0.06, 0.22, PAL.walnut, 0.95, FLOOR + 0.5, -0.46));
  for (const dx of [-0.25, 0, 0.25]) g.add(sphere(0.05, dx === 0 ? 0xd94b4b : 0xf0d060, 0.95 + dx, FLOOR + 0.57, -0.44));

  // Hanging string of scarves and banners across the lane.
  const scarfColors = [0x6fb3d9, PAL.cream, 0x2b5f9e, 0x6fb3d9, PAL.cream];
  for (let i = 0; i < 5; i++) {
    const x = -1.0 + i * 0.5;
    const sag = Math.sin((i / 4) * Math.PI) * 0.12;
    g.add(box(0.16, 0.34, 0.015, scarfColors[i], x, FLOOR + 2.0 - sag, -0.2));
  }
  g.add(box(2.6, 0.012, 0.012, PAL.walnut, 0, FLOOR + 2.2, -0.2));
  // Football on the lane.
  const ball = sphere(0.09, PAL.cream, -0.6, FLOOR + 0.11, 0.6);
  g.add(ball);
  g.add(sphere(0.035, 0x2b2724, -0.6, FLOOR + 0.17, 0.66));
  return { group: g, radius: 5.4, target: new THREE.Vector3(0, 1.1, 0) };
}

// Palazzo dello Spagnolo: double-arched winged staircase.
function sanita(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.0, 3.2));
  g.add(box(3.5, 0.03, 2.7, 0xb9a488, 0, FLOOR + 0.015, 0));
  // Courtyard walls.
  g.add(box(3.5, 2.1, 0.14, 0xdcb27e, 0, FLOOR + 1.05, -1.3));
  g.add(box(0.14, 2.1, 2.6, 0xd2a674, -1.7, FLOOR + 1.05, 0));

  const flight = (x0: number, dir: number, y0: number, steps: number, z: number) => {
    for (let i = 0; i < steps; i++) {
      g.add(box(0.2, 0.09, 0.5, i % 2 ? PAL.driftwood : 0xcdb691, x0 + dir * i * 0.18, y0 + i * 0.09 + 0.045, z));
    }
  };
  // Ground flight rising to central landing.
  flight(-1.45, 1, FLOOR + 0.03, 6, 0.55);
  // Landing.
  g.add(box(0.7, 0.1, 0.6, PAL.oak, 0, FLOOR + 0.62, 0.55));
  // Upper flights splitting left and right (wings).
  for (let i = 0; i < 6; i++) {
    g.add(box(0.2, 0.09, 0.46, i % 2 ? PAL.driftwood : 0xcdb691, -0.25 - i * 0.18, FLOOR + 0.67 + i * 0.09 + 0.045, -0.05));
    g.add(box(0.2, 0.09, 0.46, i % 2 ? PAL.driftwood : 0xcdb691, 0.25 + i * 0.18, FLOOR + 0.67 + i * 0.09 + 0.045, -0.05));
  }
  // Upper galleries.
  g.add(box(0.8, 0.08, 0.6, PAL.oak, -1.35, FLOOR + 1.22, -0.05));
  g.add(box(0.8, 0.08, 0.6, PAL.oak, 1.35, FLOOR + 1.22, -0.05));

  // Double arches on the back wall, two levels.
  for (const y of [0.05, 1.25]) {
    for (const x of [-0.75, 0.75]) {
      const a = archRing(0.5, 0.05, PAL.cream);
      a.position.set(x, FLOOR + y + 0.55, -1.21);
      g.add(a);
      for (const dx of [-0.5, 0.5]) g.add(box(0.08, 0.55, 0.05, PAL.cream, x + dx, FLOOR + y + 0.28, -1.21));
    }
    g.add(box(0.12, 0.7, 0.06, PAL.cream, 0, FLOOR + y + 0.35, -1.21));
  }
  // Balustrades.
  for (let i = 0; i < 6; i++) {
    g.add(cyl(0.018, 0.022, 0.16, PAL.cream, -1.45 + i * 0.18, FLOOR + 0.12 + i * 0.09 + 0.16, 0.82, 6));
  }
  g.add(box(1.2, 0.03, 0.03, PAL.cream, -1.0, FLOOR + 0.62, 0.82)).rotation.z = 0.45;

  // Lanterns in the courtyard.
  for (const [x, z] of [[-0.6, -0.9], [0.6, -0.9]] as const) {
    const l = lantern(1.3);
    l.position.set(x, FLOOR + 1.0, z);
    g.add(l);
  }
  g.add(cyl(0.01, 0.01, 0.3, PAL.walnut, -0.6, FLOOR + 1.22, -0.9, 6));
  const warm = new THREE.PointLight(0xffae52, 3.0, 4, 1.4);
  warm.position.set(0, FLOOR + 1.2, -0.4);
  g.add(warm);
  return { group: g, radius: 5.6, target: new THREE.Vector3(0, 1.0, 0) };
}

// Vesuvius: stepped topographic cone sliced to reveal magma core.
function vesuvius(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.2, 3.4));
  const layers = 9;
  const slice = Math.PI * 1.55; // leave a wedge open
  for (let i = 0; i < layers; i++) {
    const rb = 1.75 - i * 0.14;
    const rt = 1.75 - (i + 1) * 0.14;
    const h = 0.13;
    const c = i < 3 ? 0x8a7a52 : i < 6 ? 0x9a7b52 : 0x7a5a40;
    const ring = mesh(new THREE.CylinderGeometry(rt, rb, h, 40, 1, false, Math.PI * 0.25, slice), mat(i % 2 ? c : PAL.oak, { flat: false }), 0, FLOOR + h / 2 + i * h, 0);
    g.add(ring);
  }
  // Cut faces of the slice, warm wood tone.
  // Magma core visible in the opening.
  const core = mesh(new THREE.ConeGeometry(0.42, 0.9, 16), mat(0xff7a2a, { emissive: 0xff5a12, ei: 1.6, rough: 0.4 }), 0, FLOOR + 0.5, 0);
  g.add(core);
  const magma = new THREE.PointLight(0xff8a32, 3.0, 3, 1.4);
  magma.position.set(0.2, FLOOR + 0.7, 0.2);
  g.add(magma);
  // Crater rim.
  const rim = mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 32, slice), mat(0x6e4b32), 0, FLOOR + layers * 0.13, 0);
  rim.rotation.x = Math.PI / 2;
  rim.rotation.z = Math.PI * 0.25;
  g.add(rim);
  // Crater floor.
  g.add(cyl(0.46, 0.5, 0.04, 0x4a3326, 0, FLOOR + layers * 0.13 - 0.08, 0, 24));
  g.add(cyl(0.2, 0.24, 0.03, 0xff7a2a, 0, FLOOR + layers * 0.13 - 0.05, 0, 16, { emissive: 0xff5a12, ei: 1.4 }));
  // Somma ridge hint.
  const somma = mesh(new THREE.CylinderGeometry(1.9, 2.0, 0.18, 30, 1, false, Math.PI * 1.05, Math.PI * 0.6), mat(PAL.driftwood), -0.1, FLOOR + 0.09, -0.1);
  g.add(somma);
  return {
    group: g,
    radius: 5.6,
    target: new THREE.Vector3(0, 0.8, 0),
    update: (t) => {
      magma.intensity = 2.8 + Math.sin(t * 3.0) * 0.5;
    },
  };
}

// Pompeii: temple columns, forum podium, atrium with impluvium, Vesuvius behind.
function pompeii(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.4, 3.4));
  g.add(box(3.9, 0.03, 2.9, 0xc7b08c, 0, FLOOR + 0.015, 0));
  // Vesuvius silhouette behind.
  const ves = mesh(new THREE.ConeGeometry(0.9, 0.7, 24), mat(0x8d7a66, { flat: true }), 0.9, FLOOR + 0.35, -1.45);
  g.add(ves);
  g.add(mesh(new THREE.ConeGeometry(0.45, 0.4, 18), mat(0x7d6a58, { flat: true }), 0.1, FLOOR + 0.2, -1.5));

  // Temple podium with steps.
  for (let i = 0; i < 3; i++) g.add(box(1.5 - i * 0.0, 0.07, 0.18, PAL.driftwood, -1.0, FLOOR + 0.035 + i * 0.07, 0.25 - i * 0.0 + 0.36 - i * 0.16));
  g.add(box(1.5, 0.22, 1.1, PAL.driftwood, -1.0, FLOOR + 0.11, -0.25));
  for (const x of [-1.55, -1.18, -0.82, -0.45]) {
    g.add(column(0.95, 0.07, PAL.parchment, x, FLOOR + 0.22, 0.12));
  }
  for (const x of [-1.55, -0.45]) g.add(column(0.95, 0.07, PAL.parchment, x, FLOOR + 0.22, -0.6));
  g.add(box(1.45, 0.12, 1.0, PAL.parchment, -1.0, FLOOR + 1.24, -0.24));
  const ped = new THREE.Shape();
  ped.moveTo(-0.75, 0);
  ped.lineTo(0.75, 0);
  ped.lineTo(0, 0.32);
  ped.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(ped, { depth: 0.1, bevelEnabled: false });
  const pedMesh = mesh(pedGeo, mat(PAL.parchment), -1.0, FLOOR + 1.3, 0.2);
  g.add(pedMesh);

  // Roman atrium, cutaway walls, impluvium pool.
  const ax = 1.0;
  g.add(box(1.6, 0.03, 1.5, 0xd8c4a0, ax, FLOOR + 0.03, 0.35));
  g.add(box(1.6, 0.7, 0.08, 0xc4633e, ax, FLOOR + 0.38, -0.4));
  g.add(box(0.08, 0.7, 1.5, 0xd8b27a, ax - 0.8, FLOOR + 0.38, 0.35));
  g.add(box(0.08, 0.45, 1.5, 0xd8b27a, ax + 0.8, FLOOR + 0.25, 0.35));
  // Fresco bands.
  g.add(box(1.5, 0.18, 0.02, 0x8e3b2a, ax, FLOOR + 0.2, -0.35));
  g.add(box(1.5, 0.1, 0.02, 0x2f2a26, ax, FLOOR + 0.55, -0.35));
  // Impluvium.
  g.add(box(0.7, 0.05, 0.55, PAL.driftwood, ax, FLOOR + 0.05, 0.35));
  g.add(box(0.58, 0.02, 0.43, PAL.teal, ax, FLOOR + 0.075, 0.35, { rough: 0.15 }));
  // Compluvium posts.
  for (const [dx, dz] of [[-0.4, -0.32], [0.4, -0.32], [-0.4, 0.32], [0.4, 0.32]] as const) {
    g.add(column(0.6, 0.035, PAL.parchment, ax + dx, FLOOR + 0.05, 0.35 + dz));
  }
  const warm = new THREE.PointLight(0xffae52, 1.8, 3.5, 1.5);
  warm.position.set(ax, FLOOR + 1.0, 0.4);
  g.add(warm);
  return { group: g, radius: 5.9, target: new THREE.Vector3(0, 0.7, 0) };
}

// Molo Beverello: pier, water, station canopy, hydrofoil.
function beverello(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.4, 3.4));
  g.add(water(4.1, 3.1, 0, 0));
  // Pier.
  g.add(box(1.3, 0.16, 2.9, PAL.stone, -0.9, FLOOR + 0.1, 0));
  for (let i = 0; i < 7; i++) g.add(box(1.3, 0.005, 0.015, 0xa8957a, -0.9, FLOOR + 0.185, -1.3 + i * 0.42));
  // Station canopy.
  for (const z of [-0.9, 0, 0.9]) {
    g.add(cyl(0.035, 0.035, 0.7, PAL.teal, -1.35, FLOOR + 0.53, z, 8));
    g.add(cyl(0.035, 0.035, 0.7, PAL.teal, -0.45, FLOOR + 0.53, z, 8));
  }
  const roof = box(1.15, 0.05, 2.3, PAL.driftwood, -0.9, FLOOR + 0.9, 0);
  g.add(roof);
  g.add(box(1.2, 0.08, 0.06, PAL.copper, -0.9, FLOOR + 0.86, 1.15, { metal: 0.5 }));
  // Benches and bollards.
  g.add(box(0.5, 0.05, 0.16, PAL.oak, -0.9, FLOOR + 0.32, -0.4));
  for (const z of [-1.2, 1.2]) g.add(cyl(0.05, 0.06, 0.14, 0x2e3a3a, -0.35, FLOOR + 0.25, z, 10));

  // Hydrofoil, white and teal, docked alongside.
  const boatG = new THREE.Group();
  const hull = box(0.7, 0.22, 2.1, 0xf7f4ee, 0, 0.12, 0, { rough: 0.4 });
  boatG.add(hull);
  const bow = mesh(new THREE.ConeGeometry(0.35, 0.6, 4), mat(0xf7f4ee, { rough: 0.4 }), 0, 0.12, 1.3);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.y = 0.6;
  boatG.add(bow);
  boatG.add(box(0.72, 0.06, 2.1, PAL.teal, 0, 0.2, 0, { rough: 0.4 }));
  boatG.add(box(0.56, 0.26, 1.4, 0xf7f4ee, 0, 0.36, -0.15, { rough: 0.4 }));
  for (const x of [-0.285, 0.285]) {
    for (let i = 0; i < 5; i++) boatG.add(box(0.01, 0.1, 0.16, 0x2d4a55, x, 0.38, -0.7 + i * 0.27, { rough: 0.2 }));
  }
  boatG.add(box(0.4, 0.16, 0.4, 0xd6eeef, 0, 0.56, 0.25, { rough: 0.2 }));
  boatG.add(box(0.1, 0.18, 0.1, PAL.copper, 0, 0.66, -0.6, { metal: 0.5 }));
  // Foils.
  for (const z of [-0.6, 0.7]) boatG.add(box(0.9, 0.02, 0.08, 0xb8c2c4, 0, -0.04, z, { metal: 0.6 }));
  boatG.position.set(0.85, FLOOR + 0.04, 0);
  g.add(boatG);
  return { group: g, radius: 5.9, target: new THREE.Vector3(0, 0.6, 0) };
}

// Corricella: pastel cliffside houses, Terra Murata wall, boats.
function corricella(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.4, 3.4));
  g.add(water(4.1, 1.3, 0, 1.0));
  // Quay.
  g.add(box(4.0, 0.12, 0.3, PAL.stone, 0, FLOOR + 0.08, 0.35));
  // Cliff terraces.
  g.add(box(4.0, 0.4, 1.0, 0xc2a27e, 0, FLOOR + 0.2, -0.3));
  g.add(box(4.0, 0.8, 0.8, 0xb39270, 0, FLOOR + 0.4, -0.95));

  const pastels = [0xf2c9a0, 0xf4b8a8, 0xf6d98a, 0xf7e3c0, 0xe9b48c, 0xf3c6b4, 0xf8deb0];
  const houses: [number, number, number, number, number][] = [
    [-1.5, 0.55, 0.55, -0.25, 0],
    [-0.9, 0.7, 0.5, -0.25, 1],
    [-0.35, 0.5, 0.55, -0.25, 2],
    [0.25, 0.75, 0.5, -0.25, 3],
    [0.85, 0.6, 0.55, -0.25, 4],
    [1.45, 0.68, 0.5, -0.25, 5],
    [-1.2, 0.6, 0.5, -0.9, 6],
    [-0.55, 0.55, 0.5, -0.9, 0],
    [0.1, 0.65, 0.5, -0.9, 1],
    [0.75, 0.5, 0.5, -0.9, 2],
    [1.35, 0.58, 0.5, -0.9, 3],
  ];
  for (const [x, h, w, z, ci] of houses) {
    const base = z < -0.6 ? FLOOR + 0.8 : FLOOR + 0.4;
    g.add(box(w, h, 0.5, pastels[ci], x, base + h / 2, z));
    // Arched loggia door.
    const a = archSlab(0.16, 0.12, 0.02, 0x4a6a70);
    a.position.set(x, base + 0.01, z + 0.255);
    g.add(a);
    g.add(box(w + 0.04, 0.04, 0.54, PAL.terracotta, x, base + h + 0.02, z));
    // Tiny window.
    g.add(box(0.1, 0.12, 0.02, 0x4a6a70, x + w * 0.25, base + h * 0.65, z + 0.255));
  }
  // Terra Murata fortress wall above.
  g.add(box(3.6, 0.42, 0.16, 0xc9b08c, 0, FLOOR + 1.02, -1.38));
  crenels(g, -1.7, 1.7, -1.38, FLOOR + 1.3, 0xc9b08c);
  g.add(box(0.5, 0.7, 0.4, 0xd2bb98, 1.3, FLOOR + 1.15, -1.3));

  // Moored wooden boats.
  const b1 = boat(0x3b7a80);
  b1.position.set(-1.0, FLOOR + 0.04, 1.0);
  g.add(b1);
  const b2 = boat(PAL.terracotta);
  b2.position.set(0.1, FLOOR + 0.04, 1.2);
  b2.rotation.y = 0.3;
  g.add(b2);
  const b3 = boat(PAL.cream);
  b3.position.set(1.1, FLOOR + 0.04, 0.95);
  b3.rotation.y = -0.2;
  g.add(b3);
  return { group: g, radius: 5.9, target: new THREE.Vector3(0, 0.7, 0) };
}


function galleriaUmberto(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.4, 3.6));
  // Octagonal mosaic arcade floor
  g.add(cyl(1.45, 1.45, 0.04, 0xf2e7d3, 0, FLOOR + 0.02, 0, 8));
  g.add(cyl(0.95, 0.95, 0.05, PAL.terracotta, 0, FLOOR + 0.028, 0, 8));
  g.add(cyl(0.45, 0.45, 0.056, PAL.teal, 0, FLOOR + 0.032, 0, 8));
  // Four grand arched gallery wings
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const wing = archWall(1.7, 1.25, 0.22, 0.92, 0.72, PAL.plaster);
    wing.rotation.y = rot;
    wing.position.set(Math.sin(rot) * 1.12, FLOOR, Math.cos(rot) * 1.12);
    g.add(wing);
  }
  // Ribbed iron-and-glass octagonal dome
  const domeGlass = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xdff0f2, roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.45 }),
  );
  domeGlass.position.set(0, FLOOR + 1.22, 0);
  g.add(domeGlass);
  for (let i = 0; i < 8; i++) {
    const rib = archRing(1.14, 0.028, PAL.dark, 0, FLOOR + 1.22, 0);
    rib.rotation.y = (i / 8) * Math.PI;
    g.add(rib);
  }
  g.add(cyl(0.18, 0.24, 0.22, PAL.copper, 0, FLOOR + 2.38, 0, 12, { metal: 0.6 }));
  return { group: g, radius: 5.8, target: new THREE.Vector3(0, 1.05, 0) };
}

function madreMuseum(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.2, 3.3));
  // Quiet stone palazzo courtyard
  g.add(box(3.6, 0.04, 2.7, 0xd8cbb6, 0, FLOOR + 0.02, 0));
  // Restored 19th-century yellow-ochre palazzo arches
  const back = archWall(3.6, 1.65, 0.18, 1.0, 0.85, 0xe3c284);
  back.position.set(0, FLOOR, -1.28);
  g.add(back);
  const side = archWall(2.6, 1.65, 0.18, 0.85, 0.8, 0xddb978);
  side.rotation.y = Math.PI / 2;
  side.position.set(-1.72, FLOOR, 0);
  g.add(side);
  // Bold contemporary geometric courtyard sculpture
  g.add(box(0.52, 0.52, 0.52, PAL.terracotta, 0.2, FLOOR + 0.28, 0.15, { rough: 0.35 }));
  g.add(cyl(0.24, 0.24, 0.72, PAL.teal, -0.55, FLOOR + 0.38, 0.35, 16, { rough: 0.35 }));
  // Rooftop terrace cornice & iconic red-copper NAPOLI sign blocks
  g.add(box(3.7, 0.08, 0.34, PAL.stone, 0, FLOOR + 1.69, -1.28));
  for (let i = 0; i < 6; i++) {
    g.add(box(0.24, 0.34, 0.08, 0xc84b31, -0.95 + i * 0.38, FLOOR + 1.9, -1.24, { rough: 0.35 }));
  }
  return { group: g, radius: 5.5, target: new THREE.Vector3(0, 0.95, 0) };
}

const PIZZA = new Set(["michele", "sorbillo", "kalo", "starita", "concettina", "avpn"]);
const CAFE = new Set(["mexico", "sansone", "diaz", "venti", "professore", "attanasio", "poppella", "esterina", "con_mollica"]);
const TRATTORIA = new Set(["mattonella", "tandem", "damaria", "carmela", "caracale"]);

export function buildDiorama(spotId: string, cat: Cat): Diorama {
  let d: Diorama;
  switch (spotId) {
    case "ovo": d = ovo(); break;
    case "elmo": d = elmo(); break;
    case "plebiscito": d = plebiscito(); break;
    case "sansevero": d = sansevero(); break;
    case "sotterranea": d = sotterranea(); break;
    case "maradona": d = maradona(); break;
    case "sanita": d = sanita(); break;
    case "vesuvius": d = vesuvius(); break;
    case "pompeii": d = pompeii(); break;
    case "molo_beverello": d = beverello(); break;
    case "corricella": d = corricella(); break;
    case "lego": d = legoStore(); break;
    case "galleria_umberto": d = galleriaUmberto(); break;
    case "madre": d = madreMuseum(); break;
    default:
      if (PIZZA.has(spotId) || cat === "Pizza") d = pizzeria(spotId);
      else if (cat === "Gelato") d = gelateria(spotId);
      else if (cat === "Markets") d = marketStall(spotId);
      else if (cat === "Wine") d = enoteca(spotId);
      else if (cat === "Spas") d = thermalSpa(spotId);
      else if (cat === "Viewpoints") d = belvedere(spotId);
      else if (TRATTORIA.has(spotId)) d = trattoria(spotId);
      else if (CAFE.has(spotId) || cat === "Coffee" || cat === "Eats") d = cafe(spotId);
      else d = trattoria(spotId);
  }
  ownMaterials(d.group);
  return d;
}
