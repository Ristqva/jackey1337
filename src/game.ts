import * as THREE from "three";
import { Sfx } from "./audio";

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
  private readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
  private lastFrame = performance.now();
  private readonly sfx = new Sfx();
  private readonly keys = new Set<string>();
  private readonly player = new THREE.Group();
  private readonly weapon = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.18, 1.5),
    new THREE.MeshStandardMaterial({
      color: 0xffe14a,
      emissive: 0xff9a1a,
      emissiveIntensity: 1.4,
    }),
  );
  private readonly mobs: Mob[] = [];
  private readonly particles: Particle[] = [];
  private readonly camTarget = new THREE.Vector3();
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
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene.background = new THREE.Color(0x140824);
    this.scene.fog = new THREE.Fog(0x140824, 28, 70);
    this.buildWorld();
    this.buildPlayer();
    this.bindUi();
    this.resize();
  }

  start(): void {
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => this.onKey(e, true));
    window.addEventListener("keyup", (e) => this.onKey(e, false));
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
    this.canvas.addEventListener(
      "click",
      () => {
        void this.canvas.requestPointerLock();
      },
      { once: true },
    );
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
    for (const mob of this.mobs) this.scene.remove(mob.mesh);
    this.mobs.length = 0;
    for (let i = 0; i < 7; i += 1) this.spawnMob(false, 4.5 + (i % 3));
    this.syncHud();
    document.querySelector("#boss-bar")?.classList.add("hidden");
  }

  private buildWorld(): void {
    const hemi = new THREE.HemisphereLight(0xffc6ff, 0x1a0830, 1.15);
    const sun = new THREE.DirectionalLight(0xfff1b0, 1.6);
    sun.position.set(8, 18, 6);
    sun.castShadow = true;
    const pink = new THREE.PointLight(0xff3d8a, 40, 40);
    pink.position.set(-10, 6, -8);
    const cyan = new THREE.PointLight(0x2ef2ff, 36, 40);
    cyan.position.set(12, 5, 10);
    this.scene.add(hemi, sun, pink, cyan);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(ARENA, 64),
      new THREE.MeshStandardMaterial({
        color: 0x2a1050,
        emissive: 0x3a1470,
        emissiveIntensity: 0.35,
        roughness: 0.45,
        metalness: 0.2,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(ARENA - 0.4, 0.28, 12, 80),
      new THREE.MeshStandardMaterial({
        color: 0xffe14a,
        emissive: 0xff3d8a,
        emissiveIntensity: 1.6,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    this.scene.add(ring);

    const grid = new THREE.GridHelper(ARENA * 2, 28, 0xff3d8a, 0x2ef2ff);
    grid.position.y = 0.02;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.28;
    this.scene.add(grid);

    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.7, 5.5, 8),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xff3d8a : 0x2ef2ff,
          emissive: i % 2 === 0 ? 0xff3d8a : 0x2ef2ff,
          emissiveIntensity: 0.7,
        }),
      );
      pillar.position.set(Math.cos(a) * (ARENA - 2.2), 2.75, Math.sin(a) * (ARENA - 2.2));
      pillar.castShadow = true;
      this.scene.add(pillar);
    }
  }

  private buildPlayer(): void {
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.42, 0.7, 6, 12),
      new THREE.MeshStandardMaterial({
        color: 0x2ef2ff,
        emissive: 0x1490aa,
        emissiveIntensity: 0.55,
      }),
    );
    body.position.y = 0.95;
    body.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff4c8, emissive: 0xffe14a, emissiveIntensity: 0.3 }),
    );
    head.position.y = 1.7;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.12, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xff3d8a, emissive: 0xff3d8a, emissiveIntensity: 1.4 }),
    );
    visor.position.set(0, 1.72, 0.24);
    this.weapon.position.set(0.55, 1.05, 0.35);
    this.weapon.castShadow = true;
    this.player.add(body, head, visor, this.weapon);
    this.scene.add(this.player);
  }

  private spawnMob(forceBoss = false, distOverride?: number): void {
    const boss = forceBoss || (!this.bossAlive && this.kills > 0 && this.kills % BOSS_EVERY === 0);
    if (boss && this.bossAlive) return;
    const kind: Mob["kind"] = boss
      ? "boss"
      : (["slime", "runner", "brute"] as const)[Math.floor(Math.random() * 3)];
    const mesh = this.makeMobMesh(kind);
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

  private makeMobMesh(kind: Mob["kind"]): THREE.Group {
    const g = new THREE.Group();
    if (kind === "boss") {
      const body = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.45, 0),
        new THREE.MeshStandardMaterial({
          color: 0xff2d55,
          emissive: 0xff5a00,
          emissiveIntensity: 0.9,
          flatShading: true,
        }),
      );
      body.position.y = 1.6;
      body.castShadow = true;
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.7, 0.8, 5),
        new THREE.MeshStandardMaterial({ color: 0xffe14a, emissive: 0xffe14a, emissiveIntensity: 1.2 }),
      );
      crown.position.y = 3.15;
      g.add(body, crown);
      return g;
    }
    const palette = {
      slime: { color: 0xb6ff3d, emissive: 0x4cff00, scale: 0.85 },
      runner: { color: 0xff3d8a, emissive: 0xff1490, scale: 0.62 },
      brute: { color: 0xff9a1a, emissive: 0xff5a00, scale: 1.05 },
    }[kind];
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(palette.scale, 16, 16),
      new THREE.MeshStandardMaterial({
        color: palette.color,
        emissive: palette.emissive,
        emissiveIntensity: 0.7,
      }),
    );
    body.position.y = palette.scale;
    body.castShadow = true;
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(palette.scale * 0.18, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x12081c }),
    );
    eye.position.set(palette.scale * 0.28, palette.scale * 1.15, palette.scale * 0.7);
    g.add(body, eye);
    return g;
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    const k = e.key.toLowerCase();
    if (down) this.keys.add(k);
    else this.keys.delete(k);
    if (down && (k === " " || k === "spacebar") && this.playing && !this.dead) {
      e.preventDefault();
      this.tryAttack();
    }
    if (down && k === "shift" && this.playing && !this.dead) this.tryDash();
    if (down && this.playing && !this.dead) {
      if (k === "q" || k === "arrowleft") this.yaw += 0.18;
      if (k === "e" || k === "arrowright") this.yaw -= 0.18;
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
    this.burst(this.player.position, 0x2ef2ff, 10);
  }

  private tryAttack(): void {
    const now = performance.now();
    if (now - this.lastAttackAt < 160) return;
    this.lastAttackAt = now;
    this.attackSwing = 0.16;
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
    this.burst(mob.mesh.position, crit ? 0xff4fd8 : 0xffe14a, crit ? 16 : 9);
    this.floatDamage(mob.mesh.position, dmg, crit);
    if (mob.hp <= 0) this.killMob(mob);
  }

  private killMob(mob: Mob): void {
    mob.alive = false;
    this.scene.remove(mob.mesh);
    this.kills += 1;
    this.sfx.kill();
    this.burst(mob.mesh.position, 0xff3d8a, 22);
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
    const r = Math.hypot(this.player.position.x, this.player.position.z);
    if (r > ARENA - 1.2) {
      this.player.position.x *= (ARENA - 1.2) / r;
      this.player.position.z *= (ARENA - 1.2) / r;
    }
    if (wish.lengthSq() > 0.01) {
      this.player.rotation.y = Math.atan2(this.playerVel.x, this.playerVel.z);
    } else {
      this.player.rotation.y = this.yaw;
    }

    this.weapon.rotation.x = this.attackSwing > 0 ? -1.4 : -0.2;
    this.weapon.rotation.z = this.attackSwing > 0 ? 0.8 : 0.15;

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
      mob.mesh.position.y = Math.sin(performance.now() * 0.008 + mob.mesh.id) * 0.08;
      const body = mob.mesh.children[0] as THREE.Mesh;
      const mat = body.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = mob.hitFlash > 0 ? 2.4 : mob.kind === "boss" ? 0.9 : 0.7;

      if (dist < mob.radius + 0.7 && mob.attackCd <= 0) {
        this.hurtPlayer(mob.damage);
        mob.attackCd = mob.kind === "boss" ? 0.7 : 0.85;
      }
      if (mob.kind === "boss" && mob.slamCd <= 0 && dist < 6) {
        mob.slamCd = 2.6;
        this.burst(mob.mesh.position, 0xff5a00, 28);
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

  private updateCamera(dt: number): void {
    const dist = 6.4;
    const height = 2.6 + this.pitch * 2.2;
    const desired = new THREE.Vector3(
      this.player.position.x - Math.sin(this.yaw) * dist,
      this.player.position.y + height,
      this.player.position.z - Math.cos(this.yaw) * dist,
    );
    this.camera.position.lerp(desired, 1 - Math.exp(-dt * 8));
    this.camTarget.lerp(
      this.player.position.clone().add(new THREE.Vector3(0, 1.3, 0)),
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
        new THREE.SphereGeometry(0.08 + Math.random() * 0.08, 6, 6),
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
