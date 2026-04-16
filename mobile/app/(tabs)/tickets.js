import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, ActivityIndicator, TextInput, Modal, ScrollView, Image, Animated } from "react-native";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useLocalSearchParams } from "expo-router";
import { Search, Filter, Plus, X, Image as ImageIcon, Video, Send } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";

export default function TicketListScreen() {
    const { action, id } = useLocalSearchParams();
    const profile = useQuery(api.profiles.getProfile);
    const tickets = useQuery(api.tickets.getTickets);
    const createTicket = useMutation(api.tickets.createTicket);
    const generateUploadUrl = useMutation(api.tickets.generateUploadUrl);
    const updateStatus = useMutation(api.tickets.updateTicketStatus);
    const assignTicket = useMutation(api.tickets.assignTicket);

    const workers = useQuery(api.users.getWorkersByDepartment, 
        profile?.role === "head" ? { department: profile.department || "" } : "skip"
    );

    const [search, setSearch] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [isRaising, setIsRaising] = useState(false);

    const [newTicket, setNewTicket] = useState({ title: "", description: "", category: "Maintenance" });
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        if (action === "new") {
            setIsRaising(true);
            setIsModalOpen(true);
        } else if (id && tickets) {
            const ticket = tickets.find(t => t._id === id);
            if (ticket) {
                setSelectedTicket(ticket);
                setIsRaising(false);
                setIsModalOpen(true);
            }
        }
    }, [action, id, tickets]);

    const listFadeAnim = useRef(new Animated.Value(0)).current;
    
    useEffect(() => {
        if (tickets) {
            Animated.timing(listFadeAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
            }).start();
        }
    }, [tickets]);

    const now = Date.now();
    const OVERDUE_MS = 24 * 60 * 60 * 1000;

    const filteredTickets = tickets?.filter(t =>
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.userName.toLowerCase().includes(search.toLowerCase())
    );

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.All,
            allowsEditing: true,
            quality: 1,
        });

        if (!result.canceled) {
            setSelectedFile(result.assets[0]);
        }
    };

    const handleRaiseTicket = async () => {
        if (!newTicket.title) return;
        setUploading(true);
        try {
            let fileId = undefined;
            let fileType = undefined;

            if (selectedFile) {
                const postUrl = await generateUploadUrl();
                const response = await fetch(selectedFile.uri);
                const blob = await response.blob();

                const result = await fetch(postUrl, {
                    method: "POST",
                    headers: { "Content-Type": selectedFile.mimeType || "image/jpeg" },
                    body: blob,
                });

                if (!result.ok) {
                    const errorResponse = await result.text();
                    throw new Error("Upload failed: " + errorResponse);
                }

                const { storageId } = await result.json();
                fileId = storageId;
                fileType = selectedFile.mimeType || "image/jpeg";
            }

            await createTicket({
                ...newTicket,
                fileId,
                fileType,
            });

            setIsModalOpen(false);
            setNewTicket({ title: "", description: "", category: "Maintenance" });
            setSelectedFile(null);
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setUploading(false);
        }
    };

    const renderTicket = ({ item }) => (
        <TouchableOpacity
            style={styles.ticketCard}
            onPress={() => {
                setSelectedTicket(item);
                setIsRaising(false);
                setIsModalOpen(true);
            }}
        >
            <View style={styles.ticketHeader}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={styles.ticketId}>#{item._id.slice(-6)}</Text>
                    {(now - item._creationTime > OVERDUE_MS) && item.status !== "Resolved" && (
                        <View style={{ backgroundColor: "#ef4444", borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2 }}>
                            <Text style={{ fontSize: 8, color: "white", fontWeight: "bold" }}>OVERDUE</Text>
                        </View>
                    )}
                </View>
                <View style={[styles.statusBadge, styles[item.status.toLowerCase().replace(" ", "")]]}>
                    <Text style={styles.statusText}>{item.status}</Text>
                </View>
            </View>
            <Text style={styles.ticketTitle}>{item.title}</Text>
            <View style={styles.ticketFooter}>
                <Text style={styles.ticketUser}>{item.userName}</Text>
                <Text style={styles.ticketDate}>{new Date(item._creationTime).toLocaleDateString()}</Text>
            </View>
        </TouchableOpacity>
    );

    if (!tickets) return <ActivityIndicator style={{ flex: 1 }} color="#6366f1" />;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Search size={20} color="#94a3b8" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search tickets..."
                        placeholderTextColor="#94a3b8"
                        value={search}
                        onChangeText={setSearch}
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch("")} style={{ padding: 4 }}>
                            <X size={20} color="#94a3b8" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <Animated.FlatList
                data={filteredTickets}
                renderItem={renderTicket}
                keyExtractor={item => item._id}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={<Text style={styles.emptyText}>No tickets found.</Text>}
                style={{ opacity: listFadeAnim, transform: [{ translateY: listFadeAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}
            />

            {/* Ticket Modal */}
            <Modal
                visible={isModalOpen}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setIsModalOpen(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>{isRaising ? "New Ticket" : "Ticket Details"}</Text>
                            <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                                <X size={24} color="#94a3b8" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody}>
                            {isRaising ? (
                                <View style={styles.form}>
                                    <Text style={styles.label}>Title</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={newTicket.title}
                                        onChangeText={t => setNewTicket({ ...newTicket, title: t })}
                                        placeholder="Brief summary of the issue"
                                        placeholderTextColor="#475569"
                                    />

                                    <Text style={styles.label}>Category</Text>
                                    <View style={styles.categoryPicker}>
                                        {["Maintenance", "IT Services", "Electrician", "Cleaning", "Academic", "Hostel"].map(c => (
                                            <TouchableOpacity
                                                key={c}
                                                style={[styles.catBtn, newTicket.category === c && styles.catBtnActive]}
                                                onPress={() => setNewTicket({ ...newTicket, category: c })}
                                            >
                                                <Text style={[styles.catBtnText, newTicket.category === c && styles.catBtnTextActive]}>{c}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    <Text style={styles.label}>Description</Text>
                                    <TextInput
                                        style={[styles.input, styles.textArea]}
                                        multiline
                                        numberOfLines={4}
                                        value={newTicket.description}
                                        onChangeText={t => setNewTicket({ ...newTicket, description: t })}
                                        placeholder="Provide more details..."
                                        placeholderTextColor="#475569"
                                    />

                                    <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
                                        {selectedFile ? (
                                            <Image source={{ uri: selectedFile.uri }} style={styles.preview} />
                                        ) : (
                                            <View style={styles.uploadPlaceholder}>
                                                <ImageIcon size={32} color="#6366f1" />
                                                <Text style={styles.uploadText}>Add Photo/Video</Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <View style={styles.details}>
                                    <View style={[styles.statusBadgeLarge, styles[selectedTicket?.status.toLowerCase().replace(" ", "")]]}>
                                        <Text style={styles.statusTextLarge}>{selectedTicket?.status}</Text>
                                    </View>
                                    <Text style={styles.detailTitle}>{selectedTicket?.title}</Text>
                                    <Text style={styles.detailMeta}>{selectedTicket?.category} • Raised by {selectedTicket?.userName}</Text>
                                    <Text style={styles.detailDesc}>{selectedTicket?.description}</Text>

                                    {selectedTicket?.fileUrl && (
                                        <Image source={{ uri: selectedTicket.fileUrl }} style={styles.detailImage} resizeMode="contain" />
                                    )}

                                    {profile?.role === "head" && (
                                        <View style={styles.authActions}>
                                            <Text style={styles.label}>Assign to Worker</Text>
                                            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8}}>
                                                {workers?.map(w => (
                                                    <TouchableOpacity
                                                        key={w._id}
                                                        style={[styles.statusBtn, selectedTicket?.assignedTo === w.userId && styles.statusBtnActive]}
                                                        onPress={() => assignTicket({ ticketId: selectedTicket._id, workerId: w.userId })}
                                                    >
                                                        <Text style={styles.statusBtnText}>{w.fullName}</Text>
                                                    </TouchableOpacity>
                                                ))}
                                                {workers?.length === 0 && <Text style={{color: '#94a3b8'}}>No workers found in department.</Text>}
                                            </View>
                                        </View>
                                    )}

                                    {profile?.role === "worker" && !selectedTicket?.assignedTo && (
                                        <View style={styles.authActions}>
                                            <TouchableOpacity
                                                style={[styles.submitBtn, { backgroundColor: '#10b981', marginTop: 0 }]}
                                                onPress={() => assignTicket({ ticketId: selectedTicket._id, workerId: profile.userId })}
                                            >
                                                <Text style={styles.submitBtnText}>Claim Task</Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}

                                    {profile?.role !== "student" && (
                                        <View style={styles.authActions}>
                                            <Text style={styles.label}>Update Status</Text>
                                            <View style={styles.statusButtons}>
                                                {["Open", "In Progress", "Resolved"].map(s => (
                                                    <TouchableOpacity
                                                        key={s}
                                                        style={[styles.statusBtn, selectedTicket?.status === s && styles.statusBtnActive]}
                                                        onPress={() => updateStatus({ ticketId: selectedTicket._id, status: s })}
                                                    >
                                                        <Text style={styles.statusBtnText}>{s}</Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                        </View>
                                    )}
                                </View>
                            )}
                        </ScrollView>

                        {isRaising && (
                            <TouchableOpacity
                                style={[styles.submitBtn, uploading && styles.disabledBtn]}
                                onPress={handleRaiseTicket}
                                disabled={uploading}
                            >
                                <Text style={styles.submitBtnText}>{uploading ? "Uploading..." : "Submit Ticket"}</Text>
                                {!uploading && <Send size={20} color="white" />}
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#0f172a" },
    searchContainer: { padding: 16, borderBottomWidth: 1, borderBottomColor: "rgba(255, 255, 255, 0.1)" },
    searchBar: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: 12, paddingHorizontal: 12, height: 48 },
    searchInput: { flex: 1, color: "white", marginLeft: 8, fontSize: 16 },
    listContent: { padding: 16 },
    ticketCard: { 
        backgroundColor: "rgba(255, 255, 255, 0.04)", 
        borderRadius: 16, 
        padding: 16, 
        marginBottom: 16, 
        borderWidth: 1, 
        borderColor: "rgba(255, 255, 255, 0.08)",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 3,
    },
    ticketHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    ticketId: { color: "#94a3b8", fontFamily: "monospace", fontSize: 12 },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    statusText: { fontSize: 10, fontWeight: "bold", textTransform: "uppercase", color: "white" },
    ticketTitle: { color: "white", fontSize: 16, fontWeight: "600", marginBottom: 12 },
    ticketFooter: { flexDirection: "row", justifyContent: "space-between" },
    ticketUser: { color: "#94a3b8", fontSize: 13 },
    ticketDate: { color: "#475569", fontSize: 12 },

    open: { backgroundColor: "rgba(245, 158, 11, 0.2)" },
    inprogress: { backgroundColor: "rgba(99, 102, 241, 0.2)" },
    resolved: { backgroundColor: "rgba(16, 185, 129, 0.2)" },

    modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
    modalContent: { backgroundColor: "#1e293b", borderTopLeftRadius: 32, borderTopRightRadius: 32, height: "90%", padding: 24 },
    modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
    modalTitle: { color: "white", fontSize: 20, fontWeight: "bold" },
    modalBody: { flex: 1 },

    form: { gap: 16 },
    label: { color: "#94a3b8", fontSize: 14, fontWeight: "600", marginBottom: 4 },
    input: { backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: 12, padding: 16, color: "white", fontSize: 16, borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.1)" },
    textArea: { height: 120, textAlignVertical: "top" },
    categoryPicker: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    catBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: "rgba(255, 255, 255, 0.05)", borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.1)" },
    catBtnActive: { backgroundColor: "#6366f1", borderColor: "#6366f1" },
    catBtnText: { color: "#94a3b8", fontWeight: "600" },
    catBtnTextActive: { color: "white" },

    uploadBtn: { height: 160, backgroundColor: "rgba(255, 255, 255, 0.03)", borderRadius: 16, borderWidth: 2, borderStyle: "dashed", borderColor: "rgba(255, 255, 255, 0.1)", justifyContent: "center", alignItems: "center", overflow: "hidden" },
    uploadPlaceholder: { alignItems: "center", gap: 8 },
    uploadText: { color: "#6366f1", fontWeight: "600" },
    preview: { width: "100%", height: "100%" },

    submitBtn: { backgroundColor: "#6366f1", height: 56, borderRadius: 16, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 24 },
    submitBtnText: { color: "white", fontSize: 18, fontWeight: "bold" },
    disabledBtn: { opacity: 0.5 },

    details: { paddingBottom: 40 },
    statusBadgeLarge: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginBottom: 16 },
    statusTextLarge: { fontSize: 12, fontWeight: "800", textTransform: "uppercase", color: "white" },
    detailTitle: { fontSize: 24, fontWeight: "bold", color: "white", marginBottom: 8 },
    detailMeta: { color: "#94a3b8", fontSize: 14, marginBottom: 24 },
    detailDesc: { color: "#cbd5e1", fontSize: 16, lineHeight: 24, marginBottom: 32 },
    detailImage: { width: "100%", height: 300, borderRadius: 16, backgroundColor: "#0f172a" },

    authActions: { marginTop: 32, paddingTop: 32, borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.1)" },
    statusButtons: { flexDirection: "row", gap: 8, marginTop: 12 },
    statusBtn: { flex: 1, paddingVertical: 12, backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: 10, alignItems: "center" },
    statusBtnActive: { backgroundColor: "#6366f1" },
    statusBtnText: { color: "white", fontWeight: "600", fontSize: 12 },
    emptyText: { color: "#475569", textAlign: "center", marginTop: 40, fontSize: 16 },
});
