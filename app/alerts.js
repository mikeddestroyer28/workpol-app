import { useState } from "react";
import { ScrollView, View, Text, Alert } from "react-native";
import { router } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { REGIONS, INDUSTRIES } from "../src/data/jobs";
import Button from "../src/components/Button";
import Chip from "../src/components/Chip";
import Field from "../src/components/Field";

export default function Alerts() {
  const { colors, session, alerts, addAlert, removeAlert, allJobs } = useApp();
  const [keyword, setKeyword] = useState("");
  const [region, setRegion] = useState("Any region");
  const [industry, setIndustry] = useState("Any industry");

  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: "center" }}>
        <Text style={{ color: colors.text1, fontSize: 20, fontWeight: "800", marginBottom: 8 }}>Sign in to create alerts</Text>
        <Button title="Sign in / Create account" onPress={() => router.replace("/auth")} />
      </View>
    );
  }

  const matches = (a) => allJobs.filter((j) =>
    (!a.keyword || [j.title, j.city, j.agency].some((f) => (f || "").toLowerCase().includes(a.keyword.toLowerCase()))) &&
    (a.region === "Any region" || j.region === a.region) && (a.industry === "Any industry" || j.industry === a.industry)).length;

  const create = async () => {
    const r = await addAlert({ keyword: keyword.trim(), region, industry });
    if (r.error) Alert.alert("Couldn't save alert", r.error); else setKeyword("");
  };
  const L = ({ t }) => <Text style={{ color: colors.text3, fontSize: 11, marginVertical: 10, letterSpacing: 1 }}>{t}</Text>;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: colors.text1, fontSize: 20, fontWeight: "800" }}>New alert</Text>
      <Field label="KEYWORD (OPTIONAL)" value={keyword} onChangeText={setKeyword} />
      <L t="REGION" />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{["Any region", ...REGIONS].map((r) => <Chip key={r} label={r} active={region === r} onPress={() => setRegion(r)} />)}</View>
      <L t="INDUSTRY" />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{["Any industry", ...INDUSTRIES.map((i) => i.name)].map((i) => <Chip key={i} label={i} active={industry === i} onPress={() => setIndustry(i)} />)}</View>
      <Button title="Save alert" onPress={create} style={{ marginTop: 10 }} />

      <Text style={{ color: colors.text1, fontSize: 18, fontWeight: "700", marginTop: 28, marginBottom: 10 }}>Your alerts ({alerts.length})</Text>
      {alerts.length === 0 && <Text style={{ color: colors.text3 }}>No alerts yet.</Text>}
      {alerts.map((a) => (
        <View key={a.id} style={{ flexDirection: "row", alignItems: "center", backgroundColor: colors.bg2, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text1, fontWeight: "700" }}>🔔 {a.keyword || "Any job"}</Text>
            <Text style={{ color: colors.text3, fontSize: 12 }}>{a.region} · {a.industry} · {matches(a)} matching now</Text>
          </View>
          <Button title="View" size="sm" variant="secondary" onPress={() => router.push({ pathname: "/jobs", params: { q: a.keyword || "" } })} />
          <View style={{ width: 6 }} />
          <Button title="✕" size="sm" variant="ghost" onPress={() => removeAlert(a.id)} />
        </View>
      ))}
    </ScrollView>
  );
}
