CREATE TABLE `component_installations` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`component_id` text NOT NULL,
	`lifecycle_state` text NOT NULL,
	`status` text NOT NULL,
	`manufacturer` text,
	`part_number` text,
	`oem_number` text,
	`installed_date` text,
	`installed_mileage` integer,
	`removed_date` text,
	`removed_mileage` integer,
	`date_precision` text,
	`mileage_precision` text,
	`source_service_event_id` text,
	`notes` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `component_installations_vehicle_component_idx` ON `component_installations` (`vehicle_id`,`component_id`);--> statement-breakpoint
CREATE INDEX `component_installations_status_idx` ON `component_installations` (`status`);--> statement-breakpoint
CREATE TABLE `fault_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`fault_id` text NOT NULL,
	`date` text NOT NULL,
	`date_precision` text NOT NULL,
	`mileage` integer,
	`action` text NOT NULL,
	`result` text NOT NULL,
	`notes` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `fault_actions_fault_date_idx` ON `fault_actions` (`fault_id`,`date`);--> statement-breakpoint
CREATE TABLE `fault_component_links` (
	`id` text PRIMARY KEY NOT NULL,
	`fault_id` text NOT NULL,
	`component_id` text NOT NULL,
	`relationship` text NOT NULL,
	`confidence` text NOT NULL,
	`notes` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fault_component_links_unique_idx` ON `fault_component_links` (`fault_id`,`component_id`,`relationship`);--> statement-breakpoint
CREATE INDEX `fault_component_links_fault_idx` ON `fault_component_links` (`fault_id`);--> statement-breakpoint
CREATE INDEX `fault_component_links_component_idx` ON `fault_component_links` (`component_id`);--> statement-breakpoint
CREATE TABLE `maintenance_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`component_id` text NOT NULL,
	`current_state` text NOT NULL,
	`last_service_event_id` text,
	`inspection_mileage` integer,
	`interval_km` integer,
	`priority` text NOT NULL,
	`status` text NOT NULL,
	`estimated_cost` real,
	`basis` text NOT NULL,
	`notes` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `maintenance_plans_vehicle_status_idx` ON `maintenance_plans` (`vehicle_id`,`status`);--> statement-breakpoint
CREATE INDEX `maintenance_plans_component_idx` ON `maintenance_plans` (`component_id`);--> statement-breakpoint
CREATE TABLE `service_event_details` (
	`record_id` text PRIMARY KEY NOT NULL,
	`system` text NOT NULL,
	`action` text NOT NULL,
	`status` text NOT NULL,
	`date_precision` text NOT NULL,
	`mileage_precision` text NOT NULL,
	`document_label` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `service_event_details_system_idx` ON `service_event_details` (`system`);--> statement-breakpoint
CREATE INDEX `service_event_details_status_idx` ON `service_event_details` (`status`);