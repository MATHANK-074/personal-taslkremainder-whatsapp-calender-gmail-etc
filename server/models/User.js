import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
        },
        googleId: {
            type: String,
            unique: true,
        },
        avatar: {
            type: String,
        },
        accessToken: {
            type: String,
        },
        refreshToken: {
            type: String,
        },
        plan: {
            type: String,
            enum: ["free", "pro", "enterprise"],
            default: "free",
        },
        pushSubscriptions: {
            type: [
                {
                    endpoint: { type: String, required: true },
                    keys: {
                        p256dh: { type: String, required: true },
                        auth: { type: String, required: true },
                    },
                },
            ],
            default: [],
        },
        syncState: {
            gmailSince: { type: Date, default: null },
            calendarSince: { type: Date, default: null },
            lastIntegrationSyncAt: { type: Date, default: null },
        },
    },
    { timestamps: true }
);

const User = mongoose.model("User", UserSchema);
export default User;
