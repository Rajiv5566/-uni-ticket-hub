import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { auth } from "./auth";

export const getDepartmentStaff = query({
    args: {
        department: v.string(),
    },
    handler: async (ctx, args) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) return [];

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        // Allow heads and admins to see department staff
        if (profile?.role !== "head" && profile?.role !== "admin") {
            return [];
        }

        const staff = await ctx.db
            .query("profiles")
            .filter((q) => 
                q.and(
                    q.eq(q.field("department"), args.department),
                    q.eq(q.field("role"), "worker")
                )
            )
            .collect();
            
        return staff;
    },
});

export const warnWorker = mutation({
    args: {
        workerId: v.string(),
        warningMessage: v.string(),
    },
    handler: async (ctx, args) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) throw new Error("Not authenticated");

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        if (profile?.role !== "head" && profile?.role !== "admin") {
            throw new Error("Only heads and admins can issue warnings.");
        }

        const worker = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", args.workerId))
            .first();

        if (!worker) throw new Error("Worker not found");

        const currentWarnings = worker.warnings || [];
        await ctx.db.patch(worker._id, {
            warnings: [...currentWarnings, args.warningMessage],
        });
    },
});
