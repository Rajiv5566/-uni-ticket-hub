import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Animated } from "react-native";
import { useRouter, Link, useLocalSearchParams } from "expo-router";
import { useAuthActions } from "@convex-dev/auth/react";
import { LogIn, Mail, Lock } from "lucide-react-native";

export default function LoginScreen() {
    const { type } = useLocalSearchParams();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const { signIn } = useAuthActions();
    const router = useRouter();

    const handleLogin = async () => {
        if (!email || !password) {
            setError("Please fill in all fields");
            return;
        }
        setLoading(true);
        setError("");
        try {
            await signIn("password", { email, password, flow: "signIn" });
            router.replace("/(tabs)");
        } catch (err) {
            setError("Invalid email or password");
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
                    <View style={styles.logoIcon}>
                        <Text style={styles.logoText}>U</Text>
                    </View>
                    <Text style={styles.title}>Uni-Ticket Hub</Text>
                    <Text style={styles.subtitle}>{type === 'student' ? 'Student Sign In' : 'Authority & Staff Sign In'}</Text>
                </Animated.View>

                <Animated.View style={[styles.form, { opacity: formFade, transform: [{ translateY: formFade.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }]}>
                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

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

                    <TouchableOpacity
                        style={[styles.loginBtn, loading && styles.disabledBtn]}
                        onPress={handleLogin}
                        disabled={loading}
                    >
                        <Text style={styles.loginBtnText}>{loading ? "Signing in..." : "Login"}</Text>
                        {!loading && <LogIn size={20} color="white" />}
                    </TouchableOpacity>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Don't have an account? </Text>
                        <Link href={`/(auth)/register?type=${type || 'student'}`} asChild>
                            <TouchableOpacity>
                                <Text style={styles.linkText}>Sign up</Text>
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
        alignItems: "center",
        marginBottom: 48,
    },
    logoIcon: {
        width: 64,
        height: 64,
        backgroundColor: "#6366f1",
        borderRadius: 16,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 20,
        shadowColor: "#6366f1",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    logoText: {
        fontSize: 32,
        fontWeight: "bold",
        color: "white",
    },
    title: {
        fontSize: 28,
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
    loginBtn: {
        backgroundColor: "#6366f1",
        height: 56,
        borderRadius: 12,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 8,
        marginTop: 8,
        shadowColor: "#6366f1",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    disabledBtn: {
        opacity: 0.7,
    },
    loginBtnText: {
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
});
