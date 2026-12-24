import {
  H,
  W,
  circle,
  cloud,
  ground,
  path,
  petal,
  polygon,
  random,
  rays,
  ribbon,
  sparkle,
  spline,
  type Painter,
} from "./kit.ts";

/**
 * Original placeholder artwork, one scene per sample listing. Each is a landscape or still life
 * built around the card's element. None of them depict a Pokémon or copy a printed card.
 */
export interface Scene {
  /** Colour of the printed card name. */
  title: string;
  /** Colour of the small print along the bottom edge. */
  print: string;
  draw: (p: Painter) => void;
}

const charizard: Scene = {
  title: "#ffe9a6",
  print: "#ffd9a0",
  draw(p) {
    const next = random(6);
    p.backdrop(
      p.linear(0, 0, 0, H, [
        [0, "#5f0a16"],
        [0.28, "#cf2319"],
        [0.56, "#ff6a1c"],
        [0.85, "#ffc23d"],
      ]),
      0.6,
    );
    p.halftone("#430511", (_, y) => 0.8 - y / 560, 16);

    const sun = circle(500, 560, 268);
    p.fill(circle(500, 560, 330), "#ffb340", 0.85, 0.45);
    p.fill(sun, "#ffedb5", 0.95);
    p.clip(sun, () => p.halftone("#ffbb47", (_, y) => (y - 560) / 340, 14));

    const wing = path(
      "M500 960C660 985 900 905 945 650 975 505 925 405 968 238 880 322 846 425 850 525 838 432 " +
        "792 352 806 178 716 300 700 440 724 574 694 500 652 440 652 322 588 440 574 590 616 706 590 752 540 780 500 806Z",
    );
    const heat: [string, number, number][] = [
      ["#a50f1c", 1, 0.2],
      ["#ea3a1b", 0.87, 0.4],
      ["#ff8424", 0.71, 0.75],
      ["#ffdc66", 0.5, 1],
    ];
    for (const [color, scale, foil] of heat) {
      for (const side of [1, -1]) {
        p.group(
          (ctx) => {
            ctx.translate(500, 960);
            ctx.scale(side * scale, scale);
            ctx.translate(-500, -960);
          },
          () => p.fill(wing, color, foil),
        );
      }
    }

    p.fill(
      path("M-40 1397 180 1080C290 940 370 880 418 838L582 838C630 880 716 946 822 1080L1040 1397Z"),
      p.linear(0, 830, 0, H, [
        [0, "#7c1417"],
        [0.4, "#4a0913"],
        [1, "#25040c"],
      ]),
      0,
    );
    p.clip(path("M582 838C630 880 716 946 822 1080L1040 1397 620 1397C660 1200 600 1000 540 838Z"), () =>
      p.halftone("#1b0209", (x, y) => (x - 500) / 520 + (y - 1000) / 1400, 15),
    );
    p.fill(
      path(
        "M446 838C470 900 424 948 446 1020 466 1086 408 1132 428 1226 440 1290 392 1340 384 1400L486 1400C496 1330 " +
          "536 1292 518 1212 504 1144 556 1094 532 1016 514 954 560 900 554 838Z",
      ),
      p.linear(0, 838, 0, H, [
        [0, "#fff1b0"],
        [0.35, "#ffa12b"],
        [1, "#d3200f"],
      ]),
      0.9,
    );
    p.fill(path("M410 842C440 812 560 812 590 842 560 862 440 862 410 842Z"), "#fff6cf", 1);

    for (let i = 0; i < 46; i++) {
      const x = 60 + next() * 880;
      const y = 180 + next() * 820;
      const r = 4 + next() * 11;
      p.fill(sparkle(x, y, r, 0.6), next() > 0.4 ? "#ffe58a" : "#ff9b3a", 1);
    }
  },
};

const blastoise: Scene = {
  title: "#0b3f7c",
  print: "#d9f6ff",
  draw(p) {
    const next = random(21);
    p.backdrop(
      p.linear(0, 0, 0, 1000, [
        [0, "#8fdcf0"],
        [0.6, "#dff6f6"],
        [1, "#fdf3d2"],
      ]),
      0.75,
    );
    p.fill(circle(690, 420, 190), "#ff7d5c", 0.9);
    p.clip(circle(690, 420, 190), () => p.halftone("#ffb08f", (_, y) => (y - 380) / 260, 14));
    p.fill(cloud(220, 330, 420, 130, 3), "#ffffff", 0.5, 0.9);
    p.fill(cloud(880, 250, 340, 90, 9), "#ffffff", 0.5, 0.75);

    p.fill(ground(830, 26, 1.4, 0.4), "#5cc3e2", 0.55);
    p.fill(ground(880, 30, 1.1, 2), "#37a5d6", 0.45);

    const curl =
      "M-20 1420L-20 640C90 420 300 288 520 300 690 310 806 410 812 552 816 640 744 700 670 676 716 628 696 548 616 530 " +
      "490 502 412 632 448 780 484 926 640 1010 1020 1000L1020 1420Z";
    p.fill(path(curl), p.linear(0, 300, 0, 1300, [[0, "#1f7fc8"], [0.55, "#1261a8"], [1, "#0a3a78"]]), 0.3);
    p.clip(path(curl), () => {
      const line = (inset: number) =>
        path(
          `M${-20} ${700 + inset * 1.5}C${100 + inset * 0.5} ${470 + inset} ${300 + inset * 0.15} ${340 + inset} ${505} ${345 + inset}` +
            `C${640 - inset * 0.3} ${350 + inset} ${735 - inset * 0.6} ${420 + inset * 0.7} ${752 - inset} ${520 + inset * 0.3}`,
        );
      for (let i = 0; i < 7; i++) p.stroke(line(i * 40), i % 2 ? "#4db4e6" : "#a6e6f7", 13 - i, 0.8, 0.9);
      p.halftone("#0a3a78", (x, y) => (y - 700) / 700 - x / 2600, 16);
    });

    const crest = spline([
      [-20, 640],
      [130, 440],
      [330, 322],
      [520, 300],
      [700, 350],
      [806, 480],
      [806, 610],
      [740, 684],
      [668, 676],
    ]);
    crest.forEach(([x, y], i) => {
      if (i % 5) return;
      const t = i / crest.length;
      p.fill(circle(x + next() * 14 - 7, y + next() * 14 - 7, 13 + t * 26 + next() * 12), "#ffffff", 0.25);
    });
    for (let i = 0; i < 42; i++) {
      const angle = -0.4 - next() * 1.5;
      const far = 60 + next() * 250;
      p.fill(
        circle(690 + Math.cos(angle) * far + 70, 420 + Math.sin(angle) * far * 0.8 + 60, 4 + next() * 11),
        "#ffffff",
        0.6,
      );
    }

    const swells: [number, string, number][] = [
      [1040, "#0f5aa0", 0.35],
      [1130, "#0a4384", 0.25],
      [1230, "#062b5c", 0.1],
    ];
    swells.forEach(([y, color, foil], i) => {
      const swell = ground(y, 34 - i * 4, 1.5 - i * 0.2, 1.2 + i * 2.1);
      p.fill(swell, color, foil);
      p.clip(swell, () => {
        p.stroke(ground(y + 6, 34 - i * 4, 1.5 - i * 0.2, 1.2 + i * 2.1), "#e9fbff", 12, 0.6);
        p.stroke(ground(y + 36, 34 - i * 4, 1.5 - i * 0.2, 1.2 + i * 2.1), "#5cc3e2", 5, 0.6, 0.8);
      });
    });
  },
};

const umbreon: Scene = {
  title: "#ffe98a",
  print: "#c6ceff",
  draw(p) {
    const next = random(77);
    p.backdrop(
      p.linear(0, 0, 0, H, [
        [0, "#080b26"],
        [0.45, "#1b2566"],
        [0.8, "#4a48a8"],
        [1, "#8a62c9"],
      ]),
      0.65,
    );
    for (let i = 0; i < 90; i++) {
      p.fill(circle(next() * W, next() * 900, 1.5 + next() * 3.4), "#e6e9ff", 1, 0.9);
    }
    const rings: [number, string, number][] = [
      [470, "#8f9cf0", 5],
      [416, "#dfe4ff", 12],
      [360, "#ffffff", 4],
    ];
    p.clip(path("M0 0H1000V850H0Z"), () => {
      for (const [r, color, width] of rings) p.stroke(circle(500, 610, r), color, width, 1);
    });

    const moon = circle(500, 610, 306);
    p.fill(moon, p.radial(500, 610, 320, [[0, "#fff8d8"], [0.7, "#ffe98a"], [1, "#ffcf4a"]], 420, 510), 0.85);
    p.clip(moon, () => {
      for (const [x, y, r] of [
        [390, 520, 62],
        [600, 480, 40],
        [640, 660, 78],
        [450, 730, 48],
        [340, 660, 26],
        [540, 590, 22],
      ]) {
        p.fill(circle(x, y, r), "#f7cf5b", 0.6);
        p.fill(circle(x + r * 0.16, y + r * 0.16, r * 0.8), "#ffe28a", 0.7);
      }
      p.halftone("#d98a3a", (x, y) => (x + y - 1150) / 420, 14);
    });

    p.fill(cloud(210, 850, 620, 120, 5), "#6d63c7", 0.45, 0.95);
    p.fill(cloud(850, 900, 560, 130, 8), "#544fb0", 0.4, 0.95);
    p.fill(cloud(420, 985, 900, 150, 12), "#383b8f", 0.3);

    const roofs = "#0b0e2c";
    p.fill(
      path(
        "M-10 1410V1090H60L120 1010 180 1090H214V1030H262V1120H330L352 1000 398 900 420 830 428 760 436 830 458 900 504 1000 " +
          "526 1120H600V1050L690 960 780 1050V1130H826V1060H870L916 1000 962 1060H1010V1410Z",
      ),
      p.linear(0, 760, 0, H, [[0, "#141a4a"], [0.5, roofs], [1, "#05071a"]]),
      0,
    );
    const lit: [number, number][] = [
      [112, 1072],
      [420, 948],
      [420, 1040],
      [664, 1040],
      [712, 1040],
      [908, 1100],
      [240, 1150],
      [560, 1170],
      [330, 1200],
      [780, 1200],
      [90, 1210],
      [664, 1130],
    ];
    for (const [x, y] of lit) {
      const pane = path(`M${x} ${y + 34}V${y + 10}A12 12 0 0 1 ${x + 24} ${y + 10}V${y + 34}Z`);
      p.fill(pane, "#ffd84d", 0.9);
    }
    for (const [x, y, r] of [
      [150, 330, 30],
      [858, 300, 40],
      [780, 190, 18],
      [70, 560, 20],
      [930, 620, 22],
    ]) {
      p.fill(sparkle(x, y, r), "#fff6cf", 1);
    }
  },
};

const pikachu: Scene = {
  title: "#2b2357",
  print: "#ffe27a",
  draw(p) {
    p.backdrop(p.linear(0, 0, 0, H, [[0, "#ffd21f"], [0.55, "#ffe45c"], [1, "#ff9f2e"]]), 0.75);
    p.fill(rays(520, 760, 1300, 36, 0.09), "#fff0a0", 0.95);
    p.halftone("#ff9a1f", (x, y) => Math.hypot(x - 520, y - 760) / 900 - 0.36, 17);

    const storm = cloud(500, 520, 940, 300, 14);
    p.group((ctx) => ctx.translate(0, 26), () => p.fill(storm, "#6a5cc0", 0.3));
    p.fill(storm, "#2f2966", 0.1);
    p.clip(storm, () => {
      p.halftone("#544a9e", (_, y) => (430 - y) / 190, 15);
      p.stroke(path("M130 452C196 386 280 386 330 432M640 416C706 354 806 366 842 436"), "#ffd84d", 10, 0.9);
    });

    const bolt = path("M556 446 306 836H474L380 1250 736 730H556L672 446Z");
    p.group((ctx) => ctx.translate(22, 22), () => p.stroke(bolt, "#f2711c", 34, 0.2));
    p.group((ctx) => ctx.translate(22, 22), () => p.fill(bolt, "#f2711c", 0.2));
    p.stroke(bolt, "#2f2966", 34, 0);
    p.fill(bolt, p.linear(0, 446, 0, 1250, [[0, "#ffffff"], [0.5, "#fffbe0"], [1, "#ffe45c"]]), 1);
    for (const [x, y, s, turn] of [
      [196, 640, 0.24, 0.24],
      [812, 640, 0.24, -0.3],
      [890, 742, 0.13, -0.5],
      [112, 746, 0.13, 0.4],
    ]) {
      p.group(
        (ctx) => {
          ctx.translate(x, y);
          ctx.rotate(turn);
          ctx.scale(s, s);
          ctx.translate(-520, -790);
        },
        () => {
          p.stroke(bolt, "#2f2966", 64, 0);
          p.fill(bolt, "#ff7a1f", 0.9);
        },
      );
    }

    p.fill(ground(1130, 26, 1, 2.4), "#f08a24", 0.35);
    p.fill(ground(1190, 22, 1.3, 0.8), "#c2571b", 0.2);
    const mill = path("M836 1200 852 1010H900L916 1200Z");
    p.fill(mill, "#2f2966", 0);
    for (let i = 0; i < 4; i++) {
      p.group(
        (ctx) => {
          ctx.translate(876, 1012);
          ctx.rotate(0.35 + (i * Math.PI) / 2);
        },
        () => {
          p.stroke(path("M0 0V-132"), "#2f2966", 9, 0);
          p.fill(path("M6 -34H40V-130H6Z"), "#2f2966", 0);
        },
      );
    }
    p.fill(path("M96 1206V1112L156 1062 216 1112V1206Z"), "#2f2966", 0);
    p.fill(path("M140 1206V1150H172V1206Z"), "#ffd84d", 0.9);
    p.fill(ground(1262, 18, 1.6, 0.6), "#2b2357", 0);
    for (let i = 0; i < 44; i++) {
      const x = i * 23 + 4;
      const y = 1262 + Math.sin((x / W) * Math.PI * 3.2 + 0.6) * 18;
      p.fill(path(`M${x - 9} ${y + 22}Q${x - 4} ${y - 8} ${x + 6} ${y - 26}Q${x + 6} ${y} ${x + 11} ${y + 22}Z`), "#2b2357", 0);
    }
  },
};

const venusaur: Scene = {
  title: "#f3ffb0",
  print: "#d6f5a8",
  draw(p) {
    const next = random(33);
    p.backdrop(
      p.radial(500, 640, 900, [[0, "#9be25d"], [0.45, "#2f9e4c"], [1, "#0b4327"]]),
      0.65,
    );
    p.fill(rays(500, 640, 1300, 30, 0.05), "#c9f27a", 0.8, 0.28);

    const greens = ["#0f5a31", "#1d7a3e", "#3aa552", "#146b39"];
    for (let ring = 0; ring < 2; ring++) {
      const count = ring ? 11 : 13;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + ring * 0.3;
        const length = (ring ? 540 : 720) + next() * 90;
        const leaf = petal(length, ring ? 210 : 250, 0.6);
        p.group(
          (ctx) => {
            ctx.translate(500, 650);
            ctx.rotate(angle);
          },
          () => {
            p.fill(leaf, greens[(i + ring) % greens.length], 0.22);
            p.clip(leaf, () => {
              p.stroke(path(`M0 0V${-length}`), "#8fe06a", 7, 0.8, 0.75);
              for (let v = 1; v < 9; v++) {
                const y = -length * (0.2 + v * 0.085);
                p.stroke(path(`M0 ${y}q60 -14 120 -74M0 ${y}q-60 -14 -120 -74`), "#8fe06a", 3.5, 0.6, 0.45);
              }
            });
          },
        );
      }
    }

    const layers: [number, number, number, string, string, number][] = [
      [12, 440, 200, "#d9480f", "#ff8a2b", 0],
      [12, 345, 170, "#ee6a14", "#ffb03a", Math.PI / 12],
      [9, 245, 140, "#ff9a2e", "#ffd873", 0.2],
    ];
    for (const [count, length, width, base, tip, turn] of layers) {
      for (let i = 0; i < count; i++) {
        const shape = petal(length, width, 0.72);
        p.group(
          (ctx) => {
            ctx.translate(500, 650);
            ctx.rotate((i / count) * Math.PI * 2 + turn);
          },
          () => {
            p.stroke(shape, "#6b1f0a", 9, 0);
            p.fill(shape, p.linear(0, 0, 0, -length, [[0, base], [0.55, tip], [1, tip]]), 0.4);
            p.clip(shape, () => {
              for (const [lean, reach] of [
                [0, 0.88],
                [-0.2, 0.7],
                [0.2, 0.7],
              ]) {
                p.stroke(path(`M0 0Q${lean * width} ${-length * 0.4} ${lean * width * 0.9} ${-length * reach}`), base, 6, 0.9, 0.75);
              }
            });
          },
        );
      }
    }
    p.fill(circle(500, 650, 104), "#3d1457", 0);
    p.fill(circle(500, 650, 94), p.radial(500, 650, 94, [[0, "#b06fe0"], [1, "#5f2a94"]]), 1);
    for (let i = 0; i < 60; i++) {
      const a = i * 2.39996;
      const r = Math.sqrt(i) * 11.4;
      p.fill(circle(500 + Math.cos(a) * r, 650 + Math.sin(a) * r, 4.6), "#ffe08a", 0.9);
    }
    for (let i = 0; i < 34; i++) {
      p.fill(circle(80 + next() * 840, 190 + next() * 860, 4 + next() * 8), "#fff7b8", 1, 0.95);
    }

    for (let i = 0; i < 9; i++) {
      const leaf = petal(330 + next() * 160, 190, 0.6);
      p.group(
        (ctx) => {
          ctx.translate(i * 128 - 20, 1450);
          ctx.rotate((i - 4) * 0.13 + (next() - 0.5) * 0.5);
        },
        () => {
          p.fill(leaf, i % 2 ? "#06301b" : "#0a4224", 0.05);
          p.clip(leaf, () => p.stroke(path("M0 0V-520"), "#1d7a3e", 6, 0.3));
        },
      );
    }
  },
};

const mewtwo: Scene = {
  title: "#fff0fb",
  print: "#f6d5ff",
  draw(p) {
    const next = random(150);
    p.backdrop(p.radial(500, 640, 950, [[0, "#ffd9f3"], [0.4, "#e58be0"], [0.75, "#9a4fd0"], [1, "#5b1fa0"]]), 0.8);

    const wobble = (r: number) => {
      const points: [number, number][] = [];
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        const k = r + Math.sin(a * 5 + r * 0.021) * r * 0.045 + Math.sin(a * 3 - r * 0.012) * r * 0.03;
        points.push([500 + Math.cos(a) * k, 640 + Math.sin(a) * k]);
      }
      return polygon(points);
    };
    for (let i = 11; i >= 0; i--) {
      const r = 200 + i * 68;
      p.stroke(wobble(r), i % 2 ? "#6f2bb8" : "#ffe6fb", 24 - i * 0.9, i % 2 ? 0.35 : 1, i % 2 ? 0.72 : 0.9);
    }
    p.halftone("#4a1590", (x, y) => Math.hypot(x - 500, y - 640) / 1000 - 0.42, 16);
    p.shade(path("M-10-10H1010V400H-10Z"), p.linear(0, 0, 0, 400, [[0, "#4a1590"], [0.45, "rgba(74,21,144,.92)"], [1, "rgba(74,21,144,0)"]]));

    const orbit = (tilt: number, front: boolean) => {
      p.group(
        (ctx) => {
          ctx.translate(500, 640);
          ctx.rotate(tilt);
        },
        () => {
          const arc = path(`M-330 0A330 96 0 0 ${front ? 0 : 1} 330 0`);
          p.stroke(arc, "#3a0c6b", 24, 0);
          p.stroke(arc, "#ffffff", 11, 1);
        },
      );
    };
    const tilts = [-0.5, 0.55];
    for (const tilt of tilts) orbit(tilt, false);
    const orb = circle(500, 640, 178);
    p.fill(circle(500, 640, 190), "#3a0c6b", 0);
    p.fill(orb, p.radial(500, 640, 190, [[0, "#ffffff"], [0.3, "#f0b9ff"], [0.68, "#9b3fe0"], [1, "#3d0f80"]], 440, 570), 0.45);
    p.clip(orb, () => p.halftone("#2a0760", (x, y) => (x + y - 1190) / 260, 13));
    p.fill(path("M392 566C410 520 452 494 500 492 470 520 440 548 424 592 414 600 392 590 392 566Z"), "#ffffff", 1, 0.9);
    for (const tilt of tilts) orbit(tilt, true);
    for (const [x, y, r] of [
      [786, 480, 34],
      [222, 818, 26],
      [212, 466, 22],
      [782, 816, 30],
    ]) {
      p.fill(circle(x, y, r + 8), "#3a0c6b", 0);
      p.fill(circle(x, y, r), p.radial(x, y, r, [[0, "#ffffff"], [1, "#ffb3ec"]], x - r * 0.3, y - r * 0.3), 1);
    }

    for (let i = 0; i < 13; i++) {
      const x = i * 86 - 20;
      const tall = 120 + Math.abs(i - 6) * 36 + next() * 90;
      const lean = (next() - 0.5) * 70;
      const left: [number, number][] = [
        [x - 58, 1410],
        [x - 34 + lean * 0.7, 1397 - tall * 0.72],
        [x + lean, 1397 - tall],
        [x + 8, 1410],
      ];
      const right: [number, number][] = [
        [x + 8, 1410],
        [x + lean, 1397 - tall],
        [x + 36 + lean * 0.7, 1397 - tall * 0.66],
        [x + 62, 1410],
      ];
      p.fill(polygon(left), "#4f1a94", 0.55);
      p.fill(polygon(right), "#270850", 0.1);
    }
  },
};

const giratina: Scene = {
  title: "#fff0a0",
  print: "#d9ffe9",
  draw(p) {
    const next = random(487);
    p.backdrop(
      p.linear(0, 0, 0, H, [
        [0, "#04182c"],
        [0.35, "#0a4f63"],
        [0.62, "#1fa389"],
        [0.8, "#ffd98a"],
      ]),
      0.7,
    );
    for (let i = 0; i < 90; i++) p.fill(circle(next() * W, next() * 640, 1.5 + next() * 3), "#eafff5", 1, 0.9);

    // Aurora: thin strips hung from a wandering line, so they fold like cloth.
    const curtain = (base: number, sway: number, phase: number, tall: number, color: string) => {
      for (let i = 0; i < 125; i++) {
        const x = i * 8 + 4;
        const t = (x / W) * Math.PI * 2;
        const y = base + Math.sin(t * 1.1 + phase) * sway + Math.sin(t * 2.7 + phase * 2) * sway * 0.35;
        const length = tall * (0.7 + 0.3 * Math.sin(t * 6 + phase));
        const strip = path(`M${x - 4.5} ${y}h9v${-length}h-9Z`);
        const glow = 0.35 + 0.4 * Math.abs(Math.sin(t * 3.4 + phase));
        p.fill(strip, p.linear(0, y, 0, y - length, [[0, color], [0.25, color], [1, "rgba(120,255,210,0)"]]), 1, glow);
      }
    };
    curtain(560, 70, 0.4, 330, "#5cf0b4");
    curtain(690, 54, 2.2, 300, "#b7ff8a");

    p.fill(circle(720, 790, 150), "#fff1b8", 0.95);
    p.clip(circle(720, 790, 150), () => p.halftone("#ffb85c", (_, y) => (y - 770) / 190, 14));
    const comet = path("M250 390C420 300 620 230 900 190 640 290 450 370 286 446Z");
    p.fill(comet, p.linear(250, 420, 900, 190, [[0, "#fff6c8"], [0.4, "#ffd23f"], [1, "rgba(255,210,63,0)"]]), 1);
    p.fill(sparkle(262, 420, 74, 0.22), "#ffffff", 1);

    const peak = (x: number, top: number, half: number, lit: string, dark: string, snow: string, foil: number) => {
      const foot = 1410;
      const ridge: [number, number][] = [
        [x, top],
        [x + half * 0.1, top + (foot - top) * 0.2],
        [x - half * 0.06, top + (foot - top) * 0.42],
        [x + half * 0.14, top + (foot - top) * 0.7],
        [x, foot],
      ];
      p.fill(polygon([[x, top], [x - half, foot], [x, foot], ...ridge.slice(1, 4).reverse()]), lit, foil);
      p.fill(polygon([...ridge, [x + half, foot]]), dark, foil * 0.4);
      const cap = (foot - top) * 0.2;
      p.fill(
        polygon([
          [x, top],
          [x - half * 0.2, top + cap],
          [x - half * 0.1, top + cap * 0.82],
          [x - half * 0.02, top + cap * 1.25],
          [x + half * 0.1, top + cap],
        ]),
        snow,
        0.9,
      );
      p.fill(polygon([[x, top], [x + half * 0.1, top + cap], [x + half * 0.16, top + cap * 0.76], [x + half * 0.21, top + cap * 1.02]]), "#a9e6d6", 0.6);
    };
    peak(150, 860, 380, "#3fb59a", "#1d7f74", "#eafff5", 0.5);
    peak(900, 900, 360, "#3fb59a", "#1d7f74", "#eafff5", 0.5);
    p.fill(cloud(780, 1080, 820, 130, 4), "#d6fff0", 0.45, 0.9);
    peak(470, 760, 470, "#1f9a80", "#0b5f5a", "#ffffff", 0.45);
    p.fill(cloud(120, 1170, 760, 140, 3), "#c2f5e2", 0.45, 0.92);
    peak(820, 1040, 380, "#12705f", "#07443f", "#d9fff0", 0.35);
    p.fill(cloud(560, 1270, 900, 130, 9), "#e9fff7", 0.4, 0.92);

    for (let i = 0; i < 17; i++) {
      const x = i * 64 - 10;
      const tall = 130 + next() * 110;
      const foot = 1410;
      for (let k = 0; k < 3; k++) {
        const y = foot - tall + k * tall * 0.24;
        const half = 26 + k * 13;
        p.fill(polygon([[x, y], [x - half, y + tall * 0.42], [x + half, y + tall * 0.42]]), i % 2 ? "#04302c" : "#062420", 0.03);
      }
    }
    p.fill(ground(1330, 8, 1, 0.5), "#031c19", 0);
  },
};

function polygonLine(line: [number, number][], offset: (t: number) => number) {
  const moved = line.map(([x, y], i): [number, number] => {
    const [ax, ay] = line[Math.max(0, i - 1)];
    const [bx, by] = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const o = offset(i / (line.length - 1));
    return [x + (-(by - ay) / len) * o, y + ((bx - ax) / len) * o];
  });
  return path("M" + moved.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L"));
}

const gengar: Scene = {
  title: "#ffd9ec",
  print: "#f3c4ff",
  draw(p) {
    const next = random(94);
    p.backdrop(
      p.linear(0, 0, 0, H, [
        [0, "#1b0638"],
        [0.4, "#5a1a8c"],
        [0.7, "#c23a92"],
        [1, "#ff8d6b"],
      ]),
      0.65,
    );
    p.halftone("#12032a", (_, y) => 0.75 - y / 620, 16);
    for (let i = 0; i < 46; i++) p.fill(circle(next() * W, next() * 640, 2 + next() * 3), "#ffd9ec", 1, 0.8);

    p.fill(circle(640, 470, 236), "#ff9fc4", 0.8, 0.22);
    const moon = path("M640 262A208 208 0 1 1 446 546 176 176 0 0 0 640 262Z");
    p.fill(moon, p.linear(500, 260, 820, 680, [[0, "#fff6e0"], [1, "#ffcf9a"]]), 1);
    p.clip(moon, () => p.halftone("#f59a7a", (x, y) => (x + y - 1130) / 360, 14));

    p.fill(cloud(180, 800, 760, 200, 2), "#8a35b0", 0.4, 0.9);
    p.fill(cloud(880, 860, 700, 200, 7), "#a8409f", 0.4, 0.9);

    const water = path(`M-10 930H${W + 10}V${H + 10}H-10Z`);
    p.fill(water, p.linear(0, 930, 0, H, [[0, "#d9508f"], [0.4, "#6a2090"], [1, "#1b0638"]]), 0.55);
    for (let i = 0; i < 26; i++) {
      const y = 950 + i * 13;
      const reach = 170 - i * 3.6;
      p.stroke(path(`M${640 - reach + next() * 60} ${y}H${640 + reach - next() * 60}`), "#ffd9b0", 5, 1, 0.62 - i * 0.018);
    }

    const bark = "#1a0730";
    const branch = (d: string, width: number) => p.stroke(path(d), bark, width, 0);
    p.fill(path("M40 1410C96 1180 60 980 104 760 122 660 88 560 40 470L84 452C140 540 172 640 160 770 146 960 214 1160 268 1410Z"), bark, 0);
    branch("M112 720C200 640 300 640 372 574", 24);
    branch("M250 640C300 600 310 560 300 510", 13);
    branch("M130 620C180 540 250 520 268 440", 16);
    p.fill(path("M960 1410C916 1240 948 1080 916 900 900 800 930 720 980 640L1020 690C980 760 968 820 978 900 996 1080 990 1240 1020 1410Z"), bark, 0);
    branch("M924 860C840 800 780 806 716 752", 20);
    branch("M812 796C780 750 776 720 790 680", 11);

    const lantern = (x: number, top: number, drop: number, size: number) => {
      const y = top + drop;
      p.stroke(path(`M${x} ${top}V${y - size * 0.7}`), bark, 5, 0);
      p.fill(circle(x, y, size * 1.9), "#ffb35c", 0.7, 0.26);
      const body = path("");
      body.roundRect(x - size * 0.56, y - size * 0.7, size * 1.12, size * 1.4, size * 0.4);
      p.stroke(body, bark, 11, 0);
      p.fill(body, p.radial(x, y, size, [[0, "#fff6d6"], [0.5, "#ffc65c"], [1, "#ff7a3d"]]), 1);
      p.stroke(path(`M${x - size * 0.5} ${y - size * 0.26}H${x + size * 0.5}M${x - size * 0.5} ${y + size * 0.26}H${x + size * 0.5}`), "#c2481f", 5, 0.2);
      p.fill(path(`M${x - size * 0.4} ${y - size * 0.92}H${x + size * 0.4}V${y - size * 0.68}H${x - size * 0.4}Z`), bark, 0);
    };
    lantern(330, 600, 150, 66);
    lantern(222, 660, 236, 48);
    lantern(772, 780, 128, 56);

    p.fill(cloud(120, 1130, 620, 130, 11), "#b14aa8", 0.35, 0.55);
    p.fill(cloud(880, 1170, 660, 140, 13), "#8f3aa8", 0.35, 0.6);
    const reeds: [number, number][] = [[-10, 1410]];
    for (let i = 0; i <= 26; i++) {
      reeds.push([i * 40 - 18, 1296 - Math.abs(Math.sin(i * 1.7)) * 18]);
      reeds.push([i * 40 + 4 + next() * 14, 1190 - next() * 80]);
    }
    reeds.push([1010, 1410]);
    p.fill(polygon(reeds), p.linear(0, 1100, 0, H, [[0, "#35105e"], [0.5, "#16062b"]]), 0.05);
  },
};

const lugia: Scene = {
  title: "#12305e",
  print: "#e4efff",
  draw(p) {
    const next = random(249);
    p.backdrop(
      p.linear(0, 0, 0, H, [
        [0, "#eef4fa"],
        [0.4, "#b4cbe4"],
        [0.75, "#5f86b8"],
        [1, "#1d3f73"],
      ]),
      0.85,
    );
    p.fill(circle(500, 520, 300), "#ffffff", 0.95, 0.75);
    p.halftone("#8fb0d4", (x, y) => 0.62 - Math.hypot(x - 500, y - 520) / 900, 17);
    for (let i = 0; i < 80; i++) {
      const x = next() * 1200 - 100;
      const y = next() * 1000;
      const l = 40 + next() * 90;
      p.stroke(path(`M${x} ${y}L${x - l * 0.45} ${y + l}`), "#ffffff", 4, 1, 0.75);
    }

    for (const side of [1, -1]) {
      p.group(
        (ctx) => {
          ctx.translate(500, 860);
          ctx.scale(side, 1);
        },
        () => {
          for (let i = 0; i < 8; i++) {
            const angle = 1.42 - i * 0.165;
            const length = 420 + Math.sin((i / 7) * Math.PI * 0.85) * 250;
            const feather = petal(length, 150, 0.95);
            p.group(
              (ctx) => ctx.rotate(angle),
              () => {
                p.stroke(feather, "#17386b", 11, 0);
                p.fill(
                  feather,
                  p.linear(0, 0, 0, -length, [
                    [0, "#a9bfdb"],
                    [0.45, "#e6eef7"],
                    [0.82, "#ffffff"],
                    [1, "#dbe7f4"],
                  ]),
                  0.55,
                );
                p.clip(feather, () => {
                  p.stroke(path(`M0 0V${-length * 0.86}`), "#8fa9cc", 6, 0.9);
                  p.fill(circle(0, -length - 26, 84), "#ff8d78", 0.8);
                });
              },
            );
          }
        },
      );
    }
    const core = path("M500 470C560 560 590 660 590 760 590 880 550 960 500 1020 450 960 410 880 410 760 410 660 440 560 500 470Z");
    p.stroke(core, "#17386b", 12, 0);
    p.fill(core, p.linear(0, 470, 0, 1020, [[0, "#ffffff"], [0.6, "#dfe9f5"], [1, "#9ab4d6"]]), 0.6);
    p.fill(path("M500 640 548 740 500 900 452 740Z"), "#ff8d78", 0.8);
    p.fill(path("M500 690 524 742 500 830 476 742Z"), "#ffe3c4", 1);

    const eddies: [number, number, string, number][] = [
      [520, 150, "#2c5a96", 0.35],
      [410, 112, "#4a82c4", 0.6],
      [300, 78, "#1a3e74", 0.3],
      [196, 48, "#a9d2f5", 1],
      [96, 22, "#12305e", 0.2],
    ];
    p.fill(ground(1090, 18, 1.2, 0.3), "#1d4a86", 0.25);
    for (const [rx, ry, color, foil] of eddies) {
      p.fill(path(`M${500 - rx} 1190a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`), color, foil);
    }
    p.fill(ground(1296, 14, 1.7, 1.4), "#0c2550", 0.1);
    for (let i = 0; i < 26; i++) p.fill(circle(next() * W, 1010 + next() * 280, 4 + next() * 9), "#ffffff", 0.9, 0.9);
  },
};

const gardevoir: Scene = {
  title: "#6b1f7a",
  print: "#ffffff",
  draw(p) {
    const next = random(282);
    p.backdrop(
      p.linear(0, 0, 0, H, [
        [0, "#ffdcec"],
        [0.4, "#ffc0dd"],
        [0.75, "#d6a3f2"],
        [1, "#9d8cf2"],
      ]),
      0.8,
    );
    for (let i = 5; i >= 0; i--) p.stroke(circle(500, 560, 190 + i * 52), "#ffffff", 10 - i, 1, 0.95 - i * 0.13);

    // One beam in, a fan of colour out.
    p.fill(path("M-20 236 446 500 456 560-20 300Z"), "#ffffff", 1, 0.9);
    const spectrum = ["#ff6f9f", "#ff9d6b", "#ffd76b", "#8fe39a", "#6cc9f7", "#8d8bf5", "#c07bf0"];
    spectrum.forEach((color, i) => {
      const from = 268 + i * 122 - 330;
      p.fill(path(`M500 600 ${from} 1310H${from + 126}Z`), color, 0.95, 0.94);
    });
    p.clip(path("M500 600-70 1310H1070Z"), () => p.halftone("#ffffff", (_, y) => (1010 - y) / 420, 15, 1));

    const left = path("M500 262 382 420 396 760 500 930Z");
    const right = path("M500 262 618 420 604 760 500 930Z");
    p.stroke(path("M500 262 382 420 396 760 500 930 604 760 618 420Z"), "#4a2a8c", 18, 0);
    p.fill(left, p.linear(380, 300, 500, 900, [[0, "#e8fbff"], [0.5, "#9fe0ff"], [1, "#7a8cf5"]]), 0.75);
    p.fill(right, p.linear(500, 300, 620, 900, [[0, "#b9d4ff"], [0.5, "#7f7df0"], [1, "#4f3bb5"]]), 0.5);
    p.fill(path("M500 262 382 420 500 470Z"), "#ffffff", 1, 0.85);
    p.fill(path("M500 262 618 420 500 470Z"), "#cfe0ff", 0.8, 0.8);
    p.fill(path("M396 760 500 710 500 930Z"), "#6a63d9", 0.4, 0.75);
    p.fill(path("M604 760 500 710 500 930Z"), "#3d2a96", 0.3, 0.75);

    for (let i = 0; i < 22; i++) {
      const x = 60 + next() * 880;
      const y = 200 + next() * 720;
      if (Math.abs(x - 500) < 170) continue;
      p.fill(sparkle(x, y, 12 + next() * 28), i % 3 ? "#ffffff" : "#fff0a8", 1);
    }
    for (let i = 0; i < 9; i++) {
      const x = i * 128 - 30;
      const tall = 90 + next() * 110;
      p.fill(polygon([[x - 44, 1410], [x - 26, 1330 - tall * 0.5], [x + 6, 1330 - tall], [x + 14, 1410]]), "#8f7bea", 0.6);
      p.fill(polygon([[x + 14, 1410], [x + 6, 1330 - tall], [x + 38, 1340 - tall * 0.4], [x + 54, 1410]]), "#5b43b8", 0.25);
    }
    p.fill(ground(1306, 10, 1.4, 2.2), "#4a3399", 0.15);
  },
};

const magikarp: Scene = {
  title: "#fff0c4",
  print: "#d5fbff",
  draw(p) {
    const next = random(129);
    p.backdrop(p.linear(0, 0, 1000, H, [[0, "#0a5f86"], [0.5, "#0f8fa6"], [1, "#0a6a8c"]]), 0.6);
    for (let i = 0; i < 46; i++) {
      const x = next() * W;
      const y = next() * H;
      const r = 50 + next() * 90;
      p.stroke(
        path(`M${x - r} ${y}C${x - r} ${y - r * 0.8} ${x + r * 0.7} ${y - r} ${x + r} ${y}S${x - r * 0.4} ${y + r} ${x - r} ${y}`),
        "#5fd3dd",
        6,
        1,
        0.34,
      );
    }
    for (const [x, y, n] of [
      [500, 660, 7],
      [130, 1080, 4],
      [900, 250, 4],
    ]) {
      for (let i = 1; i <= n; i++) p.stroke(circle(x, y, i * 74), "#c9f7f7", 10 - i, 1, 0.85 - i * 0.09);
    }

    const pad = (x: number, y: number, r: number, turn: number, tone: string) => {
      const shape = path(`M0 0L${r} ${-r * 0.16}A${r} ${r} 0 1 0 ${r} ${r * 0.16}Z`);
      p.group((ctx) => { ctx.translate(x + 14, y + 20); ctx.rotate(turn); }, () => p.fill(shape, "#053f5a", 0, 0.55));
      p.group((ctx) => { ctx.translate(x, y); ctx.rotate(turn); }, () => {
        p.fill(shape, tone, 0.2);
        p.clip(shape, () => {
          for (let i = 0; i < 11; i++) {
            const a = 0.4 + i * 0.54;
            p.stroke(path(`M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}`), "#a8e07a", 4, 0.5, 0.7);
          }
        });
      });
    };
    pad(880, 1120, 170, 2.4, "#2f9b57");
    pad(720, 1262, 110, 0.6, "#48b566");
    pad(96, 330, 140, -0.6, "#2f9b57");

    const koi = (points: [number, number][], girth: number, base: string, patch: string, seed: number) => {
      const spots = random(seed);
      const line = spline(points, 20);
      const shape = ribbon(line, (t) => {
        const head = 0.24;
        if (t < head) return girth * 0.92 * Math.sqrt(1 - Math.pow(1 - t / head, 2.2));
        return girth * 0.92 * (1 - 0.86 * Math.pow((t - head) / (1 - head), 1.35));
      });
      const [tx, ty] = line[line.length - 1];
      const [qx, qy] = line[line.length - 6];
      const tail = Math.atan2(ty - qy, tx - qx);
      const fins = [0.3, 0.58].flatMap((t) => {
        const i = Math.floor(t * line.length);
        const turn = Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0]);
        return [1, -1].map((side) => ({ x: line[i][0], y: line[i][1], turn: turn + side * 1.02, size: girth * (t < 0.4 ? 0.98 : 0.6) }));
      });
      p.group((ctx) => ctx.translate(26, 38), () => p.fill(shape, "#053f5a", 0, 0.5));
      const fin = (x: number, y: number, turn: number, length: number, wide: number) =>
        p.group((ctx) => { ctx.translate(x, y); ctx.rotate(turn + Math.PI / 2); }, () => {
          const f = petal(length, wide, 1.02);
          p.fill(f, patch, 0.85, 0.92);
          p.clip(f, () => {
            for (let i = -3; i <= 3; i++) p.stroke(path(`M0 0L${i * wide * 0.17} ${-length * 1.05}`), "#fff3d6", 4, 1, 0.7);
          });
        });
      for (const f of fins) fin(f.x, f.y, f.turn, f.size, f.size * 0.7);
      for (const turn of [-0.42, 0.42]) fin(tx, ty, tail + turn, girth * 1.35, girth * 0.72);
      p.stroke(shape, "#7a1408", 9, 0);
      p.fill(shape, base, 0.5);
      p.clip(shape, () => {
        for (let i = 0; i < 6; i++) {
          const at = line[Math.floor((0.04 + i * 0.16 + spots() * 0.05) * (line.length - 1))];
          p.fill(circle(at[0] + (spots() - 0.5) * girth * 0.7, at[1] + (spots() - 0.5) * girth * 0.7, girth * (0.26 + spots() * 0.2)), patch, 0.65);
        }
        for (let i = 10; i < line.length - 4; i += 5) {
          const [x, y] = line[i];
          const turn = Math.atan2(line[i + 1][1] - y, line[i + 1][0] - x);
          p.group((ctx) => { ctx.translate(x, y); ctx.rotate(turn); }, () => {
            for (let k = -3; k <= 3; k++) p.stroke(path(`M0 ${k * 24 - 12}q-15 12 0 24`), "#c22a10", 3, 0.9, 0.36);
          });
        }
        p.stroke(polygonLine(line, () => 0), "#fff3d6", 7, 1, 0.75);
      });
      const [hx, hy] = line[7];
      const head = Math.atan2(line[8][1] - hy, line[8][0] - hx);
      for (const side of [1, -1]) {
        const ex = hx - Math.sin(head) * girth * 0.27 * side;
        const ey = hy + Math.cos(head) * girth * 0.27 * side;
        p.fill(circle(ex, ey, girth * 0.07), "#2a0803", 0);
        p.fill(circle(ex - 2, ey - 3, girth * 0.024), "#ffffff", 1);
      }
    };
    koi([[690, 330], [560, 440], [430, 600], [440, 800], [580, 960]], 218, "#fff8ec", "#e2341d", 4);
    koi([[250, 1160], [330, 1040], [300, 890], [210, 780]], 120, "#ffb52e", "#fff1c9", 9);
    koi([[840, 560], [800, 690], [830, 830], [900, 930]], 108, "#ff7a2b", "#ffe2b0", 15);

    for (let i = 0; i < 22; i++) p.fill(circle(next() * W, next() * H, 5 + next() * 10), "#eaffff", 1, 0.8);
    p.shade(
      path(`M-10 1180H${W + 10}V${H + 10}H-10Z`),
      p.linear(0, 1180, 0, H, [[0, "rgba(4,50,76,0)"], [1, "rgba(4,50,76,.85)"]]),
    );
  },
};

const machamp: Scene = {
  title: "#fff0c9",
  print: "#ffd9a3",
  draw(p) {
    const next = random(68);
    p.backdrop(p.linear(0, 0, 0, H, [[0, "#5c1c10"], [0.3, "#b8452a"], [0.62, "#ffa552"], [1, "#ffd58a"]]), 0.7);
    p.fill(rays(470, 930, 1400, 44, 0.03), "#ffc26e", 0.95, 0.42);
    p.halftone("#421008", (_, y) => 0.72 - y / 560, 16);

    const mesa = (x: number, top: number, wide: number, tone: string, shade: string, foil: number) => {
      p.fill(
        polygon([
          [x - wide, 1410],
          [x - wide * 0.66, top + 70],
          [x - wide * 0.6, top],
          [x + wide * 0.6, top - 12],
          [x + wide * 0.68, top + 60],
          [x + wide, 1410],
        ]),
        tone,
        foil,
      );
      p.fill(polygon([[x + wide * 0.18, top - 6], [x + wide * 0.6, top - 12], [x + wide * 0.68, top + 60], [x + wide, 1410], [x + wide * 0.3, 1410]]), shade, foil * 0.5);
      for (let i = 1; i < 5; i++) {
        const y = top + 34 + i * 62;
        p.stroke(path(`M${x - wide * 0.72} ${y}Q${x} ${y + 16} ${x + wide * 0.74} ${y - 6}`), shade, 8, 0.1, 0.6);
      }
    };
    mesa(110, 690, 230, "#c9603a", "#8f3a20", 0.35);
    mesa(890, 640, 250, "#c9603a", "#8f3a20", 0.35);

    const trail = path("M1040 60C900 200 700 480 560 830L380 900 366 800C560 520 800 240 1010 20Z");
    p.fill(trail, p.linear(1040, 40, 440, 880, [[0, "rgba(255,190,90,0)"], [0.5, "#ff9a3a"], [1, "#fff1c0"]]), 0.9);
    p.stroke(path("M930 190C770 380 640 600 530 800M990 90C800 260 600 520 470 760"), "#fff3cf", 9, 1, 0.8);

    const burst: [number, number][] = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + 0.1;
      const r = i % 2 ? 150 : 236 + (i % 4 ? 0 : 74);
      burst.push([470 + Math.cos(a) * r, 930 + Math.sin(a) * r]);
    }
    p.stroke(polygon(burst), "#3d1003", 24, 0);
    p.fill(polygon(burst), "#ffcf4d", 1);
    p.group(
      (ctx) => {
        ctx.translate(470, 930);
        ctx.scale(0.68, 0.68);
        ctx.translate(-470, -930);
      },
      () => p.fill(polygon(burst), "#fff8e0", 1),
    );

    const rock = (x: number, y: number, r: number) => {
      const points: [number, number][] = [];
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + next() * 0.4;
        const k = r * (0.78 + next() * 0.3);
        points.push([x + Math.cos(a) * k, y + Math.sin(a) * k]);
      }
      p.stroke(polygon(points), "#2f0f02", 12, 0);
      p.fill(polygon(points), "#8a4120", 0.1);
      const c: [number, number] = [x - r * 0.12, y - r * 0.16];
      points.forEach((point, i) => {
        const tone = ["#b9683a", "#9c5029", "#6e2f13", "#54210b", "#6e2f13", "#9c5029", "#cf8450"][i % 7];
        p.fill(polygon([c, point, points[(i + 1) % n]]), tone, i % 7 === 6 ? 0.5 : 0.12);
      });
    };
    rock(470, 912, 104);
    for (const [x, y, r] of [
      [150, 520, 62],
      [300, 400, 38],
      [120, 900, 70],
      [820, 880, 78],
      [700, 1090, 46],
      [232, 1096, 52],
      [900, 1070, 34],
      [600, 640, 28],
      [330, 660, 30],
      [480, 330, 24],
    ]) {
      rock(x, y, r);
    }

    const crag: [number, number][] = [[-10, 1410]];
    for (let i = 0; i <= 14; i++) crag.push([i * 74 - 16, 1190 + (i % 2 ? 44 : -10) + next() * 40 - Math.abs(i - 7) * 8]);
    crag.push([1010, 1410]);
    p.fill(polygon(crag), p.linear(0, 1120, 0, H, [[0, "#6b2a10"], [1, "#2a0c02"]]), 0.05);
    p.stroke(path("M470 1200 444 1250 482 1300 456 1397M444 1250 350 1292 310 1360M482 1300 580 1328 630 1397"), "#ffb14d", 9, 1);
  },
};

export const scenes: Record<string, Scene> = {
  "charizard-ex-151": charizard,
  "blastoise-base": blastoise,
  "umbreon-vmax-evolving-skies": umbreon,
  "pikachu-151": pikachu,
  "venusaur-ex-151": venusaur,
  "mewtwo-base": mewtwo,
  "giratina-v-lost-origin": giratina,
  "gengar-vmax-fusion-strike": gengar,
  "lugia-v-silver-tempest": lugia,
  "gardevoir-ex-scarlet-violet": gardevoir,
  "magikarp-paldea-evolved": magikarp,
  "machamp-base": machamp,
};
