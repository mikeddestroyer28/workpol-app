import { useState } from "react";
import { ScrollView, View, Text, Switch, Alert } from "react-native";
import { router } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { REGIONS, INDUSTRIES } from "../src/data/jobs";
import Button from "../src/components/Button";
import Chip from "../src/components/Chip";
import Field from "../src/components/Field";

export default function PostJob() {
  const { colors, agency, postJob } = useApp();
  const [f, setF] = useState({ title: "", city: "", schedule: "", start: "Immediate", payU26: "", pay26: "", accNote: "", highlights: "", docs: "Passport, Work permit (Zezwolenie)", description: "" });
  const [region, setRegion] = useState("Mazowieckie");
  const [industry, setIndustry] = useState("Warehouse");
  const [contract, setContract] = useState("Umowa zlecenie");
  const [gender, setGender] = useState("Any gender");
  const [accommodation, setAccommodation] = useState(false);
  const [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));

  if (!agency) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: "center" }}>
        <Text style={{ color: colors.text1, fontSize: 20, fontWeight: "800", marginBottom: 8 }}>Agency account needed</Text>
        <Text style={{ color: colors.text2, marginBottom: 16 }}>Sign in with an agency account (or register one) to post jobs.</Text>
        <Button title="Sign in / Register agency" onPress={() => router.replace("/auth")} />
      </View>
    );
  }

  const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
  const submit = async () => {
    const u26 = Number(f.payU26.replace(",", ".")); const p26 = Number(f.pay26.replace(",", "."));
    if (!f.title.trim() || !f.city.trim() || !(u26 > 0) || !(p26 > 0)) { Alert.alert("Missing info", "Title, city and both hourly rates (numbers) are required."); return; }
    setBusy(true);
    const r = await postJob({
      title: f.title.trim(), industry, industry_icon: (INDUSTRIES.find((i) => i.name === industry) || {}).icon || "💼",
      region, city: f.city.trim(), schedule: f.schedule.trim() || null, start_text: f.start.trim() || "Immediate",
      pay_u26: u26, pay_26: p26, contract, accommodation, accommodation_note: accommodation ? f.accNote.trim() || null : null,
      gender, docs: list(f.docs), description: f.description.trim() || null, highlights: list(f.highlights), urgent,
    });
    setBusy(false);
    if (r.error) { Alert.alert("Couldn't post", r.error); return; }
    Alert.alert("Job posted ✓", "Your listing is live.", [{ text: "OK", onPress: () => router.replace("/dashboard") }]);
  };
  const L = ({ t }) => <Text style={{ color: colors.text3, fontSize: 11, marginTop: 16, marginBottom: 8, letterSpacing: 1 }}>{t}</Text>;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 50 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: colors.text3 }}>Posting as {agency.name}{agency.verified ? " ✓" : " (verification pending)"}</Text>
      <Field label="JOB TITLE *" value={f.title} onChangeText={set("title")} placeholder="e.g. Warehouse Picker" autoCapitalize="sentences" />
      <Field label="CITY *" value={f.city} onChangeText={set("city")} autoCapitalize="words" />
      <Field label="SCHEDULE" value={f.schedule} onChangeText={set("schedule")} placeholder="Mon–Fri, 08:00–16:00" autoCapitalize="sentences" />
      <Field label="START DATE" value={f.start} onChangeText={set("start")} autoCapitalize="sentences" />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="PAY UNDER 26 (zł/h) *" value={f.payU26} onChangeText={set("payU26")} keyboardType="decimal-pad" /></View>
        <View style={{ flex: 1 }}><Field label="PAY 26+ (zł/h) *" value={f.pay26} onChangeText={set("pay26")} keyboardType="decimal-pad" /></View>
      </View>
      <L t="INDUSTRY" />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{INDUSTRIES.map((i) => <Chip key={i.name} label={`${i.icon} ${i.name}`} active={industry === i.name} onPress={() => setIndustry(i.name)} />)}</View>
      <L t="REGION" />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{REGIONS.map((r) => <Chip key={r} label={r} active={region === r} onPress={() => setRegion(r)} />)}</View>
      <L t="CONTRACT" />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{["Umowa zlecenie", "Umowa o pracę", "Umowa o dzieło"].map((c) => <Chip key={c} label={c} active={contract === c} onPress={() => setContract(c)} />)}</View>
      <L t="GENDER" />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{["Any gender", "Women preferred", "Men only", "Women only"].map((g) => <Chip key={g} label={g} active={gender === g} onPress={() => setGender(g)} />)}</View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
        <Text style={{ color: colors.text1 }}>🏠 Accommodation provided</Text>
        <Switch value={accommodation} onValueChange={setAccommodation} trackColor={{ true: colors.red }} />
      </View>
      {accommodation && <Field label="ACCOMMODATION DETAILS" value={f.accNote} onChangeText={set("accNote")} placeholder="Shared rooms, 15 min walk, utilities included" autoCapitalize="sentences" />}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
        <Text style={{ color: colors.text1 }}>🔥 Mark as urgent</Text>
        <Switch value={urgent} onValueChange={setUrgent} trackColor={{ true: colors.red }} />
      </View>
      <Field label="DOCUMENTS NEEDED (COMMA SEPARATED)" value={f.docs} onChangeText={set("docs")} autoCapitalize="sentences" />
      <Field label="HIGHLIGHTS (COMMA SEPARATED)" value={f.highlights} onChangeText={set("highlights")} placeholder="Training provided, Canteen on site" autoCapitalize="sentences" />
      <Field label="DESCRIPTION" value={f.description} onChangeText={set("description")} multiline autoCapitalize="sentences" style={{ minHeight: 100, textAlignVertical: "top" }} />
      <Button title="Publish listing" size="lg" onPress={submit} loading={busy} style={{ marginTop: 22 }} />
    </ScrollView>
  );
}
