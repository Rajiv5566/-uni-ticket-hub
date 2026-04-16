import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Animated, ScrollView } from "react-native";
import { useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "../../convex/_generated/api";
import { useRouter } from "expo-router";
import { User, Mail, Shield, LogOut, ChevronRight } from "lucide-react-native";

export default function ProfileScreen() {
    const profile = useQuery(api.profiles.getProfile);
    const { signOut } = useAuthActions();
    const router = useRouter();

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true })
        ]).start();
    }, []);

    const handleLogout = async () => {
        await signOut();
        router.replace("/(auth)/role-selection");
    };

    return (
        <SafeAreaView style={styles.container}>
            <Animated.ScrollView contentContainerStyle={{flexGrow: 1}} style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                <View style={styles.header}>
                    <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{profile?.fullName?.charAt(0) || "U"}</Text>
                </View>
                <Text style={styles.name}>{profile?.fullName || "Loading..."}</Text>
                <View style={[styles.roleBadge, profile?.role !== "student" ? styles.bgAuth : styles.bgStudent]}>
                    <Text style={styles.roleText}>{profile?.role?.toUpperCase() || "..."}</Text>
                </View>
            </View>

            <View style={styles.menu}>
                <View style={styles.menuItem}>
                    <View style={[styles.iconBox, { backgroundColor: "rgba(99, 102, 241, 0.1)" }]}>
                        <Mail size={20} color="#6366f1" />
                    </View>
                    <View style={styles.menuInfo}>
                        <Text style={styles.menuLabel}>Email Address</Text>
                        <Text style={styles.menuValue}>{profile?.email || "email@sharda.ac.in"}</Text>
                    </View>
                </View>

                <View style={styles.menuItem}>
                    <View style={[styles.iconBox, { backgroundColor: "rgba(16, 185, 129, 0.1)" }]}>
                        <Shield size={20} color="#10b981" />
                    </View>
                    <View style={styles.menuInfo}>
                        <Text style={styles.menuLabel}>Account Status</Text>
                        <Text style={styles.menuValue}>Verified</Text>
                    </View>
                </View>

                <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                    <View style={[styles.iconBox, { backgroundColor: "rgba(239, 68, 68, 0.1)" }]}>
                        <LogOut size={20} color="#ef4444" />
                    </View>
                    <Text style={styles.logoutText}>Sign Out</Text>
                    <ChevronRight size={20} color="#475569" />
                </TouchableOpacity>
            </View>

            <View style={{ marginTop: "auto", paddingBottom: 24 }}>
                <Text style={styles.version}>Uni-Ticket Hub v1.0.0</Text>
            </View>
            </Animated.ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#0f172a" },
    header: { alignItems: "center", paddingVertical: 40, borderBottomWidth: 1, borderBottomColor: "rgba(255, 255, 255, 0.05)" },
    avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: "#1e293b", justifyContent: "center", alignItems: "center", marginBottom: 16, borderWidth: 4, borderColor: "rgba(99, 102, 241, 0.2)" },
    avatarText: { fontSize: 40, fontWeight: "bold", color: "#6366f1" },
    name: { fontSize: 24, fontWeight: "bold", color: "white", marginBottom: 8 },
    roleBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
    roleText: { color: "white", fontSize: 10, fontWeight: "bold" },
    bgStudent: { backgroundColor: "#6366f1" },
    bgAuth: { backgroundColor: "#f59e0b" },

    menu: { padding: 24, gap: 16 },
    menuItem: { flexDirection: "row", alignItems: "center", padding: 16, backgroundColor: "rgba(255, 255, 255, 0.03)", borderRadius: 16 },
    iconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center", marginRight: 16 },
    menuInfo: { flex: 1 },
    menuLabel: { color: "#94a3b8", fontSize: 12, marginBottom: 2 },
    menuValue: { color: "white", fontSize: 15, fontWeight: "500" },

    logoutBtn: { flexDirection: "row", alignItems: "center", padding: 16, backgroundColor: "rgba(239, 68, 68, 0.05)", borderRadius: 16, marginTop: 20 },
    logoutText: { flex: 1, color: "#ef4444", fontSize: 16, fontWeight: "600" },
    version: { textAlign: "center", color: "#475569", fontSize: 12, marginTop: "auto", marginBottom: 24 },
});
