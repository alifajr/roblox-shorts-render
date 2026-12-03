import React, {useLayoutEffect} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {RobloxSkybox, type SkyMode} from '../components/RobloxSkybox';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {createCharacterFromSeed, type FaceId} from '../assets/catalog';

const CameraRig: React.FC<{x: number; y: number; z: number}> = ({x, y, z}) => {
  const {camera, gl, scene} = useThree();
  useLayoutEffect(() => {
    camera.position.set(x, y, z);
    camera.lookAt(0, 3.3, -0.6);
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
  }, [camera, gl, scene, x, y, z]);
  return null;
};

const TownStage: React.FC = () => {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <NoiseMaterial kind="grass" color="#5ca84f" repeat={[20, 20]} bumpScale={0.14} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.05, 1.5]} receiveShadow>
        <boxGeometry args={[16, 0.1, 6]} />
        <NoiseMaterial kind="concrete" color="#cfd5de" repeat={[6, 2]} bumpScale={0.1} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.35, -3.2]} receiveShadow castShadow>
        <boxGeometry args={[12, 2.7, 3.6]} />
        <NoiseMaterial kind="concrete" color="#b9c2cf" repeat={[4, 1]} bumpScale={0.1} roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.06, -8]} receiveShadow>
        <boxGeometry args={[40, 0.08, 6]} />
        <NoiseMaterial kind="asphalt" color="#3c404a" repeat={[14, 2]} bumpScale={0.14} roughness={0.92} />
      </mesh>
      <mesh position={[-7, 5, -15]} castShadow receiveShadow>
        <boxGeometry args={[6, 10, 5]} />
        <NoiseMaterial kind="brick" color="#e07a5f" repeat={[3, 4]} bumpScale={0.12} roughness={0.82} />
      </mesh>
      <mesh position={[0, 6.5, -16]} castShadow receiveShadow>
        <boxGeometry args={[6.5, 13, 5]} />
        <NoiseMaterial kind="stucco" color="#f2cc8f" repeat={[3, 5]} bumpScale={0.1} roughness={0.82} />
      </mesh>
      <mesh position={[7.5, 5.5, -15]} castShadow receiveShadow>
        <boxGeometry args={[6, 11, 5]} />
        <NoiseMaterial kind="brick" color="#81b29a" repeat={[3, 4]} bumpScale={0.12} roughness={0.82} />
      </mesh>
    </group>
  );
};

export const RobloxShowcase: React.FC<{skyMode?: SkyMode}> = ({skyMode}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const activeSky: SkyMode = skyMode ?? (frame < 90 ? 'day' : 'night');
  const camX = Math.sin((frame / 180) * Math.PI * 2) * 0.9;
  const camZ = interpolate(frame, [0, 180], [18.5, 17.2]);

  const mayorFace: FaceId = frame < 90 ? 'smug' : 'woah';
  const citizenSeed = createCharacterFromSeed(42, {
    outfit: 'Street_Hoodie_Green',
    hair: 'Black_Messy_Anime',
    face: frame < 90 ? 'bigSmile' : 'scared',
  });

  return (
    <AbsoluteFill style={{backgroundColor: activeSky === 'night' ? '#0c1630' : '#87CEEB'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camX, 5.4, camZ], fov: 44}}
        gl={{antialias: true}}
      >
        <CameraRig x={camX} y={5.4} z={camZ} />
        <RobloxSkybox mode={activeSky} />
        <TownStage />

        <RobloxSeedCharacter
          outfit="Mayor_Tuxedo"
          hair="Brown_Floof"
          face={mayorFace}
          skinColor="#F5DEC9"
          pose="talk"
          position={[-2.15, 2.7, -3.0]}
          rotation={[0, 0.16, 0]}
        />
        <RobloxSeedCharacter
          outfit="Police_Blue"
          hair="Bacon_Brown"
          face="angry"
          skinColor="#E6B891"
          pose="point"
          phaseOffset={0.4}
          position={[2.15, 2.7, -3.0]}
          rotation={[0, -0.16, 0]}
        />
        <RobloxSeedCharacter
          outfit={citizenSeed.outfit}
          hair={citizenSeed.hair}
          face={citizenSeed.face}
          skinColor={citizenSeed.skinColor}
          pose="walk"
          position={[-1.95, 0, 1.8]}
          rotation={[0, 0.12, 0]}
        />
        <RobloxSeedCharacter
          outfit="Doctor_LabCoat"
          hair="Blonde_Bob"
          face="happy"
          skinColor="#F2CCA8"
          pose="wave"
          phaseOffset={0.2}
          position={[1.95, 0, 1.8]}
          rotation={[0, -0.12, 0]}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
