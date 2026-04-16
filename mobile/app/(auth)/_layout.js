import { Slot, useRouter } from "expo-router";
import { useConvexAuth } from "convex/react";
import { useEffect } from "react";

export default function AuthLayout() {
    const { isAuthenticated } = useConvexAuth();
    const router = useRouter();

    useEffect(() => {
        if (isAuthenticated) {
            router.replace("/(tabs)");
        }
    }, [isAuthenticated]);

    return <Slot />;
}
