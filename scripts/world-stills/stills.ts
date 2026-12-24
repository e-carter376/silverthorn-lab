/**
 * Paints a still of every landscape. The catalog shows them as windows behind the cards, and
 * devices without 3D see them instead of the live ones.
 *
 * After changing a landscape, run `npm run dev` and open /scripts/world-stills/. Click each picture
 * to save it, and move the files to public/worlds.
 */
import { NoToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { typeOrder } from "../../src/data/types.ts";
import { CAMERA_Z } from "../../src/three/world/atmosphere.ts";
import { worldBuilders } from "../../src/three/world/index.ts";

/** The moment to capture, in seconds. */
const MOMENT = 6;

const formats = [
  { suffix: "", width: 1760, height: 990, dot: 7.4 },
  { suffix: "-small", width: 640, height: 736, dot: 7 },
];

const canvas = document.createElement("canvas");
const gl = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
gl.toneMapping = NoToneMapping;

for (const type of typeOrder) {
  const { group, atmosphere, arrange, update } = worldBuilders[type]();
  const scene = new Scene();
  scene.add(group);
  for (const { suffix, width, height, dot } of formats) {
    gl.setSize(width, height, false);
    const camera = new PerspectiveCamera(26, width / height, 0.5, 140);
    camera.position.z = CAMERA_Z;
    // The sun sits a little above the middle, where the card covers its centre.
    camera.setViewOffset(width, height, 0, height * 0.02, width, height);
    arrange?.(width / height);
    atmosphere.uTime.value = MOMENT;
    atmosphere.uResolution.value.set(width, height);
    atmosphere.uDot.value = dot;
    atmosphere.uMelt.value.set(-2, -1);
    update?.(MOMENT, 0);
    gl.render(scene, camera);

    const picture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.8));
    if (!picture) continue;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(picture);
    link.download = `${type}${suffix}.webp`;
    link.append(Object.assign(new Image(), { src: link.href, alt: link.download }));
    document.body.append(link);
  }
}
document.title = "Landscape stills are ready";
