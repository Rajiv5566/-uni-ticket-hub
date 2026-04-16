import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Animated } from "react-native";
import { useRouter, Link, useLocalSearchParams } from "expo-router";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { UserPlus, Mail, Lock, User } from "lucide-react-native";

export default function RegisterScreen() {
    const { type } = useLocalSearchParams();
    const isAuthority = type === 'authority';
    
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState(isAuthority ? "worker" : "student");
    const [department, setDepartment] = useState("Maintenance");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const { signIn } = useAuthActions();
    const createProfile = useMutation(api.users.createProfile);
    const router = useRouter();

    const handleRegister = async () => {
        if (!fullName || !email || !password) {
            setError("Please fill in all fields");
            return;
        }

        const emailLower = email.toLowerCase();
        if (!emailLower.endsWith("sharda.ac.in") && !emailLower.endsWith("sharda.edu.in") && !emailLower.endsWith("sharda.in")) {
            setError("Only Sharda University email IDs are allowed.");
            return;
        }

        setLoading(true);
        setError("");
        try {
            const profileData = {
                fullName,
                role,
                department: ["worker", "head"].includes(role) ? department : undefined
            };
            await AsyncStorage.setItem("pendingProfile", JSON.stringify(profileData));

            await signIn("password", { 
                fullName, 
                email, 
                password, 
                role, 
                department: ["worker", "head"].includes(role) ? department : undefined,
                flow: "signUp" 
            });
            router.replace("/(tabs)");
        } catch (err) {
            setError("Registration failed. Try again.");
            setLoading(false);
        }
    };

    const formFade = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(formFade, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
        }).start();
    }, []);

    return (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Animated.View style={[styles.header, { opacity: formFade, transform: [{ translateY: formFade.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
                    <Text style={styles.title}>{isAuthority ? 'Staff Registration' : 'Student Registration'}</Text>
                    <Text style={styles.subtitle}>Join the Uni-Ticket community</Text>
                </Animated.View>

                <Animated.View style={[styles.form, { opacity: formFade, transform: [{ translateY: formFade.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }]}>
                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    <View style={styles.inputContainer}>
                        <User size={20} color="#94a3b8" style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Full Name"
                            placeholderTextColor="#94a3b8"
                            value={fullName}
                            onChangeText={setFullName}
                        />
                    </View>

                    <View style={styles.inputContainer}>
                        <Mail size={20} color="#94a3b8" style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Email address"
                            placeholderTextColor="#94a3b8"
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />
                    </View>

                    <View style={styles.inputContainer}>
                        <Lock size={20} color="#94a3b8" style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Password"
                            placeholderTextColor="#94a3b8"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />
                    </View>

                    {isAuthority && (
                        <View style={styles.roleContainer}>
                            <Text style={styles.roleLabel}>I am a:</Text>
                            <View style={styles.roleButtons}>
                                {["worker", "head"].map(r => (
                                    <TouchableOpacity
                                        key={r}
                                        style={[styles.roleBtn, role === r && styles.roleBtnActive]}
                                        onPress={() => setRole(r)}
                                    >
                                        <Text style={[styles.roleBtnText, role === r && styles.roleBtnTextActive]}>
                                            {r.charAt(0).toUpperCase() + r.slice(1)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    {["worker", "head"].includes(role) && (
                        <View style={styles.roleContainer}>
                            <Text style={styles.roleLabel}>Department:</Text>
                            <View style={[styles.roleButtons, { flexWrap: "wrap", justifyContent: "flex-start", gap: 8 }]}>
                                {["Maintenance", "IT Services", "Electrician", "Cleaning", "Academic", "Hostel"].map(d => (
                                    <TouchableOpacity
                                        key={d}
                                        style={[styles.catBtn, department === d && styles.roleBtnActive]}
                                        onPress={() => setDepartment(d)}
                                    >
                                        <Text style={[styles.roleBtnText, department === d && styles.roleBtnTextActive]}>
                                            {d}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    <TouchableOpacity
                        style={[styles.registerBtn, loading && styles.disabledBtn]}
                        onPress={handleRegister}
                        disabled={loading}
                    >
                        <Text style={styles.registerBtnText}>{loading ? "Creating..." : "Sign Up"}</Text>
                        {!loading && <UserPlus size={20} color="white" />}
                    </TouchableOpacity>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Already have an account? </Text>
                        <Link href={`/(auth)/login?type=${type || 'student'}`} asChild>
                            <TouchableOpacity>
                                <Text style={styles.linkText}>Login</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </Animated.View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0f172a",
    },
    scrollContent: {
        flexGrow: 1,
        padding: 24,
        justifyContent: "center",
    },
    header: {
        marginBottom: 32,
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
    form: {
        gap: 16,
    },
    errorText: {
        color: "#ef4444",
        backgroundColor: "rgba(239, 68, 68, 0.1)",
        padding: 12,
        borderRadius: 8,
        textAlign: "center",
        fontSize: 14,
    },
    inputContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.1)",
        borderRadius: 12,
        paddingHorizontal: 16,
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        height: 56,
        color: "white",
        fontSize: 16,
    },
    roleContainer: {
        marginTop: 8,
    },
    roleLabel: {
        color: "#94a3b8",
        fontSize: 14,
        marginBottom: 12,
        fontWeight: "500",
    },
    roleButtons: {
        flexDirection: "row",
        gap: 12,
    },
    roleBtn: {
        flex: 1,
        height: 48,
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.1)",
    },
    roleBtnActive: {
        backgroundColor: "#6366f1",
        borderColor: "#6366f1",
    },
    roleBtnText: {
        color: "#94a3b8",
        fontSize: 15,
        fontWeight: "600",
    },
    roleBtnTextActive: {
        color: "white",
    },
    registerBtn: {
        backgroundColor: "#6366f1",
        height: 56,
        borderRadius: 12,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 8,
        marginTop: 16,
        shadowColor: "#6366f1",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    disabledBtn: {
        opacity: 0.7,
    },
    registerBtnText: {
        color: "white",
        fontSize: 18,
        fontWeight: "600",
    },
    footer: {
        flexDirection: "row",
        justifyContent: "center",
        marginTop: 24,
    },
    footerText: {
        color: "#94a3b8",
        fontSize: 15,
    },
    linkText: {
        color: "#6366f1",
        fontSize: 15,
        fontWeight: "600",
    },
    catBtn: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.1)",
        alignItems: "center",
        justifyContent: "center",
        minWidth: "47%",
    },
});
