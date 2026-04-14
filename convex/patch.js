import { mutation } from "./_generated/server";

export const fixRoles = mutation({
    args: {},
    handler: async (ctx) => {
        const profiles = await ctx.db.query("profiles").collect();
        let fixedCount = 0;
        for (const p of profiles) {
            if (p.role === "authority") {
                await ctx.db.patch(p._id, { role: "worker", department: "Maintenance" });
                fixedCount++;
            }
        }
        return `Fixed ${fixedCount} profiles.`;
    },
});
