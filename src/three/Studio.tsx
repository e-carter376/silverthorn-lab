import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { BoxGeometry, Color, Mesh, MeshBasicMaterial, PMREMGenerator, Scene } from "three";

/**
 * Softboxes sit about 30 degrees either side of the camera. A small tilt of the front card sweeps
 * one across its gloss, while cards turned further away miss them and keep their colour.
 */
const softboxes: { size: [number, number]; at: [number, number, number]; power: number }[] = [
  { size: [7, 2.4], at: [0, 7.5, 5], power: 8 },
  { size: [1.3, 9], at: [-4.8, 1, 8.6], power: 6 },
  { size: [1.8, 8], at: [5.4, 0.5, 8.2], power: 4.5 },
  { size: [9, 1.2], at: [0, -7, 5], power: 2.5 },
  { size: [5, 5], at: [-3, 5, -8], power: 3 },
];

/** Lights the scene with a reflection map built in code, so no image has to be downloaded. */
export function Studio() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const room = new Scene();
    room.background = new Color(0.5, 0.52, 0.58);
    const box = new BoxGeometry(1, 1, 0.1);
    const panels = softboxes.map(({ size, at, power }) => {
      const material = new MeshBasicMaterial({ color: new Color(power, power, power) });
      const panel = new Mesh(box, material);
      panel.scale.set(size[0], size[1], 1);
      panel.position.set(...at);
      panel.lookAt(0, 0, 0);
      room.add(panel);
      return material;
    });
    const generator = new PMREMGenerator(gl);
    const target = generator.fromScene(room, 0.02);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      generator.dispose();
      box.dispose();
      for (const material of panels) material.dispose();
    };
  }, [gl, scene]);

  return <directionalLight position={[2.5, 5, 6]} intensity={1.6} />;
}
