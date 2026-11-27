import { relations } from "drizzle-orm";

import { poLineItems, purchaseOrders } from "./purchase-orders";
import { runEvents, runs } from "./runs";
import { vendors } from "./vendors";

export const vendorsRelations = relations(vendors, ({ many }) => ({
  purchaseOrders: many(purchaseOrders),
  runs: many(runs),
}));

export const purchaseOrdersRelations = relations(
  purchaseOrders,
  ({ one, many }) => ({
    vendor: one(vendors, {
      fields: [purchaseOrders.vendorId],
      references: [vendors.id],
    }),
    lineItems: many(poLineItems),
    runs: many(runs),
  }),
);

export const poLineItemsRelations = relations(poLineItems, ({ one }) => ({
  purchaseOrder: one(purchaseOrders, {
    fields: [poLineItems.poId],
    references: [purchaseOrders.id],
  }),
}));

export const runsRelations = relations(runs, ({ one, many }) => ({
  vendor: one(vendors, {
    fields: [runs.vendorId],
    references: [vendors.id],
  }),
  purchaseOrder: one(purchaseOrders, {
    fields: [runs.poId],
    references: [purchaseOrders.id],
  }),
  duplicateOf: one(runs, {
    fields: [runs.duplicateOfRunId],
    references: [runs.id],
    relationName: "runs_duplicate_of",
  }),
  duplicates: many(runs, {
    relationName: "runs_duplicate_of",
  }),
  events: many(runEvents),
}));

export const runEventsRelations = relations(runEvents, ({ one }) => ({
  run: one(runs, {
    fields: [runEvents.runId],
    references: [runs.id],
  }),
}));
