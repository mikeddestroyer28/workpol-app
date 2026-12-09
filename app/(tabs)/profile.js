import { useState, useEffect } from "react";
import { ScrollView, View, Text, Pressable, Alert } from "react-native";
import { router } from "expo-router";
import { useApp } from "../../src/context/AppContext";
import Button from "../../src/components/Button";
import Field from "../../src/components/Field";
import JobCard from "../../src/components/JobCard";
import Chip from "../../src/components/Chip";

const DOCS = ["Passport", "Work permit (Zezwolenie)", "PESEL", "NIP (tax number)", "Bank account (PL)", "Medical certificate (orzeczenie)"];
const STATUS = { new: "Sent", viewed: "Viewed", shortlisted: "Shortlisted ⭐", rejected: "Not selected", hired: "Hired 🎉" };

export default function Profile() {
  const { colors, session, profile, agency, signOut, deleteAccount, updateProfile, themeMode, setThemeMode, savedIds, applications, allJobs, alerts, isConfigured } = useApp();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState(null);
  const [docs, setDocs] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) { setName(profile.full_name || ""); setPhone(profile.phone || ""); setAge(profile.age_group || null); setDocs(profile.documents || []); }
  }, [profile]);

  const saved = allJobs.filter((j) => savedIds.includes(j.id));
  const isAgency = profile?.role === "agency";

  const save = async () => {
    setSaving(true);
    const r = await updateProfile({ full_name: name.trim(), phone: phone.trim(), age_group: age, documents: docs });
    setSaving(false);
    Alert.alert(r.error ? "Couldn't save" : "Saved ✓", r.error || "Your profile is up to date.");
  };
  const confirmDelete = () => Alert.alert("Delete account?", "This permanently deletes your account, applications and saved jobs. This can't be undone.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: async () => { const r = await deleteAccount(); if (r.error) Alert.alert("Couldn't delete", r.error); } },
  ]);

  const Item = ({ label, onPress }) => (
    <Pressable onPress={onPress} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 0.5, borderColor: colors.border }}>
      <Text style={{ color: colors.text1, fontSize: 15 }}>{label}</Text>
      <Text style={{ color: colors.text3 }}>›</Text>
    </Pressable>
  );
  const Label = ({ t }) => <Text style={{ color: colors.text3, marginTop: 20, fontSize: 11, letterSpacing: 1 }}>{t}</Text>;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      {!session ? (
        <View style={{ backgroundColor: colors.bg2, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ color: colors.text1, fontSize: 20, fontWeight: "800" }}>Welcome 👋</Text>
          <Text style={{ color: colors.text3, marginVertical: 8 }}>Create a free account to apply for jobs, save favourites and get personalised swipe recommendations.</Text>
          <Button title={isConfigured ? "Sign in / Create account" : "Backend not connected"} disabled={!isConfigured} onPress={() => router.push("/auth")} />
        </View>
      ) : (
        <>
          <View style={{ backgroundColor: colors.bg2, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: colors.text1, fontSize: 20, fontWeight: "800" }}>{profile?.full_name || "Your account"}</Text>
            <Text style={{ color: colors.text3, marginBottom: 4 }}>{session.user.email} · {isAgency ? "Agency" : "Job seeker"}</Text>
            {isAgency && agency && <Text style={{ color: agency.verified ? colors.green : colors.gold, fontWeight: "600" }}>{agency.name} · {agency.verified ? "✓ Verified" : "Verification pending"}</Text>}
            {!isAgency && (
              <View style={{ flexDirection: "row", marginTop: 14 }}>
                {[[savedIds.length, "Saved"], [applications.length, "Applied"], [alerts.length, "Alerts"]].map(([n, l]) => (
                  <View key={l} style={{ flex: 1, alignItems: "center" }}>
                    <Text style={{ color: colors.red, fontSize: 22, fontWeight: "800" }}>{n}</Text>
                    <Text style={{ color: colors.text3, fontSize: 11 }}>{l}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          <Label t="YOUR DETAILS (AGENCIES SEE THESE WHEN YOU APPLY)" />
          <Field label="FULL NAME" value={name} onChangeText={setName} autoCapitalize="words" />
          <Field label="PHONE / WHATSAPP (WITH COUNTRY CODE)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+48 ..." />
          {!isAgency && (
            <>
              <Label t="AGE GROUP" />
              <View style={{ flexDirection: "row", marginTop: 8 }}>
                <Chip label="Under 26" active={age === "under26"} onPress={() => setAge("under26")} />
                <Chip label="26 and over" active={age === "26plus"} onPress={() => setAge("26plus")} />
              </View>
              <Label t="DOCUMENTS I HAVE" />
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 8 }}>
                {DOCS.map((d) => <Chip key={d} label={d} active={docs.includes(d)} onPress={() => setDocs((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]))} />)}
              </View>
            </>
          )}
          <Button title="Save details" onPress={save} loading={saving} style={{ marginTop: 14 }} />
        </>
      )}

      <Label t="THEME" />
      <View style={{ flexDirection: "row", marginTop: 8 }}>
        {[["dark", "🌙 Dark"], ["light", "☀️ Light"], ["blue", "🌊 Blue"]].map(([m, l]) => <Chip key={m} label={l} active={themeMode === m} onPress={() => setThemeMode(m)} />)}
      </View>

      {session && (
        <View style={{ marginTop: 8 }}>
          {isAgency ? (
            <>
              <Item label="📊 Agency dashboard" onPress={() => router.push("/dashboard")} />
              <Item label="➕ Post a job" onPress={() => router.push("/post")} />
            </>
          ) : (
            <Item label="🔔 Job alerts" onPress={() => router.push("/alerts")} />
          )}
          <Item label="💳 Pricing (agencies)" onPress={() => router.push("/pricing")} />
        </View>
      )}

      {session && !isAgency && applications.length > 0 && (
        <>
          <Text style={{ color: colors.text1, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 10 }}>My applications</Text>
          {applications.map((a) => (
            <Pressable key={a.id} onPress={() => router.push(`/job/${a.job_id}`)} style={{ backgroundColor: colors.bg2, borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.border }}>
              <Text style={{ color: colors.text1, fontWeight: "700" }}>{a.jobs?.title || "Job"}</Text>
              <Text style={{ color: colors.text3, fontSize: 12, marginTop: 2 }}>{a.jobs?.agencies?.name} · {a.jobs?.city} · {STATUS[a.status] || a.status}</Text>
            </Pressable>
          ))}
        </>
      )}

      {session && !isAgency && saved.length > 0 && (
        <>
          <Text style={{ color: colors.text1, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Saved jobs</Text>
          {saved.map((j) => <JobCard key={j.id} job={j} />)}
        </>
      )}

      {session && (
        <View style={{ marginTop: 28, gap: 10 }}>
          <Button title="Sign out" variant="ghost" onPress={signOut} />
          <Button title="Delete my account" variant="ghost" onPress={confirmDelete} />
        </View>
      )}
    </ScrollView>
  );
}
