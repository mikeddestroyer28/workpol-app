import { useState, useCallback } from "react";
import { ScrollView, View, Text, Linking, RefreshControl } from "react-native";
import { useLocalSearchParams, useFocusEffect } from "expo-router";
import { useApp } from "../../src/context/AppContext";
import Button from "../../src/components/Button";
import Chip from "../../src/components/Chip";
import Tag from "../../src/components/Tag";

const STATUSES = [["new", "New"], ["viewed", "Viewed"], ["shortlisted", "Shortlist"], ["rejected", "Reject"], ["hired", "Hired"]];

export default function Applicants() {
  const { jobId } = useLocalSearchParams();
  const { colors, fetchApplicants, setApplicationStatus } = useApp();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetchApplicants(jobId);
    setLoading(false);
    setError(r.error || null);
    setRows(r.data || []);
  }, [jobId, fetchApplicants]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const setStatus = async (id, status) => {
    setRows((p) => p.map((r) => (r.id === id ? { ...r, status } : r)));
    await setApplicationStatus(id, status);
  };
  const digits = (p) => (p || "").replace(/[^0-9]/g, "");

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.red} />}>
      {error && <Text style={{ color: colors.red }}>{error}</Text>}
      {!loading && rows.length === 0 && <Text style={{ color: colors.text3 }}>No applications yet.</Text>}
      {rows.map((a) => {
        const p = a.profiles || {};
        return (
          <View key={a.id} style={{ backgroundColor: colors.bg2, borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: colors.text1, fontSize: 16, fontWeight: "700" }}>{p.full_name || "Applicant"}</Text>
            <Text style={{ color: colors.text3, fontSize: 12, marginVertical: 3 }}>
              {p.age_group === "under26" ? "Under 26" : p.age_group === "26plus" ? "26 and over" : "Age not set"} · {p.phone || "no phone"} · {new Date(a.created_at).toLocaleDateString()}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginVertical: 6 }}>{(p.documents || []).map((d) => <Tag key={d} label={d} variant="green" />)}</View>
            {a.message ? <Text style={{ color: colors.text2, fontStyle: "italic", marginBottom: 8 }}>"{a.message}"</Text> : null}
            {p.phone ? (
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
                <Button title="📞 Call" size="sm" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${p.phone}`)} />
                <Button title="💬 WhatsApp" size="sm" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://wa.me/${digits(p.phone)}`)} />
              </View>
            ) : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {STATUSES.map(([k, l]) => <Chip key={k} label={l} active={a.status === k} onPress={() => setStatus(a.id, k)} />)}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
