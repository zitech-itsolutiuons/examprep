import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Tabs } from "expo-router";
import { type ComponentProps } from "react";
import { Platform, View } from "react-native";
import { NativeTabs } from "expo-router/native-tabs";
import { useStudy } from "../../providers/study-context";

export default function TabLayout() {
  const { palette, downloaded } = useStudy();
  if (Platform.OS === "web") {
    return (
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: palette.accentStrong,
          tabBarInactiveTintColor: palette.muted,
          tabBarHideOnKeyboard: true,
          tabBarLabelStyle: { fontSize: 9, fontWeight: "600" },
          tabBarItemStyle: { paddingVertical: 3 },
          tabBarStyle: {
            paddingTop: 5,
            paddingBottom: 5,
            backgroundColor: palette.surface,
            borderTopColor: palette.line,
            elevation: 0,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ size, focused }) => (
              <TabIcon name="home-outline" color={focused ? palette.accentStrong : palette.muted} size={size} focused={focused} tint={palette.accentSoft} />
            ),
          }}
        />
        <Tabs.Screen
          name="subjects"
          options={{
            title: "Subjects",
            tabBarIcon: ({ size, focused }) => (
              <TabIcon name="book-multiple-outline" color={focused ? palette.accentStrong : palette.muted} size={size} focused={focused} tint={palette.accentSoft} />
            ),
          }}
        />
        <Tabs.Screen
          name="downloads"
          options={{
            title: "Download",
            tabBarBadge: downloaded.size || undefined,
            tabBarIcon: ({ size, focused }) => (
              <TabIcon name="download-outline" color={focused ? palette.accentStrong : palette.muted} size={size} focused={focused} tint={palette.accentSoft} />
            ),
          }}
        />
        <Tabs.Screen
          name="progress"
          options={{
            title: "Progress",
            tabBarIcon: ({ size, focused }) => (
              <TabIcon name="chart-box-outline" color={focused ? palette.accentStrong : palette.muted} size={size} focused={focused} tint={palette.accentSoft} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            tabBarIcon: ({ size, focused }) => (
              <TabIcon name="account-outline" color={focused ? palette.accentStrong : palette.muted} size={size} focused={focused} tint={palette.accentSoft} />
            ),
          }}
        />
      </Tabs>
    );
  }

  return (
    <NativeTabs
      backgroundColor={palette.surface}
      indicatorColor={palette.accentSoft}
      labelVisibilityMode="labeled"
      rippleColor={palette.accentSoft}
      tabBarRespectsIMEInsets
      tintColor={palette.accentStrong}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="subjects">
        <NativeTabs.Trigger.Icon md="menu_book" />
        <NativeTabs.Trigger.Label>Subjects</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="downloads">
        <NativeTabs.Trigger.Icon md="download" />
        <NativeTabs.Trigger.Label>Download</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Badge>{String(downloaded.size)}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Icon md="history" />
        <NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon md="person" />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function TabIcon({
  name,
  color,
  size,
  focused,
  tint,
}: {
  name: ComponentProps<typeof MaterialCommunityIcons>["name"];
  color: string;
  size: number;
  focused: boolean;
  tint: string;
}) {
  return (
    <View
      style={{
        width: 48,
        height: 28,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 14,
        backgroundColor: focused ? tint : "transparent",
      }}
    >
      <MaterialCommunityIcons name={name} color={color} size={size} />
    </View>
  );
}
