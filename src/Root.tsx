import React from 'react';
import {Composition} from 'remotion';
import {AuraLawShort, AURA_LAW_DURATION} from './scenes/AuraLawShort';
import {PartyLawShort, PARTY_LAW_DURATION} from './scenes/PartyLawShort';
import {SmileLawShort, SMILE_LAW_DURATION} from './scenes/SmileLawShort';
import {OneDollarLawShort, ONE_DOLLAR_LAW_DURATION} from './scenes/OneDollarLawShort';
import {FlowersInHerHairShort, FLOWERS_IN_HER_HAIR_DURATION} from './scenes/FlowersInHerHairShort';
import {SleepLawShort, SLEEP_LAW_DURATION} from './scenes/SleepLawShort';
import {ShorterLawShort, SHORTER_LAW_DURATION} from './scenes/ShorterLawShort';
import {MidnightCoinsShort, MIDNIGHT_COINS_DURATION} from './scenes/MidnightCoinsShort';
import {ShadowLawShort, SHADOW_LAW_DURATION} from './scenes/ShadowLawShort';
import {MomsLampShort, MOMS_LAMP_DURATION} from './scenes/MomsLampShort';
import {SharedDreamsShort, SHARED_DREAMS_DURATION} from './scenes/SharedDreamsShort';
import {DoctorNeverSleptShort, DOCTOR_NEVER_SLEPT_DURATION} from './scenes/DoctorNeverSleptShort';
import {ColorBanShort, COLOR_BAN_DURATION} from './scenes/ColorBanShort';
import {BottledVoicesShort, BOTTLED_VOICES_DURATION} from './scenes/BottledVoicesShort';
import {FiveNeighborsShort, FIVE_NEIGHBORS_DURATION} from './scenes/FiveNeighborsShort';
import {LanternLawShort, LANTERN_LAW_DURATION} from './scenes/LanternLawShort';
import {RobloxShowcase} from './scenes/RobloxShowcase';
import {ShowcaseOutfitsWide, ShowcaseStillsPortrait} from './scenes/ShowcaseStills';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AuraLawShort"
        component={AuraLawShort}
        durationInFrames={AURA_LAW_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PartyLawShort"
        component={PartyLawShort}
        durationInFrames={PARTY_LAW_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="OneDollarLawShort"
        component={OneDollarLawShort}
        durationInFrames={ONE_DOLLAR_LAW_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SmileLawShort"
        component={SmileLawShort}
        durationInFrames={SMILE_LAW_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FlowersInHerHairShort"
        component={FlowersInHerHairShort}
        durationInFrames={FLOWERS_IN_HER_HAIR_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SleepLawShort"
        component={SleepLawShort}
        durationInFrames={SLEEP_LAW_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ShorterLawShort"
        component={ShorterLawShort}
        durationInFrames={SHORTER_LAW_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MidnightCoinsShort"
        component={MidnightCoinsShort}
        durationInFrames={MIDNIGHT_COINS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ShadowLawShort"
        component={ShadowLawShort}
        durationInFrames={SHADOW_LAW_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MomsLampShort"
        component={MomsLampShort}
        durationInFrames={MOMS_LAMP_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SharedDreamsShort"
        component={SharedDreamsShort}
        durationInFrames={SHARED_DREAMS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DoctorNeverSleptShort"
        component={DoctorNeverSleptShort}
        durationInFrames={DOCTOR_NEVER_SLEPT_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ColorBanShort"
        component={ColorBanShort}
        durationInFrames={COLOR_BAN_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BottledVoicesShort"
        component={BottledVoicesShort}
        durationInFrames={BOTTLED_VOICES_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FiveNeighborsShort"
        component={FiveNeighborsShort}
        durationInFrames={FIVE_NEIGHBORS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LanternLawShort"
        component={LanternLawShort}
        durationInFrames={LANTERN_LAW_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="RobloxShowcase"
        component={RobloxShowcase}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ShowcaseOutfitsWide"
        component={ShowcaseOutfitsWide}
        durationInFrames={1}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="ShowcaseStillsPortrait"
        component={ShowcaseStillsPortrait}
        durationInFrames={4}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
