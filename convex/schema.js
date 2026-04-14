import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export default defineSchema({
    ...authTables,

    profiles: defineTable({
        userId: v.string(),
        fullName: v.string(),
        role: v.union(v.literal("student"), v.literal("worker"), v.literal("head"), v.literal("admin")),
        department: v.optional(v.string()),
        warnings: v.optional(v.array(v.string())),
    }).index("by_userId", ["userId"]),

    tickets: defineTable({
        title: v.string(),
        category: v.string(),
        description: v.optional(v.string()),
        status: v.string(),
        fileId: v.optional(v.id("_storage")),
        fileType: v.optional(v.string()),
        userId: v.string(),
        userName: v.string(),
        assignedTo: v.optional(v.string()),
    }).index("by_userId", ["userId"]).index("by_assignedTo", ["assignedTo"]).index("by_category", ["category"]),
});
