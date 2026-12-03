import React, {useLayoutEffect} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {RobloxSkybox} from '../components/RobloxSkybox';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {RobloxTown} from '../scene/RobloxTown';
import type {OutfitId} from '../assets/catalog';

const FixedCamera: React.FC<{
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}> = ({pos, lookAt, fov}) => {
  const {camera, gl, scene} = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    if ('fov' in camera && typeof camera.fov === 'number') {
      (camera as {fov: number}).fov = fov;
    }
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
  }, [camera, gl, scene, pos[0], pos[1], pos[2], lookAt[0], lookAt[1], lookAt[2], fov]);
  return null;
};

const OUTFIT_ROW_BACK: OutfitId[] = [
  'Mayor_Tuxedo',
  'Police_Blue',
  'Doctor_LabCoat',
  'Chef_Checkered',
  'Pilot_Captain',
];

const OUTFIT_ROW_FRONT: OutfitId[] = [
  'Street_Hoodie_Green',
  'School_Blazer_Girl',
  'Worker_HiVis',
  'Casual_GreyHoodie',
  'Waiter_Vest',
];

/** 1920x1080 wide studio 3D showcase of 10 blank-headed outfits (ZERO text) */
export const ShowcaseOutfitsWide: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#7cc4fa'}}>
      <ThreeCanvas width={width} height={height} shadows camera={{position: [0, 5.2, 16.5], fov: 40}} gl={{antialias: true}}>
        <FixedCamera pos={[0, 5.2, 16.5]} lookAt={[0, 3.3, -1.0]} fov={40} />
        <RobloxSkybox mode="day" driftSpeed={0} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <planeGeometry args={[120, 120]} />
          <NoiseMaterial kind="grass" color="#5ca84f" repeat={[26, 26]} bumpScale={0.14} roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.1, 1.5]} receiveShadow>
          <boxGeometry args={[20, 0.2, 5.5]} />
          <NoiseMaterial kind="concrete" color="#d4dbe5" repeat={[10, 3]} bumpScale={0.1} roughness={0.86} />
        </mesh>
        <mesh position={[0, 1.15, -3.2]} receiveShadow castShadow>
          <boxGeometry args={[20, 2.3, 4.2]} />
          <NoiseMaterial kind="concrete" color="#c4ccd8" repeat={[10, 2]} bumpScale={0.1} roughness={0.86} />
        </mesh>

        {OUTFIT_ROW_BACK.map((outfit, i) => (
          <RobloxSeedCharacter
            key={outfit}
            outfit={outfit}
            hair={null}
            face={null}
            pose="idle"
            phaseOffset={i * 0.4}
            position={[(i - 2) * 3.5, 2.3, -3.1]}
            rotation={[0, (2 - i) * 0.08, 0]}
          />
        ))}
        {OUTFIT_ROW_FRONT.map((outfit, i) => (
          <RobloxSeedCharacter
            key={outfit}
            outfit={outfit}
            hair={null}
            face={null}
            pose="idle"
            phaseOffset={i * 0.6}
            position={[(i - 2) * 3.5, 0.2, 1.4]}
            rotation={[0, (2 - i) * 0.08, 0]}
          />
        ))}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/**
 * 1080x1920 9:16 zero-text showcase stills (all cameras positioned cleanly on open boulevard z <= 8.2):
 * frame 0: 4 Seeded Characters — Open Day Studio Stage + Painted Clouds
 * frame 1: 3 Seeded Characters — Night Street + Starry Moonlit Skybox
 * frame 2: Wide Daytime 3D Town Boulevard Shot (City Hall + Hospital + Trees + Citizens)
 * frame 3: Golden Sunset 3D Town Plaza Shot
 */
export const ShowcaseStillsPortrait: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  if (frame === 0) {
    // 4 distinct seeded characters on clean elevated stage with full Day cloud skybox visible!
    return (
      <AbsoluteFill style={{backgroundColor: '#7cc4fa'}}>
        <ThreeCanvas width={width} height={height} shadows camera={{position: [0, 4.8, 17.5], fov: 44}} gl={{antialias: true}}>
          <FixedCamera pos={[0, 4.8, 17.5]} lookAt={[0, 4.0, -1.0]} fov={44} />
          <RobloxSkybox mode="day" driftSpeed={0} />

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
            <planeGeometry args={[120, 120]} />
            <NoiseMaterial kind="grass" color="#5ca84f" repeat={[26, 26]} bumpScale={0.14} roughness={0.94} />
          </mesh>
          <mesh position={[0, 0.1, 1.8]} receiveShadow>
            <boxGeometry args={[12, 0.2, 5.2]} />
            <NoiseMaterial kind="concrete" color="#d4dbe5" repeat={[6, 3]} bumpScale={0.1} roughness={0.86} />
          </mesh>
          <mesh position={[0, 1.35, -3.0]} receiveShadow castShadow>
            <boxGeometry args={[11, 2.7, 3.8]} />
            <NoiseMaterial kind="concrete" color="#c4ccd8" repeat={[5, 2]} bumpScale={0.1} roughness={0.86} />
          </mesh>

          <RobloxSeedCharacter outfit="Mayor_Tuxedo" hair="Brown_Floof" face="smug" skinColor="#F5DEC9" pose="talk" position={[-2.1, 2.7, -3.0]} rotation={[0, 0.16, 0]} />
          <RobloxSeedCharacter outfit="Police_Blue" hair="Bacon_Brown" face="angry" skinColor="#E6B891" pose="point" position={[2.1, 2.7, -3.0]} rotation={[0, -0.16, 0]} />

          <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Black_Messy_Anime" face="bigSmile" skinColor="#E6B891" pose="walk" phaseOffset={0.25} position={[-2.0, 0.2, 1.8]} rotation={[0, 0.14, 0]} />
          <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="happy" skinColor="#F5DEC9" pose="wave" phaseOffset={0.5} position={[2.0, 0.2, 1.8]} rotation={[0, -0.14, 0]} />
        </ThreeCanvas>
      </AbsoluteFill>
    );
  }

  if (frame === 1) {
    // Atmospheric Night street with starry skybox + moonlit clouds + glowing lamps + 3 characters
    return (
      <AbsoluteFill style={{backgroundColor: '#0c1630'}}>
        <ThreeCanvas width={width} height={height} shadows camera={{position: [-6.5, 4.2, 7.2], fov: 48}} gl={{antialias: true}}>
          <FixedCamera pos={[-6.5, 4.2, 7.2]} lookAt={[-1.0, 4.5, -6.5]} fov={48} />
          <RobloxTown mood="night" hideSigns />

          <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Black_Messy_Anime" face="scared" skinColor="#E6B891" pose="shocked" position={[-3.2, 0.2, -5.6]} rotation={[0, 0.2, 0]} />
          <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Brown_Floof" face="woah" skinColor="#F5DEC9" pose="walk" phaseOffset={0.35} position={[-0.3, 0.2, -5.4]} rotation={[0, -0.12, 0]} />
          <RobloxSeedCharacter outfit="Police_Dark" hair="Bacon_Brown" face="angry" skinColor="#D9A173" pose="point" position={[2.6, 0.2, -6.0]} rotation={[0, -0.35, 0]} />
        </ThreeCanvas>
      </AbsoluteFill>
    );
  }

  if (frame === 2) {
    // Wide Daytime 3D Town Boulevard shot (open corridor z=4.5 looking along Main Street & City Hall!)
    return (
      <AbsoluteFill style={{backgroundColor: '#7cc4fa'}}>
        <ThreeCanvas width={width} height={height} shadows camera={{position: [-14.0, 5.8, 5.2], fov: 50}} gl={{antialias: true}}>
          <FixedCamera pos={[-14.0, 5.8, 5.2]} lookAt={[2.0, 5.2, -10.5]} fov={50} />
          <RobloxTown mood="day" hideSigns />

          <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Blonde_Bob" face="happy" skinColor="#F2CCA8" pose="walk" position={[-8.5, 0.2, -5.5]} rotation={[0, 0.7, 0]} />
          <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="bigSmile" skinColor="#E6B891" pose="wave" phaseOffset={0.3} position={[-3.2, 0.2, -5.8]} rotation={[0, -0.4, 0]} />
          <RobloxSeedCharacter outfit="Businessman_Suit" hair="Brown_Floof" face="smug" skinColor="#F5DEC9" pose="talk" position={[1.5, 1.0, -9.8]} rotation={[0, -0.35, 0]} />
          <RobloxSeedCharacter outfit="Police_Blue" hair="Black_Messy_Anime" face="neutral" skinColor="#D9A173" pose="idle" position={[5.2, 0.2, -5.8]} rotation={[0, -0.5, 0]} />
        </ThreeCanvas>
      </AbsoluteFill>
    );
  }

  // frame 3: Golden Sunset town plaza (clean open camera at z=7.6!)
  return (
    <AbsoluteFill style={{backgroundColor: '#f4a261'}}>
      <ThreeCanvas width={width} height={height} shadows camera={{position: [5.5, 4.6, 7.6], fov: 48}} gl={{antialias: true}}>
        <FixedCamera pos={[5.5, 4.6, 7.6]} lookAt={[-1.0, 4.8, -8.5]} fov={48} />
        <RobloxTown mood="golden" hideSigns />

        <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Black_Messy_Anime" face="laugh" skinColor="#E6B891" pose="wave" position={[-3.2, 0.2, -5.2]} rotation={[0, 0.38, 0]} />
        <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Brown_Floof" face="bigSmile" skinColor="#F5DEC9" pose="talk" phaseOffset={0.3} position={[-0.4, 0.2, -5.0]} rotation={[0, 0.22, 0]} />
        <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Blonde_Bob" face="happy" skinColor="#F2CCA8" pose="wave" phaseOffset={0.7} position={[2.4, 0.2, -5.4]} rotation={[0, -0.15, 0]} />
        <RobloxSeedCharacter outfit="Mayor_Tuxedo" hair="Bacon_Brown" face="shocked" skinColor="#F5DEC9" pose="shocked" position={[-0.5, 1.0, -9.8]} rotation={[0, 0.2, 0]} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
