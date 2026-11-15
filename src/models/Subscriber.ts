import mongoose, { Schema, models } from "mongoose";
const schema = new Schema(
  {
    email: { type: String, unique: true, required: true },
    confirmed: { type: Boolean, default: false },
    tokenHash: String,
    tokenExpiresAt: Date,
    confirmedAt: Date,
  },
  { timestamps: true },
);
export const Subscriber =
  models.Subscriber || mongoose.model("Subscriber", schema);
