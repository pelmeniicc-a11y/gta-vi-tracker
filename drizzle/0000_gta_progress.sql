CREATE TABLE `gta_progress` (
	`owner` text NOT NULL,
	`profile` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`revision` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gta_progress_owner_profile_key` ON `gta_progress` (`owner`,`profile`,`key`);