import mongoose, { Schema, models } from "mongoose";
const schema = new Schema({
  _id: String,
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const RateLimit =
  models.RateLimit || mongoose.model("RateLimit", schema);
