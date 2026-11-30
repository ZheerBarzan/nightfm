import { createSeededRandom } from "./visualizer-math";

const WIDTH = 361;
const HEIGHT = 332;
const PALETTES = [
  ["#f5a524", "#b85d0e"],
  ["#ff7a1a", "#7a2a05"],
  ["#ffd54a", "#a8780c"],
  ["#e01b1b", "#5a0606"],
  ["#4fd14a", "#14520f"],
  ["#21c4c4", "#0b4a5a"],
  ["#b07ad8", "#3d1f5a"],
] as const;

function paintWindow(random: () => number, lit: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  const x = WIDTH * 0.12;
  const y = HEIGHT * 0.12;
  const width = WIDTH - x * 2;
  const height = HEIGHT * 0.7;

  context.fillStyle = "#0b0907";
  context.fillRect(0, 0, WIDTH, HEIGHT);

  // Slightly uneven masonry makes the fallback read as a building at small sizes.
  for (let row = 0; row < HEIGHT; row += 19) {
    context.fillStyle = `rgba(90, 75, 55, ${0.03 + random() * 0.035})`;
    context.fillRect(0, row, WIDTH, 1);
  }

  if (lit) {
    const paletteIndex = random() < 0.7 ? Math.floor(random() * 3) : 3 + Math.floor(random() * 4);
    const palette = PALETTES[paletteIndex];
    const glow = context.createRadialGradient(WIDTH / 2, HEIGHT / 2, 35, WIDTH / 2, HEIGHT / 2, WIDTH / 2);
    glow.addColorStop(0, `${palette[0]}55`);
    glow.addColorStop(1, `${palette[0]}00`);
    context.fillStyle = glow;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    const pane = context.createLinearGradient(0, y, 0, y + height);
    pane.addColorStop(0, palette[0]);
    pane.addColorStop(1, palette[1]);
    context.fillStyle = pane;
    context.fillRect(x, y, width, height);

    // A room's ceiling, wall seam, and furniture remain behind the glazing.
    context.fillStyle = "rgba(45, 22, 9, .28)";
    context.fillRect(x, y, width, 17);
    context.fillRect(x + width * 0.68, y + 17, 3, height - 17);
    context.fillStyle = "rgba(30, 13, 6, .42)";
    context.fillRect(x + 25, y + height * 0.78, width * 0.47, height * 0.22);

    const curtainSides = random() > 0.35 ? [0, 1] : [random() > 0.5 ? 0 : 1];
    curtainSides.forEach((side) => {
      const curtainWidth = width * (0.16 + random() * 0.13);
      const left = side ? x + width - curtainWidth : x;
      context.fillStyle = "rgba(253, 225, 176, .36)";
      context.fillRect(left, y, curtainWidth, height);
      for (let fold = 0; fold < curtainWidth; fold += 8) {
        context.fillStyle = fold % 16 === 0 ? "rgba(20, 12, 6, .25)" : "rgba(255, 242, 217, .12)";
        context.fillRect(left + fold, y, 3, height);
      }
    });

    const lampX = x + width * (0.25 + random() * 0.5);
    const lampY = y + height * (0.5 + random() * 0.15);
    const lampGlow = context.createRadialGradient(lampX, lampY, 0, lampX, lampY, 65);
    lampGlow.addColorStop(0, "rgba(255, 242, 200, .9)");
    lampGlow.addColorStop(1, "rgba(255, 220, 120, 0)");
    context.fillStyle = lampGlow;
    context.fillRect(lampX - 65, lampY - 65, 130, 130);
    context.fillStyle = "rgba(33, 21, 12, .7)";
    context.fillRect(lampX - 2, lampY + 10, 4, height * 0.28);
    context.fillStyle = "#ffe8ad";
    context.beginPath();
    context.moveTo(lampX - 14, lampY - 8);
    context.lineTo(lampX + 14, lampY - 8);
    context.lineTo(lampX + 23, lampY + 13);
    context.lineTo(lampX - 23, lampY + 13);
    context.closePath();
    context.fill();

    const plantX = x + width * (random() > 0.5 ? 0.82 : 0.18);
    const plantY = y + height - 13;
    context.fillStyle = "rgba(3, 8, 5, .72)";
    context.fillRect(plantX - 9, plantY - 17, 18, 26);
    context.fillRect(plantX - 2, plantY - 74, 3, 60);
    for (let leaf = 0; leaf < 7; leaf++) {
      context.beginPath();
      context.ellipse(plantX + (leaf % 2 ? 11 : -12), plantY - 30 - leaf * 7, 17, 6, leaf % 2 ? -0.6 : 0.6, 0, Math.PI * 2);
      context.fill();
    }
  } else {
    const pane = context.createLinearGradient(x, y, x + width, y + height);
    pane.addColorStop(0, "#101211");
    pane.addColorStop(0.55, "#080b0c");
    pane.addColorStop(1, "#121312");
    context.fillStyle = pane;
    context.fillRect(x, y, width, height);
    context.fillStyle = "rgba(94, 108, 101, .08)";
    context.fillRect(x + width * 0.62, y, width * 0.05, height);
  }

  context.strokeStyle = lit ? "rgba(31, 24, 14, .95)" : "rgba(60, 70, 55, .35)";
  context.lineWidth = lit ? 8 : 2;
  context.strokeRect(x, y, width, height);
  context.beginPath();
  context.moveTo(WIDTH / 2, y);
  context.lineTo(WIDTH / 2, y + height);
  context.moveTo(x, y + height * 0.46);
  context.lineTo(x + width, y + height * 0.46);
  context.stroke();

  context.fillStyle = "#120d0a";
  context.fillRect(0, HEIGHT * 0.82, WIDTH, HEIGHT * 0.18);
  context.fillStyle = "#080808";
  context.fillRect(0, HEIGHT * 0.83, WIDTH, 5);
  for (let rail = 1; rail <= 5; rail++) {
    context.fillRect((WIDTH / 6) * rail, HEIGHT * 0.82, 3, HEIGHT * 0.18);
  }

  return canvas;
}

export function makeWindowImages(count = 56): {
  dark: HTMLCanvasElement;
  lit: HTMLCanvasElement[];
} {
  const random = createSeededRandom(1911);
  return {
    dark: paintWindow(random, false),
    lit: Array.from({ length: count }, () => paintWindow(random, true)),
  };
}
