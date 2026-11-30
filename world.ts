import * as THREE from 'three';

const mat = (color: number, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const coneGeo = new THREE.ConeGeometry(1, 1, 5);
const cylGeo = new THREE.CylinderGeometry(.5, .5, 1, 7);

function mesh(geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, sx=1, sy=1, sz=1) {
  const m = new THREE.Mesh(geo, material); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow = false; m.receiveShadow = true; return m;
}
export type WorldObjects = { crates: THREE.Object3D[]; enemies: THREE.Group[]; trees: THREE.InstancedMesh[]; vault: THREE.Object3D; car: THREE.Group };

export function buildWorld(scene: THREE.Scene): WorldObjects {
  scene.background = new THREE.Color(0x9aa9a5);
  scene.fog = new THREE.Fog(0x9aa9a5, 38, 125);
  scene.add(new THREE.HemisphereLight(0xc9d8e0, 0x4d5545, 2.0));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(-25,45,20); scene.add(sun);

  const ground = mesh(new THREE.PlaneGeometry(180,180,1,1), mat(0x777765), 0,-.12,0);
  ground.rotation.x = -Math.PI/2; scene.add(ground);

  const road = mesh(new THREE.PlaneGeometry(13,130), mat(0x55534d), 0,-.08,0);
  road.rotation.x = -Math.PI/2; scene.add(road);
  const road2 = mesh(new THREE.PlaneGeometry(100,10), mat(0x55534d), 8,-.075,-24);
  road2.rotation.x = -Math.PI/2; scene.add(road2);

  // Instanced pine forest: two shared meshes keep the draw-call count low.
  const pineMat = mat(0x244638), trunkMat = mat(0x594532);
  const count = 115, pine = new THREE.InstancedMesh(coneGeo, pineMat, count), trunks = new THREE.InstancedMesh(cylGeo, trunkMat, count);
  const dummy = new THREE.Object3D();
  for (let i=0;i<count;i++) {
    const angle = Math.random()*Math.PI*2, radius = 30 + Math.random()*48;
    const x = Math.cos(angle)*radius, z = Math.sin(angle)*radius;
    const h = 2.8 + Math.random()*3.5;
    dummy.position.set(x,h*.55,z); dummy.scale.set(1.4,h,1.4); dummy.rotation.y = Math.random()*6.28; dummy.updateMatrix(); pine.setMatrixAt(i,dummy.matrix);
    dummy.position.set(x,.65,z); dummy.scale.set(.42,1.3,.42); dummy.updateMatrix(); trunks.setMatrixAt(i,dummy.matrix);
  }
  pine.instanceMatrix.needsUpdate = true; trunks.instanceMatrix.needsUpdate = true; scene.add(pine,trunks);

  // Compact plaster buildings and red pitched-roof approximations.
  const wall = mat(0xb9ae91), roof = mat(0x713f35), dark = mat(0x343b3c);
  const building = (x:number,z:number,w:number,d:number,h:number) => {
    const b = new THREE.Group();
    b.add(mesh(boxGeo,wall,0,h/2,0,w,h,d));
    const r = mesh(new THREE.ConeGeometry(1,1,4),roof,0,h+.5,0,w*.78,1.35,d*.8); r.rotation.y=Math.PI/4; b.add(r);
    const door=mesh(boxGeo,dark,0,.9,d/2+.015,.8,1.8,.08); b.add(door);
    b.position.set(x,0,z); scene.add(b); return b;
  };
  building(-17,-18,11,9,5); building(19,-17,12,10,5.5); building(-22,17,10,8,4.7); building(24,18,12,9,5.2);
  // Watchtower
  const tower = new THREE.Group();
  tower.add(mesh(boxGeo,mat(0x77776b),0,4,0,4,8,4));
  tower.add(mesh(boxGeo,roof,0,8.5,0,5.2,1,5.2));
  tower.add(mesh(boxGeo,mat(0xd0b36e),0,7.7,2.06,1.15,1.15,.08));
  tower.position.set(0,0,-12); scene.add(tower);

  // Vault compound.
  const vault = new THREE.Group();
  vault.add(mesh(boxGeo,mat(0x888d88),0,2.2,0,12,4.4,10));
  vault.add(mesh(boxGeo,mat(0x343a3b),0,1.65,5.05,3.2,3.2,.25));
  vault.add(mesh(boxGeo,mat(0xe0a63c),-5,1.5,0,.25,3,10));
  vault.position.set(0,0,-39); scene.add(vault);

  // Low cover walls.
  const wallMat=mat(0x777b76);
  for (let i=0;i<18;i++) {
    const a=mesh(boxGeo,wallMat,-30+(i%6)*12,.65,9+Math.floor(i/6)*5,4,1.3,.8); scene.add(a);
  }
  // Loot crates.
  const crates: THREE.Object3D[]=[];
  for (const [x,z] of [[-8,4],[12,7],[-24,-8],[20,-30],[6,-46]] as number[][]) {
    const c=new THREE.Group(); c.add(mesh(boxGeo,mat(0x8b6038),0,.65,0,1.35,1.3,1.35));
    c.add(mesh(boxGeo,mat(0xd3a44c),0,.68,0,1.42,.15,1.42)); c.position.set(x,0,z); c.userData.kind='crate'; scene.add(c); crates.push(c);
  }
  // Simple Dacia-style getaway car.
  const car=new THREE.Group(), carBody=mat(0x66715c), glass=mat(0x273b42), tire=mat(0x202323);
  car.add(mesh(boxGeo,carBody,0,.85,0,2.2,.85,4));
  car.add(mesh(boxGeo,glass,0,1.55,-.25,1.8,.75,2));
  for (const x of [-1,1]) for (const z of [-1.25,1.25]) {
    const wheel=mesh(cylGeo,tire,x,.42,z,.65,.3,.65); wheel.rotation.z=Math.PI/2; car.add(wheel);
  }
  car.position.set(8,0,14); scene.add(car);

  return { crates, enemies: [], trees:[pine,trunks], vault, car };
}

export function makeEnemy(x:number,z:number): THREE.Group {
  const g=new THREE.Group(), uniform=mat(0x46534b), skin=mat(0xb88c70), dark=mat(0x252b2a);
  g.add(mesh(new THREE.CapsuleGeometry(.38,.85,3,5),uniform,0,1.05,0));
  g.add(mesh(new THREE.SphereGeometry(.27,7,5),skin,0,1.85,0));
  g.add(mesh(boxGeo,dark,0,1.95,-.22,.55,.18,.35));
  g.position.set(x,0,z); g.userData.hp=100; g.userData.speed=1.3+Math.random()*.5; g.userData.fireTimer=1+Math.random()*2;
  return g;
}
