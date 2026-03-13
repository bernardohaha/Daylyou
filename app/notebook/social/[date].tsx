import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { ArrowLeft, Plus, X, MapPin, Users, Map, List, Navigation } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import MapView, { Marker } from "react-native-maps";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { SocialEntry } from "@/types/notebook";

export default function SocialPage() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook, addSocial } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [memorableMoment, setMemorableMoment] = useState("");
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | undefined>(undefined);
  const [showMap, setShowMap] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const resetForm = useCallback(() => {
    setTitle("");
    setDescription("");
    setLocation("");
    setMemorableMoment("");
    setCoordinates(undefined);
    setIsAdding(false);
  }, []);

  const getCurrentLocation = useCallback(async () => {
    setIsGettingLocation(true);
    try {
      if (Platform.OS === "web") {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              setCoordinates({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              });
              setIsGettingLocation(false);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              console.log("[Social] Got web location:", position.coords.latitude, position.coords.longitude);
            },
            (error) => {
              console.error("[Social] Web geolocation error:", error);
              Alert.alert("Erro", "Não foi possível obter a localização.");
              setIsGettingLocation(false);
            }
          );
        } else {
          Alert.alert("Erro", "Geolocalização não suportada neste browser.");
          setIsGettingLocation(false);
        }
      } else {
        const Location = await import("expo-location");
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permissão necessária", "Precisamos de acesso à localização.");
          setIsGettingLocation(false);
          return;
        }
        const loc = await Location.getCurrentPositionAsync({});
        setCoordinates({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        console.log("[Social] Got native location:", loc.coords.latitude, loc.coords.longitude);
        setIsGettingLocation(false);
      }
    } catch (err) {
      console.error("[Social] Location error:", err);
      Alert.alert("Erro", "Não foi possível obter a localização.");
      setIsGettingLocation(false);
    }
  }, []);

  const handleSave = useCallback(() => {
    if (!title.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const entry: SocialEntry = {
      id: Date.now().toString(),
      title: title.trim(),
      description: description.trim(),
      location: location.trim() || undefined,
      coordinates,
      memorableMoment: memorableMoment.trim() || undefined,
      photos: [],
    };
    addSocial(date, entry);
    resetForm();
  }, [date, title, description, location, coordinates, memorableMoment, addSocial, resetForm]);

  const entriesWithCoords = nb.social.filter((e) => e.coordinates);
  const hasMapData = entriesWithCoords.length > 0;

  const getMapRegion = () => {
    if (entriesWithCoords.length === 0) return undefined;
    const lats = entriesWithCoords.map((e) => e.coordinates!.latitude);
    const lngs = entriesWithCoords.map((e) => e.coordinates!.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max(maxLat - minLat, 0.01) * 1.5,
      longitudeDelta: Math.max(maxLng - minLng, 0.01) * 1.5,
    };
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="back">
              <ArrowLeft size={22} color={theme.deepBrown} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerIcon}>👥</Text>
              <Text style={styles.headerTitle}>Social</Text>
            </View>
            <TouchableOpacity
              style={[styles.addBtn, isAdding && styles.addBtnActive]}
              onPress={() => (isAdding ? resetForm() : setIsAdding(true))}
              testID="add-social"
            >
              {isAdding ? (
                <X size={20} color={theme.deepBrown} />
              ) : (
                <Plus size={20} color={theme.white} />
              )}
            </TouchableOpacity>
          </View>

          {hasMapData && nb.social.length > 0 && !isAdding && (
            <View style={styles.viewToggle}>
              <TouchableOpacity
                style={[styles.toggleBtn, !showMap && styles.toggleBtnActive]}
                onPress={() => setShowMap(false)}
              >
                <List size={16} color={!showMap ? theme.white : theme.darkBrown} />
                <Text style={[styles.toggleText, !showMap && styles.toggleTextActive]}>Lista</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, showMap && styles.toggleBtnActive]}
                onPress={() => setShowMap(true)}
              >
                <Map size={16} color={showMap ? theme.white : theme.darkBrown} />
                <Text style={[styles.toggleText, showMap && styles.toggleTextActive]}>Mapa</Text>
              </TouchableOpacity>
            </View>
          )}

          {showMap && hasMapData ? (
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={getMapRegion()}
              >
                {entriesWithCoords.map((entry) => (
                  <Marker
                    key={entry.id}
                    coordinate={entry.coordinates!}
                    title={entry.title}
                    description={entry.location}
                  />
                ))}
              </MapView>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {isAdding && (
                <View style={styles.form}>
                  <Text style={styles.formTitle}>Momento social</Text>
                  <Text style={styles.formSubtitle}>Descreve uma saída ou momento com alguém</Text>

                  <TextInput
                    style={styles.input}
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Ex: Jantar com amigos"
                    placeholderTextColor={theme.taupeLight}
                    testID="social-title"
                  />

                  <TextInput
                    style={[styles.input, styles.descInput]}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Como foi? O que aconteceu..."
                    placeholderTextColor={theme.taupeLight}
                    multiline
                    textAlignVertical="top"
                  />

                  <View style={styles.iconInput}>
                    <MapPin size={18} color={theme.taupe} />
                    <TextInput
                      style={styles.iconInputField}
                      value={location}
                      onChangeText={setLocation}
                      placeholder="Localização"
                      placeholderTextColor={theme.taupeLight}
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.locationBtn}
                    onPress={getCurrentLocation}
                    disabled={isGettingLocation}
                    testID="get-location"
                  >
                    <Navigation size={16} color={theme.warmBrown} />
                    <Text style={styles.locationBtnText}>
                      {isGettingLocation
                        ? "A obter localização..."
                        : coordinates
                        ? "Localização obtida ✓"
                        : "Usar localização atual"}
                    </Text>
                  </TouchableOpacity>

                  {coordinates && (
                    <View style={styles.miniMapContainer}>
                      <MapView
                        style={styles.miniMap}
                        initialRegion={{
                          latitude: coordinates.latitude,
                          longitude: coordinates.longitude,
                          latitudeDelta: 0.005,
                          longitudeDelta: 0.005,
                        }}
                        scrollEnabled={false}
                        zoomEnabled={false}
                      >
                        <Marker coordinate={coordinates} />
                      </MapView>
                    </View>
                  )}

                  <View style={styles.momentSection}>
                    <Text style={styles.momentLabel}>Momento marcante da noite ✨</Text>
                    <TextInput
                      style={[styles.input, styles.momentInput]}
                      value={memorableMoment}
                      onChangeText={setMemorableMoment}
                      placeholder="Aquele momento que não vais esquecer..."
                      placeholderTextColor={theme.taupeLight}
                      multiline
                      textAlignVertical="top"
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.saveButton, !title.trim() && styles.saveButtonDisabled]}
                    onPress={handleSave}
                    disabled={!title.trim()}
                    testID="save-social"
                  >
                    <Users size={18} color={theme.white} />
                    <Text style={styles.saveButtonText}>Guardar Momento</Text>
                  </TouchableOpacity>
                </View>
              )}

              {nb.social.length > 0 && (
                <View style={styles.entriesSection}>
                  {nb.social.map((entry) => (
                    <View key={entry.id} style={styles.entryCard}>
                      <View style={styles.entryTop}>
                        <View style={styles.entryAvatarCircle}>
                          <Users size={18} color={theme.warmBrown} />
                        </View>
                        <View style={styles.entryTopInfo}>
                          <Text style={styles.entryTitle}>{entry.title}</Text>
                          {entry.location && (
                            <View style={styles.locationRow}>
                              <MapPin size={12} color={theme.taupe} />
                              <Text style={styles.locationText}>{entry.location}</Text>
                            </View>
                          )}
                        </View>
                        {entry.coordinates && (
                          <View style={styles.coordsBadge}>
                            <MapPin size={10} color={theme.success} />
                          </View>
                        )}
                      </View>

                      {entry.description ? (
                        <Text style={styles.entryDesc}>{entry.description}</Text>
                      ) : null}

                      {entry.memorableMoment && (
                        <View style={styles.memorableBox}>
                          <Text style={styles.memorableLabel}>✨ Momento marcante</Text>
                          <Text style={styles.memorableText}>{entry.memorableMoment}</Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {nb.social.length === 0 && !isAdding && (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyEmoji}>👥</Text>
                  <Text style={styles.emptyText}>Nenhum momento social</Text>
                  <Text style={styles.emptySubtext}>Estiveste com alguém especial hoje?</Text>
                </View>
              )}
            </ScrollView>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  inner: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerIcon: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.warmBrown,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnActive: {
    backgroundColor: theme.cream,
  },
  viewToggle: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: theme.cream,
    borderRadius: 12,
    padding: 4,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  toggleBtnActive: {
    backgroundColor: theme.warmBrown,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  toggleTextActive: {
    color: theme.white,
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.sand,
  },
  map: {
    flex: 1,
    minHeight: 400,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  form: {
    backgroundColor: theme.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    marginBottom: 4,
  },
  formSubtitle: {
    fontSize: 13,
    color: theme.taupe,
    marginBottom: 20,
  },
  input: {
    backgroundColor: theme.marbleLight,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
    marginBottom: 10,
  },
  descInput: {
    minHeight: 80,
  },
  iconInput: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.marbleLight,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.sand,
    marginBottom: 10,
    gap: 10,
  },
  iconInputField: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: theme.deepBrown,
  },
  locationBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    backgroundColor: theme.cream,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.sand,
    marginBottom: 10,
  },
  locationBtnText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.warmBrown,
  },
  miniMapContainer: {
    height: 140,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  miniMap: {
    flex: 1,
  },
  momentSection: {
    marginTop: 8,
    marginBottom: 4,
  },
  momentLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
    marginBottom: 8,
  },
  momentInput: {
    minHeight: 70,
  },
  saveButton: {
    backgroundColor: theme.warmBrown,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.white,
  },
  entriesSection: {
    gap: 12,
  },
  entryCard: {
    backgroundColor: theme.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  entryTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
  },
  entryAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  entryTopInfo: {
    flex: 1,
  },
  entryTitle: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    fontSize: 12,
    color: theme.taupe,
  },
  coordsBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.successLight,
    alignItems: "center",
    justifyContent: "center",
  },
  entryDesc: {
    fontSize: 14,
    color: theme.darkBrown,
    lineHeight: 20,
    marginBottom: 8,
  },
  memorableBox: {
    backgroundColor: theme.goldLight,
    borderRadius: 12,
    padding: 14,
    marginTop: 4,
  },
  memorableLabel: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.warmBrown,
    marginBottom: 4,
  },
  memorableText: {
    fontSize: 13,
    color: theme.darkBrown,
    lineHeight: 19,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  emptySubtext: {
    fontSize: 13,
    color: theme.taupe,
  },
});
