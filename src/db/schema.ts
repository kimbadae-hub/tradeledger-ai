import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  stage: text("stage").notNull().default("beginner"),
  accountBalance: doublePrecision("account_balance").notNull().default(10000),
  currency: text("currency").notNull().default("USD"),
  timezone: text("timezone").notNull().default("UTC"),
  riskPerTrade: doublePrecision("risk_per_trade").notNull().default(1),
  mt5Login: text("mt5_login"),
  mt5Server: text("mt5_server"),
  mt5Password: text("mt5_password"),
  mt5Status: text("mt5_status").notNull().default("disconnected"),
  mt5LastSyncAt: timestamp("mt5_last_sync_at", { withTimezone: true }),
  bridgeToken: text("bridge_token").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    token: text("token").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export const trades = pgTable(
  "trades",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ticket: text("ticket"),
    instrument: text("instrument").notNull(),
    assetClass: text("asset_class").notNull().default("forex"),
    direction: text("direction").notNull(),
    lotSize: doublePrecision("lot_size").notNull().default(0.1),
    entryPrice: doublePrecision("entry_price").notNull(),
    exitPrice: doublePrecision("exit_price"),
    stopLoss: doublePrecision("stop_loss"),
    takeProfit: doublePrecision("take_profit"),
    commission: doublePrecision("commission").notNull().default(0),
    swap: doublePrecision("swap").notNull().default(0),
    pnl: doublePrecision("pnl").notNull().default(0),
    rMultiple: doublePrecision("r_multiple"),
    status: text("status").notNull().default("closed"),
    openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    strategy: text("strategy"),
    setup: text("setup"),
    emotion: text("emotion"),
    confidence: integer("confidence"),
    notes: text("notes"),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    ruleIds: jsonb("rule_ids").$type<number[]>().notNull().default([]),
    source: text("source").notNull().default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("trades_user_idx").on(table.userId)],
);

export const rules = pgTable(
  "rules",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("risk"),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("rules_user_idx").on(table.userId)],
);

export const alerts = pgTable(
  "alerts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    instrument: text("instrument").notNull(),
    condition: text("condition").notNull().default("above"),
    targetPrice: doublePrecision("target_price").notNull(),
    note: text("note"),
    isActive: boolean("is_active").notNull().default(true),
    isDaily: boolean("is_daily").notNull().default(true),
    triggeredAt: timestamp("triggered_at", { withTimezone: true }),
    triggeredPrice: doublePrecision("triggered_price"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("alerts_user_idx").on(table.userId)],
);

export const aiMessages = pgTable(
  "ai_messages",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    meta: jsonb("meta").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ai_messages_user_idx").on(table.userId)],
);

export type User = typeof users.$inferSelect;
export type Trade = typeof trades.$inferSelect;
export type Rule = typeof rules.$inferSelect;
export type PriceAlert = typeof alerts.$inferSelect;
export type AiMessage = typeof aiMessages.$inferSelect;
