import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Animated } from "react-native";
import { useRouter } from "expo-router";
import { GraduationCap, Briefcase } from "lucide-react-native";

export default function RoleSelectionScreen() {
    const router = useRouter();
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 600,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 600,
                useNativeDriver: true,
            })
        ]).start();
    }, []);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <Text style={styles.title}>Uni-Ticket-Hub</Text>
                    <Text style={styles.subtitle}>Select your portal to continue</Text>
                </Animated.View>

                <Animated.View style={[styles.cards, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <TouchableOpacity
                        style={[styles.card, styles.studentCard]}
                        onPress={() => router.push("/(auth)/login?type=student")}
                    >
                        <View style={styles.iconContainer}>
                            <GraduationCap size={48} color="#6366f1" />
                        </View>
                        <Text style={styles.cardTitle}>Student Portal</Text>
                        <Text style={styles.cardDesc}>Raise tickets and track campus issues.</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.card, styles.authorityCard]}
                        onPress={() => router.push("/(auth)/login?type=authority")}
                    >
                        <View style={styles.iconContainer}>
                            <Briefcase size={48} color="#f59e0b" />
                        </View>
                        <Text style={styles.cardTitle}>Authority Portal</Text>
                        <Text style={styles.cardDesc}>Manage tasks, assign jobs, and review analytics.</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0f172a",
    },
    content: {
        flex: 1,
        padding: 24,
        justifyContent: "center",
    },
    header: {
        alignItems: "center",
        marginBottom: 48,
    },
    title: {
        fontSize: 32,
        fontWeight: "bold",
        color: "white",
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: "#94a3b8",
    },
    cards: {
        gap: 24,
    },
    card: {
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        borderRadius: 24,
        padding: 32,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.1)",
    },
    studentCard: {
        borderColor: "rgba(99, 102, 241, 0.3)",
        borderBottomWidth: 4,
    },
    authorityCard: {
        borderColor: "rgba(245, 158, 11, 0.3)",
        borderBottomWidth: 4,
    },
    iconContainer: {
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        padding: 20,
        borderRadius: 20,
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 24,
        fontWeight: "bold",
        color: "white",
        marginBottom: 8,
    },
    cardDesc: {
        fontSize: 14,
        color: "#94a3b8",
        textAlign: "center",
    },
});
