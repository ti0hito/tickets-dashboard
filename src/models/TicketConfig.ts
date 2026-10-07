import mongoose, { Schema, model, models } from "mongoose";

/** "thread" = tópico privado dentro do canal do painel; "channel" = canal de texto próprio. */
export type TicketMode = "thread" | "channel";

export interface ITicketWelcome {
    title?: string;
    message?: string;
    color?: string;
    image?: string;
    mentionSupport?: boolean;
    showClaim?: boolean;
    showAddMember?: boolean;
    showCall?: boolean;
}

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
    allowMemberAdd?: boolean;
    /** "embed" publica o embed clássico; "v2" publica a mensagem Components V2 de messageV2. */
    messageMode?: "embed" | "v2";
    messageV2?: { components: any[] };
    ticketMode?: TicketMode;
    /** Categoria do Discord onde os canais de texto são criados (modo "channel"). */
    ticketParentId?: string;
    ticketNameTemplate?: string;
    ticketClaimNameTemplate?: string;
    ticketWelcome?: ITicketWelcome;
    categories: {
        id: string;
        name: string;
        description: string;
        emoji: string;
        roleId?: string;
        /** Vazio = herda do painel. */
        ticketMode?: "" | TicketMode;
        ticketParentId?: string;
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
    allowMemberAdd: { type: Boolean, default: true },
    messageMode: { type: String, enum: ["embed", "v2"], default: "embed" },
    messageV2: { type: Schema.Types.Mixed },
    ticketMode: { type: String, enum: ["thread", "channel"], default: "thread" },
    ticketParentId: { type: String },
    ticketNameTemplate: { type: String },
    ticketClaimNameTemplate: { type: String },
    ticketWelcome: {
        title: { type: String },
        message: { type: String },
        color: { type: String },
        image: { type: String },
        mentionSupport: { type: Boolean, default: true },
        showClaim: { type: Boolean, default: true },
        showAddMember: { type: Boolean, default: true },
        showCall: { type: Boolean, default: true }
    },
    categories: [
        {
            id: { type: String, required: true },
            name: { type: String, required: true },
            description: { type: String, required: true },
            emoji: { type: String, required: true },
            roleId: { type: String },
            ticketMode: { type: String, enum: ["", "thread", "channel"], default: "" },
            ticketParentId: { type: String },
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

ticketConfigSchema.index({ guildId: 1, panelId: 1 }, { unique: true });

// Force update schema if field is missing in development/hot-reload
if (models.TicketConfig && (!models.TicketConfig.schema.paths["categories.questions.minValues"] || !models.TicketConfig.schema.paths["messageMode"] || !models.TicketConfig.schema.paths["ticketMode"])) {
    delete (mongoose as any).models.TicketConfig;
}

export const TicketConfig = models.TicketConfig || model<ITicketConfig>("TicketConfig", ticketConfigSchema);
