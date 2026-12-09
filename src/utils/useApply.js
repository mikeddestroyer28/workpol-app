import { Alert } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useApp } from "../context/AppContext";

// One place for the whole "apply" experience: login check, profile check, confirm, send.
export default function useApply() {
  const { applyToJob, isConfigured } = useApp();
  return (job, message, onDone) => {
    if (!isConfigured) { Alert.alert("Demo mode", "Connect the backend first (see SETUP.md)."); return; }
    Alert.alert("Apply to this job?", `${job.title} — ${job.agency}\n\nThe agency will see your name, phone and documents.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Apply", onPress: async () => {
        const r = await applyToJob(job.id, message);
        if (r.error === "login") { router.push("/auth"); return; }
        if (r.error === "profile") {
          Alert.alert("Complete your profile", "Add your name and phone number so agencies can contact you.", [
            { text: "Later", style: "cancel" }, { text: "Go to profile", onPress: () => router.push("/profile") },
          ]);
          return;
        }
        if (r.error) { Alert.alert("Couldn't apply", r.error); return; }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        Alert.alert("Application sent ✓", "The agency will contact you on the phone number in your profile.");
        if (onDone) onDone();
      } },
    ]);
  };
}
