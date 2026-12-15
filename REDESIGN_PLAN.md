Repository: work/wiki/.sites-checkout (Pelmeniicc Wiki)

# Companion redesign

The vinext Vite plugin serves the App Router page in app/gta-vi/page.tsx. Tracker.jsx owns the client session, catalog loading, completion writes and planner. The manifest selects static catalog, requirement and coverage JSON files. updateQuests enriches records on load.

Catalog fields observed across records: additionalLocations, advanceWarning, aliases, anchorChapter, anchorOrder, availabilityEvidence, availableAfterObserved, cardSet, category, chapter, character, characterNote, communityIds, coordinates, dateAcquired, deadlineEvent, description, edition, equipment, exclusiveGroup, fixedInVersion, gameId, gameVersion, guideNumber, hidden, id, importChecksum, inMission, knownBug, latestSafeMission, locationConfidence, locationReferenceId, missable, name, observation, official, parentId, personal, pnr, positionEvidence, prerequisites, recommendationReason, recommendedStage, region, regions, requirementsKnown, requirementsNote, reward, sourceIds, sourcePins, sourceTitle, sourceUrl, sourceVersion, sources, standout, storyOrder, strand, subcategory, temporarilyUnavailable, thresholdGrams, timeOfDay, trackable, trigger, unavailableChapters, uniqueVariant, unlockedReward, upstreamId, upstreamMission, verification, verificationLevel, video, walkthrough.

IndexedDB pelmeniicc.gta.v1.<scope> stores cells by profile and field. localStorage gta.active.<scope> selects the profile. The progress API authenticates cloud saves; guests keep local saves. Preserve these and the existing sign-in return path.

Atlas.jsx initializes bundled Leaflet with CRS.Simple, local raster tiles, labels and marker clustering. Preserve its projection, coordinates, alternate positions, attribution and route overlays.

The actual navigation is Overview, Route, Map, Checklist, Progress and Coverage. These expose recommendations, chronological scheduling, atlas, catalog filters, profile/backup controls and research gaps. Keep the complete classic workspace accessible. Replace the default navigation shell only.

Reuse the planner, recognition cues, search, skip protections, storage, Atlas and toggle/undo. Missing coordinates disable map targeting. Unknown official status and missability must remain unknown. Chapter and ordering fall back to existing planner and catalog order.

Implement a preview route, adapt Atlas, add companion cards, derive display fields, connect search/spoiler/undo, then switch the default after checking. Build with npm run build (vinext); npm run dev uses Vite; npm test builds and runs Node tests with the Cloudflare loader.
