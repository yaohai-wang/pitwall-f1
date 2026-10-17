import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const dataBlobs=sqliteTable('data_blobs',{hash:text('hash').primaryKey(),body:text('body').notNull(),createdAt:text('created_at').notNull()});
export const publications=sqliteTable('publications',{version:text('version').primaryKey(),manifest:text('manifest').notNull(),reviewer:text('reviewer').notNull(),createdAt:text('created_at').notNull()});
export const livePointer=sqliteTable('live_pointer',{id:text('id').primaryKey(),version:text('version').notNull()});
export const aiBudget=sqliteTable('ai_budget',{day:text('day').primaryKey(),attempts:integer('attempts').notNull().default(0),blocked:integer('blocked').notNull().default(0)});

export const jobLeases=sqliteTable('job_leases',{name:text('name').primaryKey(),token:text('token').notNull(),expires:integer('expires').notNull()});
