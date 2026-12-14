// The order panel: today's orders with their prices.
import { prices } from "../shared/prices.mjs";

export const orders = [{ number: 1, item: "Poppy seed cake", due: "Saturday" }];
export const total = () => orders.reduce((sum, o) => sum + (prices.find((p) => p.name === o.item)?.price ?? 0), 0);
