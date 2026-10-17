CREATE TABLE `ai_budget` (
	`day` text PRIMARY KEY NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`blocked` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `data_blobs` (
	`hash` text PRIMARY KEY NOT NULL,
	`body` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `live_pointer` (
	`id` text PRIMARY KEY NOT NULL,
	`version` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `publications` (
	`version` text PRIMARY KEY NOT NULL,
	`manifest` text NOT NULL,
	`reviewer` text NOT NULL,
	`created_at` text NOT NULL
);
