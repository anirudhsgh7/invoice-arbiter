import "server-only";

import { cache } from "react";

import type { PurchaseOrderToleranceOptions } from "../rules/options";

import {
  loadPurchaseOrderDetail,
  loadVendorDetail,
} from "./repository";
import type {
  PurchaseOrderDetail,
  VendorDetail,
} from "./types";

export const getPurchaseOrderDetail = cache(
  async (
    id: string,
    options?: PurchaseOrderToleranceOptions,
  ): Promise<PurchaseOrderDetail | null> =>
    loadPurchaseOrderDetail(id, options),
);

export const getVendorDetail = cache(
  async (
    id: string,
    options?: PurchaseOrderToleranceOptions,
  ): Promise<VendorDetail | null> =>
    loadVendorDetail(id, options),
);
