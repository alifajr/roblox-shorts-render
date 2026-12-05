import React from 'react';
import cuesData from '../data/cockroach-kit-cues.json';
import {CockroachShort} from '../videos/cockroach/Cockroach';

export const COCKROACH_KIT_DURATION = cuesData.durationInFrames;

/** Stickman #02 "The Bathroom Tenant" built with the mromidev claude-animated-shorts kit (kit 3 test). */
export const CockroachKitShort: React.FC = () => <CockroachShort />;
