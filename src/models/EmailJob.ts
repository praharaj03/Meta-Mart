import mongoose, { Schema, models } from "mongoose";
const schema = new Schema(
  {
    key: { type: String, unique: true, required: true },
    orderId: { type: String, required: true },
    type: {
      type: String,
      enum: [
        "purchase",
        "delivery",
        "cancelled",
        "return_requested",
        "replacement_requested",
      ],
      required: true,
    },
    status: {
      type: String,
      default: "pending",
      enum: ["pending", "sending", "sent"],
    },
    attempts: { type: Number, default: 0 },
    availableAt: { type: Date, default: Date.now },
    sentAt: Date,
  },
  { timestamps: true },
);
schema.index({ status: 1, availableAt: 1 });
export const EmailJob = models.EmailJob || mongoose.model("EmailJob", schema);
