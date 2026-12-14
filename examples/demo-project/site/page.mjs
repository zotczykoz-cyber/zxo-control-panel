// Builds the home page from the texts and the price list.
import { texts } from "./texts.mjs";
import { prices } from "../shared/prices.mjs";

export const page = () => `${texts.title}: ${prices.map((p) => `${p.name} ${p.price}`).join(", ")}`;
