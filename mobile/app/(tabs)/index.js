import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, Animated } from "react-native";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useRouter } from "expo-router";
import { useAuthActions } from "@convex-dev/auth/react";
import { AlertCircle, Clock, CheckCircle, Plus, AlertTriangle } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation } from "convex/react";

export default function DashboardScreen() {
    const profile = useQuery(api.profiles.getProfile);
    const tickets = useQuery(api.tickets.getTickets);
    // Only heads fetch their department workers
    const workers = useQuery(api.users.getWorkersByDepartment, 
        profile?.role === "head" ? { department: profile.department || "" } : "skip"
    );
    const createProfile = useMutation(api.users.createProfile);
    const { signOut } = useAuthActions();
    const router = useRouter();

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
        if (profile !== undefined && tickets !== undefined) {
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true })
            ]).start();
        }

        // Process pending profile from registration if profile is null
        const checkPendingProfile = async () => {
            if (profile === null) {
                try {
                    const pendingStr = await AsyncStorage.getItem("pendingProfile");
                    if (pendingStr) {
                        const pendingProfile = JSON.parse(pendingStr);
                        await createProfile(pendingProfile);
                        await AsyncStorage.removeItem("pendingProfile");
                    } else {
                        await signOut();
                        router.replace("/(auth)/role-selection");
                    }
                } catch (e) {
                    console.error("Failed creating pending profile:", e);
                    await signOut();
                    router.replace("/(auth)/role-selection");
                }
            }
        };
        checkPendingProfile();
    }, [profile, tickets]);

    // Handle initial loading OR when profile is newly created but syncing
    if (profile === undefined || profile === null || tickets === undefined) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6366f1" />
            </View>
        );
    }

    const now = Date.now();
    const OVERDUE_MS = 24 * 60 * 60 * 1000;

    const pendingCount = tickets.filter(t => t.status !== "Resolved").length;
    const inProgressCount = tickets.filter(t => t.status === "In Progress").length;
    const resolvedCount = tickets.filter(t => t.status === "Resolved").length;
    const overdueCount = tickets.filter(t => t.status !== "Resolved" && (now - t._creationTime > OVERDUE_MS)).length;

    return (
        <SafeAreaView style={styles.container}>
            <Animated.ScrollView contentContainerStyle={styles.scrollContent} style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                <View style={styles.header}>
                    <Text style={styles.welcome}>Welcome back,</Text>
                    <Text style={styles.name}>{profile?.fullName || "User"}</Text>
                    {profile?.role !== "student" && (
                        <Text style={styles.roleTag}>
                            {profile?.role.toUpperCase()} {profile?.department ? `• ${profile.department}` : ""}
                        </Text>
                    )}
                </View>

                <View style={styles.statsGrid}>
                    <View style={[styles.statCard, styles.cardPending]}>
                        <AlertCircle size={24} color="#f59e0b" />
                        <Text style={styles.statValue}>{pendingCount}</Text>
                        <Text style={styles.statLabel}>{profile?.role === "student" ? "Active" : "Pending"}</Text>
                    </View>
                    <View style={[styles.statCard, styles.cardInProgress]}>
                        <Clock size={24} color="#6366f1" />
                        <Text style={styles.statValue}>{inProgressCount}</Text>
                        <Text style={styles.statLabel}>In Progress</Text>
                    </View>
                    <View style={[styles.statCard, styles.cardResolved]}>
                        <CheckCircle size={24} color="#10b981" />
                        <Text style={styles.statValue}>{resolvedCount}</Text>
                        <Text style={styles.statLabel}>Resolved</Text>
                    </View>
                    <View style={[styles.statCard, styles.cardOverdue]}>
                        <AlertTriangle size={24} color="#ef4444" />
                        <Text style={styles.statValue}>{overdueCount}</Text>
                        <Text style={styles.statLabel}>Overdue</Text>
                    </View>
                </View>

                <View style={styles.section}>
                    {profile?.role === "worker" ? (
                        <>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>Unassigned Tasks</Text>
                                <TouchableOpacity onPress={() => router.push("/(tabs)/tickets")}>
                                    <Text style={styles.seeAll}>See All</Text>
                                </TouchableOpacity>
                            </View>
                            {tickets.filter(t => !t.assignedTo).slice(0, 3).map(ticket => (
                                <TouchableOpacity
                                    key={ticket._id}
                                    style={styles.ticketItem}
                                    onPress={() => router.push({ pathname: "/(tabs)/tickets", params: { id: ticket._id } })}
                                >
                                    <View style={styles.ticketInfo}>
                                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                            <Text style={styles.ticketTitle} numberOfLines={1}>{ticket.title}</Text>
                                            {(now - ticket._creationTime > OVERDUE_MS) && ticket.status !== "Resolved" && (
                                                <View style={{ backgroundColor: "#ef4444", borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2 }}>
                                                    <Text style={{ fontSize: 8, color: "white", fontWeight: "bold" }}>OVERDUE</Text>
                                                </View>
                                            )}
                                        </View>
                                        <Text style={styles.ticketId}>#{ticket._id.slice(-6)} • {new Date(ticket._creationTime).toLocaleDateString()}</Text>
                                    </View>
                                    <View style={[styles.statusBadge, styles[ticket.status.toLowerCase().replace(" ", "")]]}>
                                        <Text style={styles.statusText}>{ticket.status}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                            {tickets.filter(t => !t.assignedTo).length === 0 && (
                                <Text style={styles.emptyText}>No unassigned tasks.</Text>
                            )}

                            <View style={[styles.sectionHeader, { marginTop: 24 }]}>
                                <Text style={styles.sectionTitle}>My Assigned Tasks</Text>
                            </View>
                            {tickets.filter(t => t.assignedTo).slice(0, 3).map(ticket => (
                                <TouchableOpacity
                                    key={ticket._id}
                                    style={[styles.ticketItem, { borderColor: "rgba(99, 102, 241, 0.3)", backgroundColor: "rgba(99, 102, 241, 0.05)" }]}
                                    onPress={() => router.push({ pathname: "/(tabs)/tickets", params: { id: ticket._id } })}
                                >
                                    <View style={styles.ticketInfo}>
                                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                            <Text style={styles.ticketTitle} numberOfLines={1}>{ticket.title}</Text>
                                            {(now - ticket._creationTime > OVERDUE_MS) && ticket.status !== "Resolved" && (
                                                <View style={{ backgroundColor: "#ef4444", borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2 }}>
                                                    <Text style={{ fontSize: 8, color: "white", fontWeight: "bold" }}>OVERDUE</Text>
                                                </View>
                                            )}
                                        </View>
                                        <Text style={styles.ticketId}>#{ticket._id.slice(-6)} • {new Date(ticket._creationTime).toLocaleDateString()}</Text>
                                    </View>
                                    <View style={[styles.statusBadge, styles[ticket.status.toLowerCase().replace(" ", "")]]}>
                                        <Text style={styles.statusText}>{ticket.status}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                            {tickets.filter(t => t.assignedTo).length === 0 && (
                                <Text style={styles.emptyText}>No tasks assigned to you yet.</Text>
                            )}
                        </>
                    ) : (
                        <>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>
                                    {profile?.role === "student" ? "Recent Tickets" : "Department Tickets"}
                                </Text>
                                <TouchableOpacity onPress={() => router.push("/(tabs)/tickets")}>
                                    <Text style={styles.seeAll}>See All</Text>
                                </TouchableOpacity>
                            </View>

                            {tickets.slice(0, 3).map(ticket => (
                                <TouchableOpacity
                                    key={ticket._id}
                                    style={styles.ticketItem}
                                    onPress={() => router.push({ pathname: "/(tabs)/tickets", params: { id: ticket._id } })}
                                >
                                    <View style={styles.ticketInfo}>
                                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                            <Text style={styles.ticketTitle} numberOfLines={1}>{ticket.title}</Text>
                                            {(now - ticket._creationTime > OVERDUE_MS) && ticket.status !== "Resolved" && (
                                                <View style={{ backgroundColor: "#ef4444", borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2 }}>
                                                    <Text style={{ fontSize: 8, color: "white", fontWeight: "bold" }}>OVERDUE</Text>
                                                </View>
                                            )}
                                        </View>
                                        <Text style={styles.ticketId}>#{ticket._id.slice(-6)} • {new Date(ticket._creationTime).toLocaleDateString()}</Text>
                                    </View>
                                    <View style={[styles.statusBadge, styles[ticket.status.toLowerCase().replace(" ", "")]]}>
                                        <Text style={styles.statusText}>{ticket.status}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}

                            {tickets.length === 0 && (
                                <Text style={styles.emptyText}>No tickets found.</Text>
                            )}
                        </>
                    )}
                </View>

                {profile?.role === "head" && workers && workers.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Workers</Text>
                        </View>
                        {workers.map(w => (
                            <View key={w._id} style={styles.workerItem}>
                                <Text style={styles.workerName}>{w.fullName}</Text>
                            </View>
                        ))}
                    </View>
                )}

            </Animated.ScrollView>

            {profile?.role === "student" && (
                <TouchableOpacity
                    style={styles.fab}
                    onPress={() => router.push("/(tabs)/tickets?action=new")}
                >
                    <Plus size={32} color="white" />
                </TouchableOpacity>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0f172a",
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: "#0f172a",
        justifyContent: "center",
        alignItems: "center",
    },
    scrollContent: {
        padding: 24,
    },
    header: {
        marginBottom: 32,
    },
    welcome: {
        fontSize: 16,
        color: "#94a3b8",
    },
    name: {
        fontSize: 28,
        fontWeight: "bold",
        color: "white",
    },
    roleTag: {
        fontSize: 14,
        color: "#6366f1",
        fontWeight: "bold",
        marginTop: 4,
    },
    statsGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 40,
    },
    statCard: {
        width: "48%",
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: "center",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    cardPending: {
        backgroundColor: "rgba(245, 158, 11, 0.1)",
        borderColor: "rgba(245, 158, 11, 0.2)",
        shadowColor: "#f59e0b",
    },
    cardInProgress: {
        backgroundColor: "rgba(99, 102, 241, 0.1)",
        borderColor: "rgba(99, 102, 241, 0.2)",
        shadowColor: "#6366f1",
    },
    cardResolved: {
        backgroundColor: "rgba(16, 185, 129, 0.1)",
        borderColor: "rgba(16, 185, 129, 0.2)",
        shadowColor: "#10b981",
    },
    cardOverdue: {
        backgroundColor: "rgba(239, 68, 68, 0.1)",
        borderColor: "rgba(239, 68, 68, 0.2)",
        shadowColor: "#ef4444",
    },
    statValue: {
        fontSize: 24,
        fontWeight: "bold",
        color: "white",
        marginTop: 8,
    },
    statLabel: {
        fontSize: 12,
        color: "#94a3b8",
        marginTop: 4,
        fontWeight: "500",
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "white",
    },
    seeAll: {
        color: "#6366f1",
        fontSize: 14,
        fontWeight: "600",
    },
    ticketItem: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "rgba(255, 255, 255, 0.04)",
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.08)",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 3,
    },
    ticketInfo: {
        flex: 1,
        marginRight: 12,
    },
    ticketTitle: {
        color: "white",
        fontSize: 16,
        fontWeight: "600",
    },
    workerItem: {
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        padding: 16,
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.1)",
    },
    workerName: {
        color: "white",
        fontSize: 16,
        fontWeight: "500",
    },
    ticketId: {
        color: "#94a3b8",
        fontSize: 12,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    statusText: {
        fontSize: 10,
        fontWeight: "bold",
        textTransform: "uppercase",
    },
    open: { backgroundColor: "rgba(245, 158, 11, 0.2)" },
    inprogress: { backgroundColor: "rgba(99, 102, 241, 0.2)" },
    resolved: { backgroundColor: "rgba(16, 185, 129, 0.2)" },
    statusText_open: { color: "#f59e0b" },
    statusText_inprogress: { color: "#6366f1" },
    statusText_resolved: { color: "#10b981" },
    emptyText: {
        color: "#94a3b8",
        textAlign: "center",
        marginTop: 20,
        fontStyle: "italic",
    },
    fab: {
        position: "absolute",
        right: 24,
        bottom: 24,
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: "#6366f1",
        justifyContent: "center",
        alignItems: "center",
        shadowColor: "#6366f1",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 8,
    },
});
