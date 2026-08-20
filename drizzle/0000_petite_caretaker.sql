CREATE TABLE `components` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`system` text NOT NULL,
	`assembly` text NOT NULL,
	`compatibility` text NOT NULL,
	`search_text` text NOT NULL,
	`json_data` text NOT NULL,
	`managed_seed` integer DEFAULT 0 NOT NULL,
	`source_revision` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `components_system_idx` ON `components` (`system`);--> statement-breakpoint
CREATE INDEX `components_assembly_idx` ON `components` (`assembly`);--> statement-breakpoint
CREATE INDEX `components_compatibility_idx` ON `components` (`compatibility`);--> statement-breakpoint
CREATE INDEX `components_name_idx` ON `components` (`name`);--> statement-breakpoint
CREATE TABLE `faults` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`fault` text NOT NULL,
	`system` text NOT NULL,
	`symptoms` text,
	`severity` text NOT NULL,
	`first_noticed` text,
	`mileage` integer,
	`diagnosis_status` text,
	`suspected_component_id` text,
	`confirmed_component_id` text,
	`notes` text,
	`repair_status` text NOT NULL,
	`estimated_cost` real,
	`actual_cost` real,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `maintenance_records` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`date` text NOT NULL,
	`mileage` integer,
	`component_id` text,
	`oem_number` text,
	`manufacturer` text,
	`manufacturer_part_number` text,
	`supplier` text,
	`purchase_price` real,
	`labour_cost` real,
	`installation_notes` text,
	`warranty` text,
	`receipt_url` text,
	`removed_component` text,
	`reason` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `part_numbers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`component_id` text NOT NULL,
	`normalized_number` text NOT NULL,
	`display_number` text NOT NULL,
	`number_type` text NOT NULL,
	`manufacturer` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `part_numbers_unique_idx` ON `part_numbers` (`component_id`,`normalized_number`,`manufacturer`);--> statement-breakpoint
CREATE INDEX `part_numbers_lookup_idx` ON `part_numbers` (`normalized_number`);--> statement-breakpoint
CREATE INDEX `part_numbers_component_idx` ON `part_numbers` (`component_id`);--> statement-breakpoint
CREATE TABLE `part_states` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`component_id` text NOT NULL,
	`state` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `part_states_vehicle_component_state_idx` ON `part_states` (`vehicle_id`,`component_id`,`state`);--> statement-breakpoint
CREATE TABLE `price_history` (
	`id` text PRIMARY KEY NOT NULL,
	`component_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_key` text NOT NULL,
	`brand` text,
	`part_number` text,
	`price` real NOT NULL,
	`currency` text DEFAULT 'EUR' NOT NULL,
	`availability` text,
	`recorded_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `price_history_component_time_idx` ON `price_history` (`component_id`,`recorded_at`);--> statement-breakpoint
CREATE TABLE `provider_sessions` (
	`provider` text PRIMARY KEY NOT NULL,
	`encrypted_data` text NOT NULL,
	`expires_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shopping_list` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`component_id` text NOT NULL,
	`preferred_manufacturer` text,
	`quantity` integer DEFAULT 1 NOT NULL,
	`preferred_supplier` text,
	`priority` text NOT NULL,
	`notes` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `supplier_offers` (
	`id` text PRIMARY KEY NOT NULL,
	`component_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_key` text NOT NULL,
	`json_data` text NOT NULL,
	`price` real,
	`currency` text DEFAULT 'EUR' NOT NULL,
	`availability` text,
	`fetched_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `supplier_offers_provider_key_idx` ON `supplier_offers` (`provider`,`provider_key`);--> statement-breakpoint
CREATE INDEX `supplier_offers_component_idx` ON `supplier_offers` (`component_id`);--> statement-breakpoint
CREATE INDEX `supplier_offers_fetched_idx` ON `supplier_offers` (`fetched_at`);--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` text PRIMARY KEY NOT NULL,
	`vin` text NOT NULL,
	`json_data` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vehicles_vin_unique` ON `vehicles` (`vin`);