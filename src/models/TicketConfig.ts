import mongoose, { Schema, model, models } from "mongoose";

export interface ITicketConfig {
    guildId: string;
    panelId: string;
    panelName: string;
    channelId: string;
    transcriptChannelId: string;
    embedTitle: string;
    embedDescription: string;
    embedColor: string;
    embedAuthorName?: string;
    embedAuthorIcon?: string;
    embedThumbnail?: string;
    embedImage?: string;
    embedFooterText?: string;
    embedFooterIcon?: string;
    embedTimestamp?: boolean;
    componentType: "button" | "select";
    allowedIds: string[];
    adminIds: string[];
    categories: {
        id: string;
        name: string;
        description: string;
        emoji: string;
        roleId?: string;
        questions?: {
            label: string;
            placeholder: string;
            style: "short" | "paragraph" | "radio" | "checkbox" | "checkbox_single" | "file";
            required: boolean;
            minValues?: number;
            maxValues?: number;
            options?: {
                label: string;
                value: string;
            }[];
        }[];
    }[];
    customActions?: {
        customId: string;
        action: "ticket" | "role";
        panelId?: string;
        categoryId?: string;
        roleId?: string;
    }[];
}

const ticketConfigSchema = new Schema<ITicketConfig>({
    guildId: { type: String, required: true },
    panelId: { type: String, required: true, default: "main" },
    panelName: { type: String, required: true, default: "Principal" },
    channelId: { type: String, required: true },
    transcriptChannelId: { type: String, required: true },
    embedTitle: { type: String, default: "Central de Suporte" },
    embedDescription: { type: String, default: "Clique no botão abaixo para abrir um ticket." },
    embedColor: { type: String, default: "#2b2d31" },
    embedAuthorName: { type: String },
    embedAuthorIcon: { type: String },
    embedThumbnail: { type: String },
    embedImage: { type: String },
    embedFooterText: { type: String },
    embedFooterIcon: { type: String },
    embedTimestamp: { type: Boolean, default: true },
    componentType: { type: String, enum: ["button", "select"], default: "button" },
    allowedIds: { type: [String], default: [] },
    adminIds: { type: [String], default: [] },
    categories: [
        {
            id: { type: String, required: true },
            name: { type: String, required: true },
            description: { type: String, required: true },
            emoji: { type: String, required: true },
            roleId: { type: String },
            questions: [
                {
                    label: { type: String, required: true },
                    placeholder: { type: String, required: true },
                    style: { type: String, enum: ["short", "paragraph", "radio", "checkbox", "checkbox_single", "file"], default: "short" },
                    required: { type: Boolean, default: true },
                    minValues: { type: Number, default: 0 },
                    maxValues: { type: Number, default: 0 },
                    options: [
                        {
                            label: { type: String },
                            value: { type: String }
                        }
                    ]
                }
            ]
        }
    ],
    customActions: [
        {
            customId: { type: String, required: true },
            action: { type: String, enum: ["ticket", "role"], required: true },
            panelId: { type: String },
            categoryId: { type: String },
            roleId: { type: String }
        }
    ]
});

// Remove old unique index on guildId if it exists
if (mongoose.models.TicketConfig) {
    mongoose.models.TicketConfig.collection.dropIndex("guildId_1").catch(() => {});
}

ticketConfigSchema.index({ guildId: 1, panelId: 1 }, { unique: true });

// Force update schema if field is missing in development/hot-reload
if (models.TicketConfig && !models.TicketConfig.schema.paths["categories.questions.minValues"]) {
    delete (mongoose as any).models.TicketConfig;
}

export const TicketConfig = models.TicketConfig || model<ITicketConfig>("TicketConfig", ticketConfigSchema);
