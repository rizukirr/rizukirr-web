// Edit profile.json, not this file: it only adds types.
import type { ShippedItem } from "./types"
import data from "./profile.json" with { type: "json" }

export const profile = data.profile
export const shipped = data.shipped as ShippedItem[]
