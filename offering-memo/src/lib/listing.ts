// Server-only: the listing reaches the browser only after sign-in.
import data from "../../data/listing.json";
import type { Listing } from "./types";

export const listing = data as unknown as Listing;
