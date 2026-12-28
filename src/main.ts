import { JackpotBrawl } from "./game";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (!canvas) {
  throw new Error("Canvas #game is missing");
}

const game = new JackpotBrawl(canvas);
game.start();
