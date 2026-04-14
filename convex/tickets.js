import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { auth } from "./auth";

// Get tickets — students see own tickets, authorities see all
export const getTickets = query({
    args: {},
    handler: async (ctx) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) return [];

        // Get the user's profile to check role
        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        let tickets = [];
        if (profile?.role === "admin") {
            tickets = await ctx.db.query("tickets").order("desc").collect();
        } else if (profile?.role === "head") {
            tickets = await ctx.db.query("tickets")
                .withIndex("by_category", (q) => q.eq("category", profile.department || ""))
                .order("desc").collect();
        } else if (profile?.role === "worker") {
            const depTickets = await ctx.db.query("tickets")
                .withIndex("by_category", (q) => q.eq("category", profile.department || ""))
                .order("desc").collect();
            tickets = depTickets.filter(t => !t.assignedTo || t.assignedTo === userId);
        } else {
            // Students see only their own tickets
            tickets = await ctx.db
                .query("tickets")
                .withIndex("by_userId", (q) => q.eq("userId", userId))
                .order("desc")
                .collect();
        }

        // Return tickets with file URLs & escalation status
        const now = Date.now();
        const SLA_MS = 48 * 60 * 60 * 1000; // 48 hours

        return Promise.all(
            tickets.map(async (ticket) => ({
                ...ticket,
                isEscalated: ticket.status !== "Resolved" && (now - ticket._creationTime > SLA_MS),
                fileUrl: ticket.fileId
                    ? await ctx.storage.getUrl(ticket.fileId)
                    : null,
            }))
        );
    },
});

// Generate a upload URL for files
export const generateUploadUrl = mutation(async (ctx) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
});

// Create a new ticket
export const createTicket = mutation({
    args: {
        title: v.string(),
        category: v.string(),
        description: v.optional(v.string()),
        fileId: v.optional(v.id("_storage")),
        fileType: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) throw new Error("Not authenticated");

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        if (!profile) throw new Error("Profile not found");

        return await ctx.db.insert("tickets", {
            title: args.title,
            category: args.category,
            description: args.description,
            status: "Open",
            fileId: args.fileId,
            fileType: args.fileType,
            userId,
            userName: profile.fullName,
        });
    },
});

// Update ticket status
export const updateTicketStatus = mutation({
    args: {
        ticketId: v.id("tickets"),
        status: v.string(),
    },
    handler: async (ctx, args) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) throw new Error("Not authenticated");

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        // Any authority role can technically update status
        if (profile?.role === "student" || !profile) {
            throw new Error("Only authorities can update ticket status");
        }

        await ctx.db.patch(args.ticketId, { status: args.status });
    },
});

// Assign ticket to a worker (head/admin only)
export const assignTicket = mutation({
    args: {
        ticketId: v.id("tickets"),
        workerId: v.string(),
    },
    handler: async (ctx, args) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) throw new Error("Not authenticated");

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        // Worker claiming their own ticket
        if (profile?.role === "worker" && args.workerId === userId) {
            const ticket = await ctx.db.get(args.ticketId);
            if (ticket?.assignedTo) {
                throw new Error("This ticket is already assigned.");
            }
        } 
        // Normal assignment by head/admin
        else if (profile?.role !== "head" && profile?.role !== "admin") {
            throw new Error("You do not have permission to assign this ticket");
        }

        await ctx.db.patch(args.ticketId, { assignedTo: args.workerId });
    },
});
