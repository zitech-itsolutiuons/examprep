import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState, type ComponentProps } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton, AppPage, Icon, PageIntro } from "../../components/app-ui";
import { useStudy } from "../../providers/study-context";

const PROFILE_KEY = "examprep.profile.v1";

function getProfileInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "A";
}

export default function ProfileScreen() {
  const {
    palette,
    theme,
    isOnline,
    downloaded,
    profile,
    profileReady,
    profileStored,
    setProfile,
    setNotice,
    toggleTheme,
    toggleConnection,
  } = useStudy();
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(true);
  const [isPickingPicture, setIsPickingPicture] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const profileInitial = getProfileInitial(profile.name);

  useEffect(() => {
    if (!profileReady || !profileStored) return;
    setHasSavedProfile(true);
    setIsEditingProfile(false);
  }, [profileReady, profileStored]);

  async function selectPicture() {
    setIsPickingPicture(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setNotice("Photo library permission is required to choose a profile picture.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      const pictureUri =
        asset.base64
          ? `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`
          : asset.uri;
      setProfile((currentProfile) => ({ ...currentProfile, pictureUri }));
    } catch {
      setNotice("The photo library could not be opened. Try again.");
    } finally {
      setIsPickingPicture(false);
    }
  }

  async function saveProfile() {
    const name = profile.name.trim();
    const department = profile.department.trim();
    if (!name || !department) {
      setNotice("Enter both your name and department.");
      return;
    }

    setIsSaving(true);
    try {
      await AsyncStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({ ...profile, name, department }),
      );
      setProfile({ ...profile, name, department });
      setHasSavedProfile(true);
      setIsEditingProfile(false);
      setNotice("Profile saved on this device.");
    } catch {
      setNotice("Your profile could not be saved. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppPage>
      <PageIntro
        title="Your profile"
        description="Personal settings stay on-device. There is no student sign-in or progress sync."
      />
      {profileReady && hasSavedProfile && !isEditingProfile ? (
        <View
          style={[
            styles.profileCard,
            styles.savedProfileCard,
            { backgroundColor: palette.surface, borderColor: palette.line },
          ]}
        >
          <View style={styles.savedProfileHeader}>
            <View style={[styles.savedAvatar, { backgroundColor: palette.accentSoft }]}>
              {profile.pictureUri ? (
                <Image
                  accessibilityLabel="Saved profile picture"
                  alt="Saved profile picture"
                  source={{ uri: profile.pictureUri }}
                  style={styles.avatarImage}
                />
              ) : (
                <Text style={[styles.avatarText, { color: palette.accentStrong }]}>
                  {profileInitial}
                </Text>
              )}
            </View>
            <View style={styles.savedProfileCopy}>
              <Text style={[styles.savedName, { color: palette.text }]}>{profile.name}</Text>
              <Text style={[styles.savedDepartment, { color: palette.muted }]}>
                {profile.department}
              </Text>
            </View>
          </View>
          <ActionButton
            label="Edit Profile"
            icon="account-edit-outline"
            variant="text"
            onPress={() => setIsEditingProfile(true)}
            style={styles.editButton}
          />
        </View>
      ) : profileReady ? (
        <View style={[styles.profileCard, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        <View style={styles.pictureRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens your photo library"
            accessibilityLabel={
              profile.pictureUri
                ? "Choose profile picture. A profile picture is currently selected."
                : `Choose profile picture. Preview initial ${profileInitial}.`
            }
            accessibilityState={{
              busy: isPickingPicture,
              disabled: isPickingPicture,
            }}
            disabled={isPickingPicture}
            onPress={selectPicture}
            style={[styles.avatarButton, { backgroundColor: palette.accentSoft }]}
          >
            {profile.pictureUri ? (
              <Image
                accessible={false}
                accessibilityLabel="Selected profile picture"
                alt="Selected profile picture"
                source={{ uri: profile.pictureUri }}
                style={styles.avatarImage}
              />
            ) : (
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.avatarText, { color: palette.accentStrong }]}
              >
                {profileInitial}
              </Text>
            )}
          </Pressable>
          <View style={styles.pictureCopy}>
            <Text style={[styles.profileTitle, { color: palette.text }]}>Profile picture</Text>
            <Text style={[styles.profileHelp, { color: palette.muted }]}>
              Choose a square image from your device.
            </Text>
            <ActionButton
              label={isPickingPicture ? "Opening..." : "Choose picture"}
              icon="camera-outline"
              variant="text"
              disabled={isPickingPicture}
              onPress={selectPicture}
              style={styles.pictureButton}
            />
            </View>
          </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: palette.text }]}>Name</Text>
          <TextInput
            accessibilityLabel="Profile name"
            maxLength={60}
            onChangeText={(name) => setProfile((current) => ({ ...current, name }))}
            placeholder="Your name"
            placeholderTextColor={palette.muted}
            returnKeyType="next"
            style={[
              styles.textInput,
              { backgroundColor: palette.input, borderColor: palette.line, color: palette.text },
            ]}
            value={profile.name}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: palette.text }]}>Department</Text>
          <TextInput
            accessibilityLabel="Department"
            maxLength={80}
            onChangeText={(department) =>
              setProfile((current) => ({ ...current, department }))
            }
            placeholder="Your department"
            placeholderTextColor={palette.muted}
            returnKeyType="done"
            style={[
              styles.textInput,
              { backgroundColor: palette.input, borderColor: palette.line, color: palette.text },
            ]}
            value={profile.department}
          />
        </View>

        <ActionButton
          label={isSaving ? "Saving..." : "Save profile"}
          icon="content-save-outline"
          onPress={saveProfile}
          disabled={!profileReady || isSaving}
          style={styles.saveButton}
        />
      </View>
      ) : null}

      <View style={[styles.settings, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        <SettingRow
          icon="wifi"
          label="Download connection"
          detail="Internet is only used to fetch resources"
          value={isOnline ? "Downloads only" : "Offline"}
          onPress={toggleConnection}
        />
        <SettingRow
          icon={theme === "light" ? "weather-night" : "white-balance-sunny"}
          label="Appearance"
          detail="Choose a light or dark app theme"
          value={theme === "light" ? "Light" : "Dark"}
          onPress={toggleTheme}
        />
        <View style={[styles.settingRow, { borderTopColor: palette.line }]}>
          <View style={[styles.settingIcon, { backgroundColor: palette.accentSoft }]}>
            <Icon name="book-open-variant" size={18} color={palette.accentStrong} />
          </View>
          <View style={styles.settingCopy}>
            <Text style={[styles.settingLabel, { color: palette.text }]}>Offline library</Text>
            <Text style={[styles.settingDetail, { color: palette.muted }]}>Question packs saved on this device</Text>
          </View>
          <Text style={[styles.settingValue, { color: palette.accentStrong }]}>{downloaded.size}</Text>
        </View>
      </View>
      <View style={styles.storageNote}>
        <Icon name="cloud-off-outline" size={17} color={palette.accentStrong} />
        <Text style={[styles.storageText, { color: palette.muted }]}>
          No sign-in, cloud sync, or result upload. Study history stays on this device.
        </Text>
      </View>
    </AppPage>
  );
}

function SettingRow({
  icon,
  label,
  detail,
  value,
  onPress,
}: {
  icon: ComponentProps<typeof Icon>["name"];
  label: string;
  detail: string;
  value: string;
  onPress: () => void;
}) {
  const { palette } = useStudy();
  return (
    <View style={[styles.settingRow, { borderTopColor: palette.line }]}>
      <View style={[styles.settingIcon, { backgroundColor: palette.accentSoft }]}>
        <Icon name={icon} size={18} color={palette.accentStrong} />
      </View>
      <View style={styles.settingCopy}>
        <Text style={[styles.settingLabel, { color: palette.text }]}>{label}</Text>
        <Text style={[styles.settingDetail, { color: palette.muted }]}>{detail}</Text>
      </View>
      <ActionButton label={value} variant="text" onPress={onPress} style={styles.valueButton} />
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 16,
  },
  savedProfileCard: {
    gap: 16,
  },
  savedProfileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  savedAvatar: {
    width: 88,
    height: 88,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 44,
  },
  savedProfileCopy: {
    flex: 1,
  },
  savedName: {
    fontSize: 18,
    fontWeight: "700",
  },
  savedDepartment: {
    marginTop: 5,
    fontSize: 12,
  },
  editButton: {
    alignSelf: "flex-start",
    minHeight: 42,
    paddingHorizontal: 0,
  },
  pictureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  avatarButton: {
    width: 72,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 36,
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarText: {
    fontSize: 24,
    fontWeight: "700",
  },
  pictureCopy: {
    flex: 1,
  },
  profileTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  profileHelp: {
    marginTop: 3,
    fontSize: 10,
    lineHeight: 15,
  },
  pictureButton: {
    alignSelf: "flex-start",
    minHeight: 38,
    marginTop: 4,
    paddingHorizontal: 0,
  },
  fieldGroup: {
    marginTop: 15,
  },
  fieldLabel: {
    marginBottom: 6,
    fontSize: 10,
    fontWeight: "700",
  },
  textInput: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 12,
  },
  saveButton: {
    marginTop: 16,
  },
  settings: {
    overflow: "hidden",
    marginTop: 18,
    borderWidth: 1,
    borderRadius: 16,
  },
  settingRow: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  settingIcon: {
    width: 35,
    height: 35,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  settingCopy: {
    flex: 1,
    minWidth: 0,
  },
  settingLabel: {
    fontSize: 10,
    fontWeight: "700",
  },
  settingDetail: {
    marginTop: 3,
    fontSize: 8,
    lineHeight: 12,
  },
  valueButton: {
    minHeight: 42,
    paddingHorizontal: 8,
  },
  settingValue: {
    minWidth: 30,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
  },
  storageNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 18,
  },
  storageText: {
    flex: 1,
    fontSize: 10,
    lineHeight: 15,
  },
});
