import { BufferJSON, initAuthCreds, proto } from "@whiskeysockets/baileys";
import WhatsAppAuthState from "../models/WhatsAppAuthState.js";
import { decryptSecret, encryptSecret } from "../utils/secretStore.js";

const CREDS_KEY = "creds";

const serialize = (value) => encryptSecret(JSON.stringify(value, BufferJSON.replacer));

const deserialize = (payload) => JSON.parse(decryptSecret(payload), BufferJSON.reviver);

const keyRecord = (type, id) => `${type}:${id}`;

const loadRecord = async (ownerId, recordKey) => {
    const record = await WhatsAppAuthState.findOne({ ownerId, recordKey })
        .select("+payload")
        .lean();
    return record ? deserialize(record.payload) : null;
};

const upsertRecord = async (ownerId, recordKey, recordType, keyType, value) => {
    await WhatsAppAuthState.updateOne(
        { ownerId, recordKey },
        {
            $set: {
                ownerId,
                recordKey,
                recordType,
                keyType: keyType || null,
                payload: serialize(value),
            },
        },
        { upsert: true }
    );
};

export const useMongoAuthState = async (ownerId) => {
    if (!ownerId) throw new Error("WHATSAPP_OWNER_NOT_CONFIGURED");

    const existingCreds = await loadRecord(ownerId, CREDS_KEY);
    const creds = existingCreds || initAuthCreds();

    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    const records = await WhatsAppAuthState.find({
                        ownerId,
                        recordKey: { $in: ids.map((id) => keyRecord(type, id)) },
                    })
                        .select("+payload recordKey")
                        .lean();

                    const values = {};
                    for (const record of records) {
                        const id = record.recordKey.slice(type.length + 1);
                        let value = deserialize(record.payload);
                        if (type === "app-state-sync-key" && value) {
                            value = proto.Message.AppStateSyncKeyData.fromObject(value);
                        }
                        values[id] = value;
                    }
                    return values;
                },
                set: async (data) => {
                    const operations = [];
                    for (const [type, bucket] of Object.entries(data)) {
                        for (const [id, value] of Object.entries(bucket || {})) {
                            const recordKey = keyRecord(type, id);
                            if (value === null) {
                                operations.push({ deleteOne: { filter: { ownerId, recordKey } } });
                            } else {
                                operations.push({
                                    updateOne: {
                                        filter: { ownerId, recordKey },
                                        update: {
                                            $set: {
                                                ownerId,
                                                recordKey,
                                                recordType: "key",
                                                keyType: type,
                                                payload: serialize(value),
                                            },
                                        },
                                        upsert: true,
                                    },
                                });
                            }
                        }
                    }
                    if (operations.length > 0) await WhatsAppAuthState.bulkWrite(operations, { ordered: true });
                },
                clear: async () => {
                    await WhatsAppAuthState.deleteMany({ ownerId, recordType: "key" });
                },
            },
        },
        saveCreds: async () => {
            await upsertRecord(ownerId, CREDS_KEY, "creds", null, creds);
        },
    };
};
