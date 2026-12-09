import { useState } from "react";
import { ScrollView, View, Text, Alert } from "react-native";
import { router } from "expo-router";
import { useApp } from "../src/context/AppContext";
import Button from "../src/components/Button";
import Chip from "../src/components/Chip";
import Field from "../src/components/Field";

export default function Auth() {
  const { colors, signIn, signUp, isConfigured } = useApp();
  const [mode, setMode] = useState("signin");
  const [role, setRole] = useState("worker");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("under26");
  const [agencyName, setAgencyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.includes("@") || password.length < 6) { Alert.alert("Check your details", "Enter a valid email and a password of at least 6 characters."); return; }
    if (mode === "signup") {
      if (!name.trim()) { Alert.alert("Missing name", "Please enter your full name."); return; }
      if (role === "agency" && !agencyName.trim()) { Alert.alert("Missing agency name", "Please enter your agency name."); return; }
    }
    setBusy(true);
    if (mode === "signin") {
      const r = await signIn(email, password);
      setBusy(false);
      if (r.error) Alert.alert("Couldn't sign in", r.error); else router.back();
    } else {
      const r = await signUp({ email, password, role, fullName: name.trim(), phone: phone.trim(), ageGroup: role === "worker" ? age : "", agencyName: agencyName.trim() });
      setBusy(false);
      if (r.error) { Alert.alert("Couldn't create account", r.error); return; }
      if (r.needsConfirm) { Alert.alert("Check your email", "We sent you a confirmation link. Confirm your email, then sign in."); setMode("signin"); }
      else router.back();
    }
  };

  const Label = ({ t }) => <Text style={{ color: colors.text3, fontSize: 11, letterSpacing: 1, marginTop: 16, marginBottom: 8 }}>{t}</Text>;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      {!isConfigured && <Text style={{ color: colors.gold, marginBottom: 10 }}>⚠ Backend not connected — add your Supabase keys in src/config.js.</Text>}
      <View style={{ flexDirection: "row" }}>
        <Chip label="Sign in" active={mode === "signin"} onPress={() => setMode("signin")} />
        <Chip label="Create account" active={mode === "signup"} onPress={() => setMode("signup")} />
      </View>

      {mode === "signup" && (
        <>
          <Label t="I AM A" />
          <View style={{ flexDirection: "row" }}>
            <Chip label="Job seeker" active={role === "worker"} onPress={() => setRole("worker")} />
            <Chip label="Recruitment agency" active={role === "agency"} onPress={() => setRole("agency")} />
          </View>
          {role === "agency" && <Field label="AGENCY NAME" value={agencyName} onChangeText={setAgencyName} autoCapitalize="words" />}
          <Field label={role === "agency" ? "YOUR NAME" : "FULL NAME"} value={name} onChangeText={setName} autoCapitalize="words" />
          <Field label="PHONE / WHATSAPP (WITH COUNTRY CODE)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+48 ..." />
          {role === "worker" && (
            <>
              <Label t="AGE GROUP" />
              <View style={{ flexDirection: "row" }}>
                <Chip label="Under 26" active={age === "under26"} onPress={() => setAge("under26")} />
                <Chip label="26 and over" active={age === "26plus"} onPress={() => setAge("26plus")} />
              </View>
            </>
          )}
        </>
      )}

      <Field label="EMAIL" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
      <Field label="PASSWORD (6+ CHARACTERS)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
      <Button title={mode === "signin" ? "Sign in" : "Create account"} size="lg" onPress={submit} loading={busy} style={{ marginTop: 22 }} />
    </ScrollView>
  );
}
