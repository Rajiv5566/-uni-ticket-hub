import { mutation } from "./_generated/server";

export const seed = mutation({
    args: {},
    handler: async (ctx) => {
        const studentEmail = "student@demo.com";
        const adminEmail = "admin@demo.com";

        // 1. Get the new users
        const studentUser = await ctx.db.query("users").filter(q => q.eq(q.field("email"), studentEmail)).first();
        const adminUser = await ctx.db.query("users").filter(q => q.eq(q.field("email"), adminEmail)).first();

        if (!studentUser || !adminUser) {
            return `Users not found yet.Please make sure to sign up ${studentEmail} and ${adminEmail} first.`;
        }

        // 2. Remove the old "hardcoded ID" profiles
        const oldProfiles = await ctx.db.query("profiles").filter(q => q.or(q.eq(q.field("userId"), "demo-student-id"), q.eq(q.field("userId"), "demo-authority-id"))).collect();
        for (const p of oldProfiles) {
            await ctx.db.delete(p._id);
        }

        // 3. Update all seeded tickets to use the New Student's ID
        // Supporting both the old 'demo-student-id' and 'demo-id' just in case
        const tickets = await ctx.db.query("tickets").filter(q => q.or(q.eq(q.field("userId"), "demo-student-id"), q.eq(q.field("userId"), "demo-id"))).collect();
        for (const t of tickets) {
            await ctx.db.patch(t._id, {
                userId: studentUser._id,
                userName: "John Student"
            });
        }

        return `Successfully linked ${tickets.length} tickets to ${studentEmail} (${studentUser._id}). Cleanup complete.`;
    },
});
