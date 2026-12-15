# Desktop companion

The existing GTA VI page now selects the companion at 1280 px and wider. Smaller screens retain the existing tracker. /gta-vi/classic keeps the complete original navigation and profile controls; /gta-vi/route opens the companion directly.

Tracker still owns all loading, authentication, save writes, story warnings, skip controls and undo. Companion replaces the desktop shell. Atlas still owns the Leaflet instance, clusters, projection, tiles and overlays. Pin popups and list actions call the same completion handler. Search and layer selections are temporary UI state.

No catalog fields, IDs, database schema or storage keys changed. Recognition text falls back to the existing description, then an explicit documentation gap. Unmapped entries disable map targeting. The official checklist readout counts verified required entries and does not model game weighting. Profile selection and spoiler preferences use the existing persistence implementation. There is no save migration.
