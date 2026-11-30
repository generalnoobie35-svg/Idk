import * as THREE from 'three';
import { buildWorld, makeEnemy, type WorldObjects } from './world';
import { audio } from './audio';
import type { GameSnapshot, InventoryItem, Mode } from './types';

type Callbacks = { update:(s:GameSnapshot)=>void; event:(s:string)=>void; finish:(win:boolean)=>void };
export class GameEngine {
  renderer!: THREE.WebGLRenderer; scene=new THREE.Scene(); camera=new THREE.PerspectiveCamera(72,1,.1,180);
  world!:WorldObjects; player=new THREE.Vector3(0,0,24); yaw=Math.PI; pitch=0; velocity=new THREE.Vector3();
  keys=new Set<string>(); pointer=false; touchMove={x:0,y:0}; lookTouch?:number; moveTouch?:number;
  mode:Mode='last'; running=false; paused=false; hp=100; crowns=0; active=0; melee='Combat Knife';
  inventory:InventoryItem[]=[{kind:'AKM',ammo:30,reserve:120},{kind:'Glock 17',ammo:17,reserve:68},{kind:'MP5',ammo:30,reserve:90},{kind:'Bandages',ammo:0,reserve:0,count:3},{kind:'Remington 870',ammo:6,reserve:30}];
  objective=0; enemies:THREE.Group[]=[]; last=0; fireCooldown=0; reloadTimer=0; message=''; vehicle=false; carSpeed=0; callbacks!:Callbacks;
  raycaster=new THREE.Raycaster(); clock=new THREE.Clock(); private raf=0; private muzzle?:THREE.Mesh;
  constructor(private canvas:HTMLCanvasElement, callbacks:Callbacks) { this.callbacks=callbacks; }
  start(mode:Mode) {
    this.mode=mode; this.running=true; this.paused=false; this.hp=100; this.objective=0; this.player.set(0,0,24); this.yaw=Math.PI; this.pitch=0; this.vehicle=false;
    this.scene.clear(); this.world=buildWorld(this.scene); this.enemies=[];
    const count=mode==='last'?9:5;
    for(let i=0;i<count;i++){const a=i/count*Math.PI*2,r=mode==='last'?20:28; const e=makeEnemy(Math.cos(a)*r,Math.sin(a)*r-5); this.enemies.push(e); this.scene.add(e);}
    this.camera.position.set(this.player.x,1.7,this.player.z); this.camera.rotation.order='YXZ';
    this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,antialias:false,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25)); this.renderer.setSize(window.innerWidth,window.innerHeight,false);
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.clock.start(); this.last=performance.now(); this.loop();
  }
  resize(){if(!this.renderer)return; this.camera.aspect=window.innerWidth/window.innerHeight; this.camera.updateProjectionMatrix(); this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25)); this.renderer.setSize(window.innerWidth,window.innerHeight,false);}
  setPaused(v:boolean){this.paused=v; if(!v)this.last=performance.now(); this.emit();}
  look(dx:number,dy:number){this.yaw-=dx*.0022; this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-dy*.0022));}
  select(i:number){if(i>=0&&i<5)this.active=i; this.emit();}
  shoot(){
    if(!this.running||this.paused||this.vehicle||this.reloadTimer>0||this.fireCooldown>0)return;
    const item=this.inventory[this.active]; if(!item||item.kind==='Bandages')return;
    if(item.ammo<=0){this.reload();return;}
    item.ammo--; this.fireCooldown=.16; audio.shot();
    this.raycaster.setFromCamera(new THREE.Vector2(0,0),this.camera);
    const hits=this.raycaster.intersectObjects(this.enemies,true);
    if(hits.length){let o:THREE.Object3D|null=hits[0].object;while(o&&!this.enemies.includes(o as THREE.Group))o=o.parent;
      if(o){o.userData.hp-=38;audio.hit();if(o.userData.hp<=0)this.eliminate(o as THREE.Group);}
    }
    this.emit();
  }
  reload(){const item=this.inventory[this.active];if(!item||item.kind==='Bandages'||this.reloadTimer>0||item.ammo===30)return;this.reloadTimer=1.15;audio.reload();}
  useBandage(){const item=this.inventory[this.active];if(item?.kind==='Bandages'&&(item.count||0)>0&&this.hp<100){item.count!--;this.hp=Math.min(100,this.hp+35);audio.hit();this.emit();}}
  throwWeapon(){const item=this.inventory[this.active];if(!item)return;this.callbacks.event(`${item.kind} thrown`);this.inventory[this.active]={kind:'Bandages',ammo:0,reserve:0,count:0};audio.tone(170,.15,'triangle');this.emit();}
  interact(){
    const near=this.world.crates.find(c=>c.position.distanceTo(this.player)<3.2);
    if(near){const kinds=['AKM','M4A1','MP5','Glock 17','Remington 870','Bandages'] as const;const kind=kinds[Math.floor(Math.random()*kinds.length)];this.inventory[this.active]=kind==='Bandages'?{kind,ammo:0,reserve:0,count:4}:{kind,ammo:30,reserve:90};this.callbacks.event(`Looted ${kind}`);this.emit();return;}
    if(this.world.car.position.distanceTo(this.player)<4){this.vehicle=!this.vehicle;this.carSpeed=0;this.callbacks.event(this.vehicle?'Vehicle entered':'Vehicle exited');}
    if(this.mode==='heist'&&this.world.vault.position.distanceTo(this.player)<10){this.objective=Math.min(100,this.objective+10);this.callbacks.event(`Vault progress ${this.objective}%`);if(this.objective===100)this.callbacks.event('Vault open — reach the getaway vehicle!');this.emit();}
  }
  finish(){const e=this.enemies.find(v=>v.position.distanceTo(this.player)<2.7);if(e){this.eliminate(e);this.callbacks.event('Finisher executed');}}
  private eliminate(e:THREE.Group){this.scene.remove(e);this.enemies=this.enemies.filter(v=>v!==e);this.crowns+=this.mode==='last'?0:0;this.emit();if(this.enemies.length===0){if(this.mode==='last'){this.crowns++;this.callbacks.finish(true);}else if(this.objective>=100){this.crowns+=500;this.callbacks.finish(true);}}}
  private update(dt:number){
    this.fireCooldown=Math.max(0,this.fireCooldown-dt);
    if(this.reloadTimer>0){this.reloadTimer-=dt;if(this.reloadTimer<=0){const item=this.inventory[this.active];if(item&&item.kind!=='Bandages'){const n=Math.min(30-item.ammo,item.reserve);item.ammo+=n;item.reserve-=n;}}}
    if(this.paused)return;
    const forward=new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw)), right=new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const move=new THREE.Vector3();
    if(this.keys.has('KeyW'))move.add(forward);if(this.keys.has('KeyS'))move.sub(forward);
    if(this.keys.has('KeyD'))move.add(right);if(this.keys.has('KeyA'))move.sub(right);
    move.x+=this.touchMove.x;move.z+=this.touchMove.y;
    if(move.lengthSq()>0)move.normalize();
    const speed=this.keys.has('ShiftLeft')?8.2:5.2;
    if(this.vehicle){this.carSpeed+=((move.z<0?1:move.z>0?-1:0)*7-speed*0)*dt;this.carSpeed*=.985;this.world.car.position.add(forward.clone().multiplyScalar(this.carSpeed*dt));this.world.car.rotation.y=this.yaw;this.player.copy(this.world.car.position);this.camera.position.set(this.player.x,3.2,this.player.z+6);this.camera.lookAt(this.player.x,1,this.player.z);}
    else {this.player.addScaledVector(move,speed*dt);this.player.x=THREE.MathUtils.clamp(this.player.x,-68,68);this.player.z=THREE.MathUtils.clamp(this.player.z,-68,68);this.camera.position.set(this.player.x,1.7,this.player.z);this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');}
    // Simple bot pursuit and close-range pressure.
    for(const e of this.enemies){const d=e.position.distanceTo(this.player);if(d>2.2){const dir=this.player.clone().sub(e.position);dir.y=0;dir.normalize();e.position.addScaledVector(dir,e.userData.speed*dt);}else{e.userData.fireTimer-=dt;if(e.userData.fireTimer<=0){this.hp=Math.max(0,this.hp-4);e.userData.fireTimer=1.4;this.emit();if(this.hp<=0)this.callbacks.finish(false);}}}
    if(Math.random()<dt*.8&&move.lengthSq()>0)audio.step();
  }
  private emit(){const item=this.inventory[this.active];this.callbacks.update({hp:this.hp,crowns:this.crowns,alive:this.enemies.length+1,ammo:item?.ammo||0,reserve:item?.reserve||0,active:this.active,inventory:[...this.inventory],melee:this.melee,objective:this.objective,message:this.message,mode:this.mode,paused:this.paused,vehicle:this.vehicle});}
  private loop=()=>{if(!this.running)return;this.raf=requestAnimationFrame(this.loop);const now=performance.now(),dt=Math.min(.04,(now-this.last)/1000);this.last=now;this.update(dt);this.renderer.render(this.scene,this.camera);};
  stop(){this.running=false;cancelAnimationFrame(this.raf);this.keys.clear();this.renderer?.dispose();}
}
