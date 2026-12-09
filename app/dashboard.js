import { useState, useCallback } from "react";
import { ScrollView, View, Text, Alert, RefreshControl } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useApp } from "../src/context/AppContext";
import Button from "../src/components/Button";

export default function Dashboard() {
  const { colors, agency, fetchMyJobs, setJobStatus, deleteJob } = useApp();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetchMyJobs();
    setLoading(false);
    setJobs(r.data || []);
  }, [fetchMyJobs]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!agency) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: "center" }}>
        <Text style={{ color: colors.text1, fontSize: 20, fontWeight: "800", marginBottom: 8 }}>Agency account needed</Text>
        <Button title="Sign in / Register agency" onPress={() => router.replace("/auth")} />
      </View>
    );
  }

  const active = jobs.filter((j) => j.status === "active").length;
  const views = jobs.reduce((a, j) => a + j.views, 0);
  const apps = jobs.reduce((a, j) => a + j.applicants, 0);
  const Stat = ({ n, l }) => (
    <View style={{ flex: 1, backgroundColor: colors.bg2, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border }}>
      <Text style={{ color: colors.red, fontSize: 24, fontWeight: "800" }}>{n}</Text>
      <Text style={{ color: colors.text3, fontSize: 11 }}>{l}</Text>
    </View>
  );
  const toggle = async (j) => { await setJobStatus(j.id, j.status === "active" ? "closed" : "active"); load(); };
  const remove = (j) => Alert.alert("Delete this job?", "Applications for it will be deleted too.", [
    { text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: async () => { await deleteJob(j.id); load(); } },
  ]);

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.red} />}>
      <Text style={{ color: colors.text1, fontSize: 20, fontWeight: "800" }}>{agency.name}</Text>
      <Text style={{ color: agency.verified ? colors.green : colors.gold, marginBottom: 14 }}>{agency.verified ? "✓ Verified agency" : "Verification pending — your jobs show as 'not yet verified'"}</Text>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}><Stat n={active} l="Active listings" /><Stat n={views.toLocaleString()} l="Total views" /></View>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 20 }}><Stat n={apps} l="Applicants" /><Stat n={views ? `${((apps / views) * 100).toFixed(1)}%` : "0%"} l="Apply rate" /></View>
      <Text style={{ color: colors.text1, fontSize: 18, fontWeight: "700", marginBottom: 10 }}>Your listings</Text>
      {jobs.length === 0 && !loading && <Text style={{ color: colors.text3 }}>You haven't posted any jobs yet.</Text>}
      {jobs.map((j) => (
        <View key={j.id} style={{ backgroundColor: colors.bg2, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ color: colors.text1, fontWeight: "700" }}>{j.title}  <Text style={{ color: j.status === "active" ? colors.green : colors.text3, fontSize: 12 }}>● {j.status}</Text></Text>
          <Text style={{ color: colors.text3, fontSize: 12, marginVertical: 4 }}>{j.city} · {j.views.toLocaleString()} views · {j.applicants} applicants · {j.posted}</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
            <Button title={`Applicants (${j.applicants})`} size="sm" style={{ flex: 2 }} onPress={() => router.push(`/applicants/${j.id}`)} />
            <Button title={j.status === "active" ? "Close" : "Reopen"} size="sm" variant="secondary" style={{ flex: 1 }} onPress={() => toggle(j)} />
            <Button title="Delete" size="sm" variant="ghost" style={{ flex: 1 }} onPress={() => remove(j)} />
          </View>
        </View>
      ))}
      <Button title="+ Post a new job" onPress={() => router.push("/post")} style={{ marginTop: 10 }} />
    </ScrollView>
  );
}
