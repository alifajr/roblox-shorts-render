import React from 'react';
import {Composition} from 'remotion';
import {AuraLawShort, AURA_LAW_DURATION} from './scenes/AuraLawShort';
import {PartyLawShort, PARTY_LAW_DURATION} from './scenes/PartyLawShort';
import {SmileLawShort, SMILE_LAW_DURATION} from './scenes/SmileLawShort';
import {SleepLawShort, SLEEP_LAW_DURATION} from './scenes/SleepLawShort';
import {OneDollarLawShort, ONE_DOLLAR_LAW_DURATION} from './scenes/OneDollarLawShort';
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
        id="SleepLawShort"
        component={SleepLawShort}
        durationInFrames={SLEEP_LAW_DURATION}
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
