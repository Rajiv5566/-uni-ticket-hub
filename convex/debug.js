import { query } from "./_generated/server";

export const dump = query({
    args: {},
    handler: async (ctx) => {
        const profiles = await ctx.db.query("profiles").collect();
        const tickets = await ctx.db.query("tickets").collect();
        return { profiles, tickets };
    },
});
