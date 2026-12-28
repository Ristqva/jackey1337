import * as THREE from "three";

function canvasTexture(
  size: number,
  paint: (ctx: CanvasRenderingContext2D, size: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  paint(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function noiseTexture(
  base: string,
  speck: string,
  repeat: number,
  contrast = 28,
): THREE.CanvasTexture {
  const texture = canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1800; i += 1) {
      const shade = Math.random() * contrast;
      ctx.fillStyle = speck;
      ctx.globalAlpha = 0.08 + Math.random() * 0.18;
      ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 3, 1 + Math.random() * 3);
      ctx.fillStyle = `rgba(255,255,255,${shade / 400})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    ctx.globalAlpha = 1;
  });
  texture.repeat.set(repeat, repeat);
  return texture;
}

export function stoneTexture(repeat = 8): THREE.CanvasTexture {
  return noiseTexture("#6d675c", "#3f3a33", repeat, 40);
}

export function dirtTexture(repeat = 10): THREE.CanvasTexture {
  return noiseTexture("#5a4632", "#2d2418", repeat, 36);
}

export function skinTexture(): THREE.CanvasTexture {
  return noiseTexture("#c99572", "#8d5a40", 2, 18);
}

export function clothTexture(color: string): THREE.CanvasTexture {
  return noiseTexture(color, "#1a1a1a", 3, 22);
}

export function metalTexture(): THREE.CanvasTexture {
  return noiseTexture("#8b9098", "#3d4248", 2, 30);
}

export function leatherTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = "#4a3224";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1400; i += 1) {
      ctx.fillStyle = `rgba(${40 + Math.random() * 50}, ${24 + Math.random() * 28}, ${14 + Math.random() * 16}, ${0.12 + Math.random() * 0.25})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 6, 1 + Math.random() * 3);
    }
    ctx.strokeStyle = "rgba(28, 16, 10, 0.35)";
    for (let i = 0; i < 40; i += 1) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * size, Math.random() * size);
      ctx.lineTo(Math.random() * size, Math.random() * size);
      ctx.stroke();
    }
  });
}

export function chainmailTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = "#6a7076";
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        const ox = (y / 8) % 2 === 0 ? 0 : 4;
        ctx.strokeStyle = "rgba(30, 34, 38, 0.7)";
        ctx.beginPath();
        ctx.arc(x + ox, y, 3.1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(190, 196, 202, 0.35)";
        ctx.beginPath();
        ctx.arc(x + ox - 0.6, y - 0.6, 2.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
}

export function hairTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 220; i += 1) {
      ctx.strokeStyle = `rgba(${50 + Math.random() * 40}, ${34 + Math.random() * 24}, ${18 + Math.random() * 14}, 0.55)`;
      ctx.beginPath();
      const x = Math.random() * size;
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 18, size * 0.5, x + (Math.random() - 0.5) * 10, size);
      ctx.stroke();
    }
  });
}

export function wrapTexture(): THREE.CanvasTexture {
  return canvasTexture(128, (ctx, size) => {
    ctx.fillStyle = "#cfc3ae";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(90, 70, 50, 0.45)";
    for (let y = 0; y < size; y += 7) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y + 3);
      ctx.stroke();
    }
  });
}
