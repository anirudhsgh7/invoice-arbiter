import "server-only";

import { cache } from "react";

import {
  loadPurchaseOrderDetail,
  loadVendorDetail,
} from "./repository";
import type {
  PurchaseOrderDetail,
  VendorDetail,
} from "./types";

export const getPurchaseOrderDetail = cache(
  async (id: string): Promise<PurchaseOrderDetail | null> =>
    loadPurchaseOrderDetail(id),
);

export const getVendorDetail = cache(
  async (id: string): Promise<VendorDetail | null> =>
    loadVendorDetail(id),
);
