
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";

const CHARACTERS = "ILOVEYOU";

const COUNT = 2800;
const ENTRANCE_DURATION = 2.8;

type CharacterData = {
  start: [number, number, number];
  target: [number, number, number];
  character: string;
  size: number;
  opacity: number;
  color: THREE.Color;
  delay: number;
  drift: number;
};

function CharacterField() {
  const sprites = useRef<(THREE.Sprite | null)[]>([]);

  const characters = useMemo<CharacterData[]>(() => {
    return Array.from({ length: COUNT }, () => {
      const target: [number, number, number] = [
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 12,
      ];

      const angle = Math.random() * Math.PI * 2;
      const distance = 18 + Math.random() * 18;

      const start: [number, number, number] = [
        target[0] + Math.cos(angle) * distance,
        target[1] + Math.sin(angle) * distance,
        target[2] + (Math.random() - 0.5) * 10,
      ];

      return {
        start,
        target,
        character:
          CHARACTERS[
            Math.floor(Math.random() * CHARACTERS.length)
          ],
        size: 0.12 + Math.random() * 0.12,
        opacity: 0.2 + Math.random() * 0.7,
        color: new THREE.Color().setHSL(
          0.92 + Math.random() * 0.07,
          0.7,
          0.55 + Math.random() * 0.2
        ),
        delay: Math.random() * 1.1,
        drift: Math.random() * Math.PI * 2,
      };
    });
  }, []);

  const textures = useMemo(() => {
    const result = new Map<string, THREE.CanvasTexture>();

    for (const character of CHARACTERS) {
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 128;

      const ctx = canvas.getContext("2d")!;

      ctx.clearRect(0, 0, 128, 128);
      ctx.font = "bold 90px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "white";
      ctx.fillText(character, 64, 66);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;

      result.set(character, texture);
    }

    return result;
  }, []);

  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;

    characters.forEach((item, index) => {
      const sprite = sprites.current[index];
      if (!sprite) return;

      const localTime = Math.max(
        0,
        elapsed - item.delay
      );

      const progress = Math.min(
        localTime / ENTRANCE_DURATION,
        1
      );

      // Smooth deceleration as characters reach their positions.
      const eased = 1 - Math.pow(1 - progress, 3);

      const x =
        item.start[0] +
        (item.target[0] - item.start[0]) * eased;

      const y =
        item.start[1] +
        (item.target[1] - item.start[1]) * eased;

      const z =
        item.start[2] +
        (item.target[2] - item.start[2]) * eased;

      // Gentle floating motion after arrival.
      const floatAmount = progress * 0.12;
      const floatX =
        Math.sin(elapsed * 0.55 + item.drift) * floatAmount;
      const floatY =
        Math.cos(elapsed * 0.45 + item.drift) * floatAmount;

      sprite.position.set(
        x + floatX,
        y + floatY,
        z
      );

      const material = sprite.material as THREE.SpriteMaterial;
      material.opacity =
        item.opacity *
        Math.min(1, progress * 2.5);
    });
  });

  return (
    <group>
      {characters.map((item, index) => (
        <sprite
          key={index}
          ref={(sprite) => {
            sprites.current[index] = sprite;
          }}
          position={item.start}
          scale={[item.size, item.size, 1]}
        >
          <spriteMaterial
            map={textures.get(item.character)}
            color={item.color}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

export default function CharacterUniverse() {
  return (
    <div className="character-universe">
      <Canvas
        camera={{
          position: [0, 0, 12],
          fov: 55,
        }}
        dpr={[1, 1.5]}
        gl={{
          alpha: true,
          antialias: true,
        }}
      >
        <CharacterField />
      </Canvas>
    </div>
  );
}
