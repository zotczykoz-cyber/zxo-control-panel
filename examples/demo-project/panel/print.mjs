// Prints the list of orders for the bakers.
import { orders, total } from "./orders.mjs";

export const sheet = () => `${orders.length} orders, ${total()} in total`;
