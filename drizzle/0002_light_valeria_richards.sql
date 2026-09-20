CREATE TABLE `printer_commands` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`message` text
);
--> statement-breakpoint
CREATE INDEX `printer_commands_status_created_idx` ON `printer_commands` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `printer_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`started_at` integer NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `printer_link` (
	`id` integer PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`paired_at` integer NOT NULL,
	`received_at` integer,
	`viewer_at` integer DEFAULT 0 NOT NULL,
	`telemetry` text
);
--> statement-breakpoint
CREATE TABLE `printer_pairing` (
	`code_hash` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `printer_pairing_token_hash_unique` ON `printer_pairing` (`token_hash`);