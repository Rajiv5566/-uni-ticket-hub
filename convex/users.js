import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { auth } from "./auth";

// Get the current user's profile
export const getProfile = query({
    args: {},
    handler: async (ctx) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) return null;

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        return profile;
    },
});

// Create or update a user profile (called after sign-up)
export const createProfile = mutation({
    args: {
        fullName: v.string(),
        role: v.union(v.literal("student"), v.literal("worker"), v.literal("head"), v.literal("admin")),
        department: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) throw new Error("Not authenticated");

        // Check if profile already exists
        const existing = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        if (existing) {
            await ctx.db.patch(existing._id, {
                fullName: args.fullName,
                role: args.role,
                department: args.department,
            });
            return existing._id;
        }

        return await ctx.db.insert("profiles", {
            userId,
            fullName: args.fullName,
            role: args.role,
            department: args.department,
        });
    },
});

// Get workers for a specific department (for Heads)
export const getWorkersByDepartment = query({
    args: { department: v.string() },
    handler: async (ctx, args) => {
        const userId = await auth.getUserId(ctx);
        if (!userId) return [];

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first();

        // Only Heads and Admins can see this
        if (profile?.role !== "head" && profile?.role !== "admin") {
            return [];
        }

        const allDocs = await ctx.db.query("profiles").collect();
        return allDocs.filter(p => p.role === "worker" && p.department === args.department);
    },
});
