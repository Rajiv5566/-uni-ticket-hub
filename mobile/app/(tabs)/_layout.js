import { Tabs } from "expo-router";
import { LayoutDashboard, Ticket, UserCircle } from "lucide-react-native";

export default function TabsLayout() {
    return (
        <Tabs
            screenOptions={{
                tabBarActiveTintColor: "#6366f1",
                tabBarInactiveTintColor: "#94a3b8",
                tabBarStyle: {
                    backgroundColor: "#0f172a",
                    borderTopColor: "rgba(255, 255, 255, 0.1)",
                    height: 64,
                    paddingBottom: 8,
                    paddingTop: 8,
                },
                headerStyle: {
                    backgroundColor: "#0f172a",
                },
                headerTitleStyle: {
                    color: "white",
                    fontWeight: "bold",
                },
                headerShadowVisible: false,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: "Dashboard",
                    tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
                }}
            />
            <Tabs.Screen
                name="tickets"
                options={{
                    title: "Tickets",
                    tabBarIcon: ({ color, size }) => <Ticket size={size} color={color} />,
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: "Profile",
                    tabBarIcon: ({ color, size }) => <UserCircle size={size} color={color} />,
                }}
            />
        </Tabs>
    );
}
