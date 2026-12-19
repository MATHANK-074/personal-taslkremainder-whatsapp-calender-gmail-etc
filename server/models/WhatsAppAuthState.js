import mongoose from "mongoose";

const WhatsAppAuthStateSchema = new mongoose.Schema(
    {
        ownerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        recordKey: {
            type: String,
            required: true,
        },
        recordType: {
            type: String,
            enum: ["creds", "key"],
            required: true,
        },
        keyType: {
            type: String,
            default: null,
        },
        payload: {
            type: String,
            required: true,
            select: false,
        },
    },
    { timestamps: true }
);

WhatsAppAuthStateSchema.index({ ownerId: 1, recordKey: 1 }, { unique: true });

const WhatsAppAuthState = mongoose.model("WhatsAppAuthState", WhatsAppAuthStateSchema);
export default WhatsAppAuthState;
