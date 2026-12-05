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
import {EightWordsShort, EIGHT_WORDS_DURATION} from './scenes/EightWordsShort';
import {SixYearsOldShort, SIX_YEARS_OLD_DURATION} from './scenes/SixYearsOldShort';
import {HeartOfGlassShort, HEART_OF_GLASS_DURATION} from './scenes/HeartOfGlassShort';
import {UnluckiestKidShort, UNLUCKIEST_KID_DURATION} from './scenes/UnluckiestKidShort';
import {GrandpaTwentyFiveShort, GRANDPA_TWENTY_FIVE_DURATION} from './scenes/GrandpaTwentyFiveShort';
import {ManNobodyRemembersShort, MAN_NOBODY_REMEMBERS_DURATION} from './scenes/ManNobodyRemembersShort';
import {NeverStopsComplainingShort, NEVER_STOPS_COMPLAINING_DURATION} from './scenes/NeverStopsComplainingShort';
import {NineOClockShort, NINE_OCLOCK_DURATION} from './scenes/NineOClockShort';
import {QuietHeartShort, QUIET_HEART_DURATION} from './scenes/QuietHeartShort';
import {ChefLostTasteShort, CHEF_LOST_TASTE_DURATION} from './scenes/ChefLostTasteShort';
import {ParentBatteryShort, PARENT_BATTERY_DURATION} from './scenes/ParentBatteryShort';
import {HugMinutesShort, HUG_MINUTES_DURATION} from './scenes/HugMinutesShort';
import {MemoryTradeShort, MEMORY_TRADE_DURATION} from './scenes/MemoryTradeShort';
import {SharedHealthBarShort, SHARED_HEALTH_BAR_DURATION} from './scenes/SharedHealthBarShort';
import {LastDinnersShort, LAST_DINNERS_DURATION} from './scenes/LastDinnersShort';
import {PromiseStarsShort, PROMISE_STARS_DURATION} from './scenes/PromiseStarsShort';
import {YourBruisesShort, YOUR_BRUISES_DURATION} from './scenes/YourBruisesShort';
import {OneSentenceShort, ONE_SENTENCE_DURATION} from './scenes/OneSentenceShort';
import {SorryJarShort, SORRY_JAR_DURATION} from './scenes/SorryJarShort';
import {MothersFlowerShort, MOTHERS_FLOWER_DURATION} from './scenes/MothersFlowerShort';
import {SkipTokensShort, SKIP_TOKENS_DURATION} from './scenes/SkipTokensShort';
import {RainOnLiarsShort, RAIN_ON_LIARS_DURATION} from './scenes/RainOnLiarsShort';
import {MidnightMinutesShort, MIDNIGHT_MINUTES_DURATION} from './scenes/MidnightMinutesShort';
import {LastOpeningsShort, LAST_OPENINGS_DURATION} from './scenes/LastOpeningsShort';
import {PhotoMemoryShort, PHOTO_MEMORY_DURATION} from './scenes/PhotoMemoryShort';
import {MoonRentShort, MOON_RENT_DURATION} from './scenes/MoonRentShort';
import {TheFadingShort, THE_FADING_DURATION} from './scenes/TheFadingShort';
import {StreetlightSecretsShort, STREETLIGHT_SECRETS_DURATION} from './scenes/StreetlightSecretsShort';
import {BirthdayThiefShort, BIRTHDAY_THIEF_DURATION} from './scenes/BirthdayThiefShort';
import {LastTrainShort, LAST_TRAIN_DURATION} from './scenes/LastTrainShort';
import {AntSugar3DShort, ANT_SUGAR_3D_DURATION} from './scenes/AntSugar3DShort';
import {AntSugarStillsV2, ANT_SUGAR_STILLS_DURATION} from './scenes/AntSugarStillsV2';
import {Cockroach3DShort, COCKROACH_3D_DURATION} from './scenes/Cockroach3DShort';
import {CockroachKitShort, COCKROACH_KIT_DURATION} from './scenes/CockroachKitShort';
import {Drip3DShort, DRIP_3D_DURATION} from './scenes/Drip3DShort';
import {RedLight3DShort, RED_LIGHT_3D_DURATION} from './scenes/RedLight3DShort';
import {Remote3DShort, REMOTE_3D_DURATION} from './scenes/Remote3DShort';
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
        id="EightWordsShort"
        component={EightWordsShort}
        durationInFrames={EIGHT_WORDS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SixYearsOldShort"
        component={SixYearsOldShort}
        durationInFrames={SIX_YEARS_OLD_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="HeartOfGlassShort"
        component={HeartOfGlassShort}
        durationInFrames={HEART_OF_GLASS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="UnluckiestKidShort"
        component={UnluckiestKidShort}
        durationInFrames={UNLUCKIEST_KID_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="GrandpaTwentyFiveShort"
        component={GrandpaTwentyFiveShort}
        durationInFrames={GRANDPA_TWENTY_FIVE_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ManNobodyRemembersShort"
        component={ManNobodyRemembersShort}
        durationInFrames={MAN_NOBODY_REMEMBERS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="NeverStopsComplainingShort"
        component={NeverStopsComplainingShort}
        durationInFrames={NEVER_STOPS_COMPLAINING_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="NineOClockShort"
        component={NineOClockShort}
        durationInFrames={NINE_OCLOCK_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="QuietHeartShort"
        component={QuietHeartShort}
        durationInFrames={QUIET_HEART_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ChefLostTasteShort"
        component={ChefLostTasteShort}
        durationInFrames={CHEF_LOST_TASTE_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ParentBatteryShort"
        component={ParentBatteryShort}
        durationInFrames={PARENT_BATTERY_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="HugMinutesShort"
        component={HugMinutesShort}
        durationInFrames={HUG_MINUTES_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MemoryTradeShort"
        component={MemoryTradeShort}
        durationInFrames={MEMORY_TRADE_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SharedHealthBarShort"
        component={SharedHealthBarShort}
        durationInFrames={SHARED_HEALTH_BAR_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LastDinnersShort"
        component={LastDinnersShort}
        durationInFrames={LAST_DINNERS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PromiseStarsShort"
        component={PromiseStarsShort}
        durationInFrames={PROMISE_STARS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="YourBruisesShort"
        component={YourBruisesShort}
        durationInFrames={YOUR_BRUISES_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="OneSentenceShort"
        component={OneSentenceShort}
        durationInFrames={ONE_SENTENCE_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SorryJarShort"
        component={SorryJarShort}
        durationInFrames={SORRY_JAR_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MothersFlowerShort"
        component={MothersFlowerShort}
        durationInFrames={MOTHERS_FLOWER_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SkipTokensShort"
        component={SkipTokensShort}
        durationInFrames={SKIP_TOKENS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="RainOnLiarsShort"
        component={RainOnLiarsShort}
        durationInFrames={RAIN_ON_LIARS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MidnightMinutesShort"
        component={MidnightMinutesShort}
        durationInFrames={MIDNIGHT_MINUTES_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LastOpeningsShort"
        component={LastOpeningsShort}
        durationInFrames={LAST_OPENINGS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PhotoMemoryShort"
        component={PhotoMemoryShort}
        durationInFrames={PHOTO_MEMORY_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="MoonRentShort"
        component={MoonRentShort}
        durationInFrames={MOON_RENT_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TheFadingShort"
        component={TheFadingShort}
        durationInFrames={THE_FADING_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="StreetlightSecretsShort"
        component={StreetlightSecretsShort}
        durationInFrames={STREETLIGHT_SECRETS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BirthdayThiefShort"
        component={BirthdayThiefShort}
        durationInFrames={BIRTHDAY_THIEF_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LastTrainShort"
        component={LastTrainShort}
        durationInFrames={LAST_TRAIN_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="AntSugar3DShort"
        component={AntSugar3DShort}
        durationInFrames={ANT_SUGAR_3D_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="AntSugarStillsV2"
        component={AntSugarStillsV2}
        durationInFrames={ANT_SUGAR_STILLS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Cockroach3DShort"
        component={Cockroach3DShort}
        durationInFrames={COCKROACH_3D_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Drip3DShort"
        component={Drip3DShort}
        durationInFrames={DRIP_3D_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="RedLight3DShort"
        component={RedLight3DShort}
        durationInFrames={RED_LIGHT_3D_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Remote3DShort"
        component={Remote3DShort}
        durationInFrames={REMOTE_3D_DURATION}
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
      <Composition
        id="CockroachKitShort"
        component={CockroachKitShort}
        durationInFrames={COCKROACH_KIT_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
