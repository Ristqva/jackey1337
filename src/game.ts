import * as THREE from "three";
import { buildCreature, buildHero } from "./actors";
import { Sfx } from "./audio";
import { actionFromEvent } from "./input";
import { LOCATION } from "./locations";

type MobKind = "slime" | "runner" | "brute";

interface Mob {
  kind: MobKind | "boss";
  mesh: THREE.Group;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  damage: number;
  attackCd: number;
  hitFlash: number;
  alive: boolean;
  slamCd: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

const ARENA = 28;
const BOSS_EVERY = 12;

export class JackpotBrawl {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 220);
  private lastFrame = performance.now();
  private readonly sfx = new Sfx();
  private readonly keys = new Set<string>();
  private readonly player = new THREE.Group();
  private weapon: THREE.Object3D = new THREE.Group();
  private rightArm: THREE.Group = new THREE.Group();
  private slash: THREE.Mesh | null = null;
  private readonly mobs: Mob[] = [];
  private readonly particles: Particle[] = [];
  private readonly camTarget = new THREE.Vector3();
  private readonly hemi = new THREE.HemisphereLight(0xd7e4f0, 0x4a4034, 1.45);
  private readonly sun = new THREE.DirectionalLight(0xffe2b8, 2.8);
  private locationRoot: THREE.Group | null = null;
  private readonly obstacles: Array<{ x: number; z: number; r: number }> = [];
  private heroRig: THREE.Group | null = null;
  private walkPhase = 0;
  private yaw = 0;
  private pitch = 0.28;
  private hp = 100;
  private kills = 0;
  private combo = 1;
  private comboTimer = 0;
  private lastAttackAt = 0;
  private lastDashAt = 0;
  private dashTime = 0;
  private invuln = 0;
  private shake = 0;
  private spawnTimer = 0;
  private playing = false;
  private dead = false;
  private bossAlive = false;
  private attackSwing = 0;
  private playerVel = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.32;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.sun.position.set(16, 26, 9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 70;
    this.sun.shadow.camera.left = -36;
    this.sun.shadow.camera.right = 36;
    this.sun.shadow.camera.top = 36;
    this.sun.shadow.camera.bottom = -36;
    this.scene.add(this.hemi, this.sun);
    this.applyLocation();
    this.buildPlayer();
    this.bindUi();
    this.resize();
  }

  start(): void {
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => this.onKey(e, true));
    window.addEventListener("keyup", (e) => this.onKey(e, false));
    window.addEventListener("blur", () => this.keys.clear());
    window.addEventListener("mousemove", (e) => this.onMouse(e));
    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button === 0 && this.playing && !this.dead) this.tryAttack();
    });
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    this.loop();
  }

  private bindUi(): void {
    document.querySelector("#play")?.addEventListener("click", () => this.begin());
    document.querySelector("#retry")?.addEventListener("click", () => this.begin());
  }

  private begin(): void {
    this.sfx.unlock();
    this.resetRun();
    this.playing = true;
    this.dead = false;
    document.querySelector("#overlay")?.classList.add("hidden");
    document.querySelector("#dead")?.classList.add("hidden");
    void this.canvas.requestPointerLock();
  }

  private resetRun(): void {
    this.hp = 100;
    this.kills = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.lastAttackAt = 0;
    this.lastDashAt = 0;
    this.invuln = 0;
    this.bossAlive = false;
    this.player.position.set(0, 0, 0);
    this.playerVel.set(0, 0, 0);
    this.applyLocation();
    for (const mob of this.mobs) this.scene.remove(mob.mesh);
    this.mobs.length = 0;
    for (let i = 0; i < 5; i += 1) this.spawnMob(false, 7 + (i % 3));
    this.syncHud();
    document.querySelector("#boss-bar")?.classList.add("hidden");
  }

  private applyLocation(): void {
    const loc = LOCATION;
    if (this.locationRoot) {
      this.scene.remove(this.locationRoot);
      this.disposeGroup(this.locationRoot);
    }
    this.scene.background = new THREE.Color(loc.sky);
    this.scene.fog = new THREE.Fog(loc.fog, loc.fogNear, loc.fogFar);
    this.hemi.color.setHex(loc.hemiSky);
    this.hemi.groundColor.setHex(loc.hemiGround);
    this.sun.color.setHex(loc.sun);
    this.locationRoot = loc.build(ARENA);
    this.scene.add(this.locationRoot);
    this.obstacles.length = 0;
    this.locationRoot.traverse((obj) => {
      const block = obj.userData.block;
      if (typeof block === "number") {
        this.obstacles.push({ x: obj.position.x, z: obj.position.z, r: block });
      }
    });
    const label = document.querySelector("#location-name");
    if (label) label.textContent = loc.name;
  }

  private disposeGroup(group: THREE.Group): void {
    group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        mat.dispose();
      }
    });
  }

  private buildPlayer(): void {
    const hero = buildHero();
    this.weapon = hero.weapon;
    this.rightArm = hero.rightArm;
    this.heroRig = hero.group;
    this.player.add(hero.group);
    this.scene.add(this.player);
    this.slash = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.035, 6, 18, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({
        color: 0xe8d2a0,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      }),
    );
    this.slash.rotation.x = Math.PI / 2;
    this.slash.position.y = 1.2;
    this.player.add(this.slash);
  }

  private spawnMob(forceBoss = false, distOverride?: number): void {
    const boss = forceBoss || (!this.bossAlive && this.kills > 0 && this.kills % BOSS_EVERY === 0);
    if (boss && this.bossAlive) return;
    const kind: Mob["kind"] = boss
      ? "boss"
      : (["slime", "runner", "brute"] as const)[Math.floor(Math.random() * 3)];
    const mesh = buildCreature(kind);
    const angle = Math.random() * Math.PI * 2;
    const dist = distOverride ?? 6 + Math.random() * 8;
    mesh.position.set(
      this.player.position.x + Math.cos(angle) * dist,
      0,
      this.player.position.z + Math.sin(angle) * dist,
    );
    this.scene.add(mesh);

    const stats =
      kind === "boss"
        ? { hp: 160, speed: 4.8, radius: 1.5, damage: 14 }
        : kind === "brute"
          ? { hp: 28, speed: 3.6, radius: 0.85, damage: 10 }
          : kind === "runner"
            ? { hp: 12, speed: 7.6, radius: 0.5, damage: 7 }
            : { hp: 16, speed: 4.4, radius: 0.7, damage: 8 };

    this.mobs.push({
      kind,
      mesh,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed,
      radius: stats.radius,
      damage: stats.damage,
      attackCd: 0.4,
      hitFlash: 0,
      alive: true,
      slamCd: 2.2,
    });

    if (kind === "boss") {
      this.bossAlive = true;
      this.sfx.boss();
      this.showBanner("BOSS!");
      document.querySelector("#boss-bar")?.classList.remove("hidden");
    }
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    const action = actionFromEvent(e);
    if (action) {
      if (down) this.keys.add(action);
      else this.keys.delete(action);
    }
    if (down && action === " " && this.playing && !this.dead) {
      e.preventDefault();
      this.tryAttack();
    }
    if (down && action === "shift" && this.playing && !this.dead) this.tryDash();
    if (down && this.playing && !this.dead) {
      if (action === "q") this.yaw += 0.18;
      if (action === "e") this.yaw -= 0.18;
    }
  }

  private onMouse(e: MouseEvent): void {
    if (!this.playing || this.dead) return;
    const locked = document.pointerLockElement === this.canvas;
    if (!locked && e.buttons === 0) return;
    this.yaw -= e.movementX * 0.0024;
    this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * 0.0018, 0.08, 0.85);
  }

  private tryDash(): void {
    const now = performance.now();
    if (now - this.lastDashAt < 850) return;
    this.lastDashAt = now;
    this.dashTime = 0.16;
    this.invuln = Math.max(this.invuln, 0.18);
    this.sfx.dash();
    this.burst(this.player.position, 0xc4b49a, 10);
  }

  private tryAttack(): void {
    const now = performance.now();
    if (now - this.lastAttackAt < 160) return;
    this.lastAttackAt = now;
    this.attackSwing = 0.28;
    this.sfx.swing();
    this.aimAssist();
    const origin = this.player.position.clone();
    const facing = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let hitAny = false;
    for (const mob of this.mobs) {
      if (!mob.alive) continue;
      const to = mob.mesh.position.clone().sub(origin);
      to.y = 0;
      const dist = to.length();
      if (dist > 3.8 + mob.radius) continue;
      to.normalize();
      if (dist > 1.6 && to.dot(facing) < -0.2) continue;
      const crit = Math.random() < 0.18 + this.combo * 0.01;
      const dmg = Math.round((crit ? 22 : 14) * (1 + (this.combo - 1) * 0.08));
      this.hurtMob(mob, dmg, crit, facing);
      hitAny = true;
    }
    if (hitAny) {
      this.comboTimer = 1.4;
      this.combo = Math.min(25, this.combo + 1);
      this.shake = 0.18;
      this.sfx.hit();
    } else {
      this.combo = 1;
    }
    this.syncHud();
  }

  private aimAssist(): void {
    let best: Mob | null = null;
    let bestDist = 6.5;
    for (const mob of this.mobs) {
      if (!mob.alive) continue;
      const dist = Math.hypot(
        mob.mesh.position.x - this.player.position.x,
        mob.mesh.position.z - this.player.position.z,
      );
      if (dist < bestDist) {
        best = mob;
        bestDist = dist;
      }
    }
    if (!best) return;
    const dx = best.mesh.position.x - this.player.position.x;
    const dz = best.mesh.position.z - this.player.position.z;
    this.yaw = Math.atan2(dx, dz);
    this.player.rotation.y = this.yaw;
  }

  private hurtMob(mob: Mob, dmg: number, crit: boolean, facing: THREE.Vector3): void {
    mob.hp -= dmg;
    mob.hitFlash = 0.12;
    mob.mesh.position.addScaledVector(facing, mob.kind === "boss" ? 0.25 : 0.7);
    this.burst(mob.mesh.position, crit ? 0xc45a3a : 0xd8c49a, 5);
    this.floatDamage(mob.mesh.position, dmg, crit);
    if (mob.hp <= 0) this.killMob(mob);
  }

  private killMob(mob: Mob): void {
    mob.alive = false;
    this.scene.remove(mob.mesh);
    this.kills += 1;
    this.sfx.kill();
    this.burst(mob.mesh.position, 0x8a3a2a, 8);
    this.shake = 0.28;
    if (mob.kind === "boss") {
      this.bossAlive = false;
      document.querySelector("#boss-bar")?.classList.add("hidden");
      this.showBanner("JACKPOT!");
      this.hp = Math.min(100, this.hp + 28);
    }
    this.syncHud();
    if (!this.bossAlive && this.kills % BOSS_EVERY === 0) {
      this.spawnMob(true);
    }
  }

  private hurtPlayer(amount: number): void {
    if (this.invuln > 0 || this.dead) return;
    this.hp -= amount;
    this.invuln = 0.45;
    this.shake = 0.32;
    this.combo = 1;
    this.sfx.hurt();
    this.syncHud();
    if (this.hp <= 0) this.die();
  }

  private die(): void {
    this.dead = true;
    this.playing = false;
    document.exitPointerLock();
    const dead = document.querySelector("#dead");
    const score = document.querySelector("#dead-score");
    if (score) score.textContent = `Убито: ${this.kills}`;
    dead?.classList.remove("hidden");
  }

  private loop = (): void => {
    requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (this.playing && !this.dead) this.update(dt);
    this.updateCamera(dt);
    this.updateParticles(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private update(dt: number): void {
    this.dashTime = Math.max(0, this.dashTime - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    this.attackSwing = Math.max(0, this.attackSwing - dt);
    if (this.comboTimer <= 0) this.combo = 1;

    const input = new THREE.Vector3(
      (this.keys.has("d") ? 1 : 0) - (this.keys.has("a") ? 1 : 0),
      0,
      (this.keys.has("s") ? 1 : 0) - (this.keys.has("w") ? 1 : 0),
    );
    if (input.lengthSq() > 0) input.normalize();
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);
    const wish = new THREE.Vector3()
      .addScaledVector(right, input.x)
      .addScaledVector(forward, -input.z);
    const speed = this.dashTime > 0 ? 22 : 9.5;
    this.playerVel.lerp(wish.multiplyScalar(speed), 1 - Math.exp(-dt * 14));
    this.player.position.addScaledVector(this.playerVel, dt);
    this.resolveObstacles(this.player.position, 0.55);
    const r = Math.hypot(this.player.position.x, this.player.position.z);
    if (r > ARENA - 1.2) {
      this.player.position.x *= (ARENA - 1.2) / r;
      this.player.position.z *= (ARENA - 1.2) / r;
    }
    if (wish.lengthSq() > 0.01) {
      this.player.rotation.y = Math.atan2(this.playerVel.x, this.playerVel.z);
      this.walkPhase += dt * 10;
    } else {
      this.player.rotation.y = this.yaw;
      this.walkPhase += dt * 2;
    }
    if (this.heroRig) {
      this.heroRig.position.y = Math.abs(Math.sin(this.walkPhase)) * (wish.lengthSq() > 0.01 ? 0.06 : 0.015);
    }
    this.player.visible = this.invuln <= 0 || Math.floor(this.invuln * 18) % 2 === 0;

    this.poseSword();

    this.spawnTimer -= dt;
    const cap = this.bossAlive ? 6 : 11;
    if (this.spawnTimer <= 0 && this.mobs.filter((m) => m.alive).length < cap) {
      this.spawnMob();
      this.spawnTimer = this.bossAlive ? 1.2 : 0.45;
    }

    for (const mob of this.mobs) {
      if (!mob.alive) continue;
      mob.attackCd = Math.max(0, mob.attackCd - dt);
      mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      mob.slamCd = Math.max(0, mob.slamCd - dt);
      const toPlayer = this.player.position.clone().sub(mob.mesh.position);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      if (dist > 0.001) {
        toPlayer.multiplyScalar(1 / dist);
        mob.mesh.position.addScaledVector(toPlayer, mob.speed * dt);
        mob.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      }
      this.separateMob(mob);
      this.resolveObstacles(mob.mesh.position, mob.radius * 0.7);
      mob.mesh.position.y = Math.sin(performance.now() * 0.008 + mob.mesh.id) * 0.04;
      this.flashMob(mob);

      if (dist < mob.radius + 0.7 && mob.attackCd <= 0) {
        this.hurtPlayer(mob.damage);
        mob.attackCd = mob.kind === "boss" ? 0.7 : 0.85;
      }
      if (mob.kind === "boss" && mob.slamCd <= 0 && dist < 6) {
        mob.slamCd = 2.6;
        this.burst(mob.mesh.position, 0xa84a28, 22);
        this.shake = 0.45;
        if (dist < 4.2) this.hurtPlayer(18);
        this.showBanner("SLAM!");
      }
    }

    const boss = this.mobs.find((m) => m.alive && m.kind === "boss");
    if (boss) {
      const fill = document.querySelector<HTMLElement>("#boss-fill");
      if (fill) fill.style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
    }
    this.syncHud();
  }

  private resolveObstacles(pos: THREE.Vector3, radius: number): void {
    for (const obstacle of this.obstacles) {
      const dx = pos.x - obstacle.x;
      const dz = pos.z - obstacle.z;
      const dist = Math.hypot(dx, dz);
      const min = obstacle.r + radius;
      if (dist > 0.0001 && dist < min) {
        const push = (min - dist) / dist;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
  }

  private separateMob(mob: Mob): void {
    for (const other of this.mobs) {
      if (!other.alive || other === mob) continue;
      const dx = mob.mesh.position.x - other.mesh.position.x;
      const dz = mob.mesh.position.z - other.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      const min = mob.radius + other.radius;
      if (dist > 0.0001 && dist < min) {
        const push = ((min - dist) / dist) * 0.5;
        mob.mesh.position.x += dx * push;
        mob.mesh.position.z += dz * push;
      }
    }
  }

  private poseSword(): void {
    const swinging = this.attackSwing > 0;
    const t = swinging ? 1 - this.attackSwing / 0.28 : 0;
    if (swinging) {
      const arc = t < 0.35 ? t / 0.35 : 1 - (t - 0.35) / 0.65;
      this.rightArm.rotation.x = -0.85 - arc * 1.15;
      this.rightArm.rotation.y = -0.2 + t * 1.8;
      this.rightArm.rotation.z = -0.15 + t * 0.9;
      this.weapon.rotation.x = -0.35 - arc * 0.4;
    } else {
      this.rightArm.rotation.x = -0.85;
      this.rightArm.rotation.y = 0;
      this.rightArm.rotation.z = -0.55;
      this.weapon.rotation.x = -0.55;
      this.weapon.rotation.z = 0.35;
    }
    if (this.slash) {
      const mat = this.slash.material as THREE.MeshBasicMaterial;
      mat.opacity = swinging ? 0.55 * (1 - t) : 0;
      this.slash.rotation.z = -0.8 + t * 2.2;
      this.slash.visible = swinging;
    }
  }

  private flashMob(mob: Mob): void {
    const flash = mob.hitFlash > 0 ? 0.55 : 0;
    mob.mesh.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = obj.material as THREE.MeshStandardMaterial;
      if (!mat.emissive) return;
      mat.emissive.setHex(flash > 0 ? 0xaa3322 : 0x000000);
      mat.emissiveIntensity = flash;
    });
  }

  private updateCamera(dt: number): void {
    const dist = 5.4;
    const height = 2.35 + this.pitch * 1.7;
    const desired = new THREE.Vector3(
      this.player.position.x - Math.sin(this.yaw) * dist,
      this.player.position.y + height,
      this.player.position.z - Math.cos(this.yaw) * dist,
    );
    this.camera.position.lerp(desired, 1 - Math.exp(-dt * 8));
    this.camTarget.lerp(
      this.player.position.clone().add(new THREE.Vector3(0, 1.45, 0)),
      1 - Math.exp(-dt * 10),
    );
    this.camera.lookAt(this.camTarget);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 9 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.multiplyScalar(0.96);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private burst(at: THREE.Vector3, color: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.04 + Math.random() * 0.04, 6, 6),
        new THREE.MeshBasicMaterial({ color }),
      );
      mesh.position.copy(at).add(new THREE.Vector3(0, 1, 0));
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 8,
          2 + Math.random() * 6,
          (Math.random() - 0.5) * 8,
        ),
        life: 0.35 + Math.random() * 0.25,
      });
    }
  }

  private floatDamage(world: THREE.Vector3, dmg: number, crit: boolean): void {
    const v = world.clone().add(new THREE.Vector3(0, 2, 0)).project(this.camera);
    const el = document.createElement("div");
    el.className = crit ? "floater crit" : "floater";
    el.textContent = crit ? `${dmg}!` : `${dmg}`;
    el.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`;
    document.querySelector("#floaters")?.appendChild(el);
    window.setTimeout(() => el.remove(), 700);
  }

  private showBanner(text: string): void {
    const banner = document.querySelector("#banner");
    if (!banner) return;
    banner.textContent = text;
    banner.classList.remove("hidden");
    window.setTimeout(() => banner.classList.add("hidden"), 900);
  }

  private syncHud(): void {
    const hp = document.querySelector<HTMLElement>("#hp-fill");
    const kills = document.querySelector("#kills");
    const combo = document.querySelector("#combo");
    if (hp) hp.style.transform = `scaleX(${Math.max(0, this.hp / 100)})`;
    if (kills) kills.textContent = String(this.kills);
    if (combo) {
      combo.textContent = `x${this.combo}`;
      combo.classList.toggle("hot", this.combo >= 5);
    }
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }
}
