import { useMemo } from "react";
import { View, Text, Dimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS, interpolate } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useApp } from "../../src/context/AppContext";
import { buildTaste, rankDeck } from "../../src/utils/taste";
import useApply from "../../src/utils/useApply";
import Tag from "../../src/components/Tag";
import Button from "../../src/components/Button";

const W = Dimensions.get("window").width;
const THRESH = 90;

function SwipeCard({ entry, onSwipe }) {
  const { colors } = useApp();
  const { job, pct, why } = entry;
  const x = useSharedValue(0);

  const pan = Gesture.Pan()
    .onUpdate((e) => { x.value = e.translationX; })
    .onEnd(() => {
      if (x.value > THRESH) { x.value = withTiming(W * 1.4, { duration: 200 }, () => runOnJS(onSwipe)("right")); }
      else if (x.value < -THRESH) { x.value = withTiming(-W * 1.4, { duration: 200 }, () => runOnJS(onSwipe)("left")); }
      else { x.value = withTiming(0); }
    });

  const card = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${x.value * 0.0007}rad` }] }));
  const likeOp = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [30, 110], [0, 1], "clamp") }));
  const passOp = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-110, -30], [1, 0], "clamp") }));
  const stamp = { position: "absolute", top: 18, borderWidth: 2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, fontWeight: "900", zIndex: 5 };

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ position: "absolute", left: 0, right: 0, backgroundColor: colors.bg2, borderRadius: 22, borderWidth: 1, borderColor: colors.borderBright, padding: 20, minHeight: 440 }, card]}>
        <Animated.Text style={[stamp, { left: 18, color: colors.text3, borderColor: colors.text3 }, passOp]}>PASS</Animated.Text>
        <Animated.Text style={[stamp, { right: 18, color: colors.green, borderColor: colors.green }, likeOp]}>LIKE ♥</Animated.Text>

        <Text style={{ color: colors.text3, fontSize: 12, marginTop: 34 }}>● {job.agency}{job.agencyVerified ? " ✓" : ""}  ·  {job.posted}</Text>
        <Text style={{ color: colors.text1, fontSize: 26, fontWeight: "800", marginTop: 8 }}>{job.title}</Text>
        <Text style={{ color: colors.text2, marginVertical: 8 }}>📍 {job.city}, {job.region}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          <Tag label={job.schedule} />
          <Tag label={`Start: ${job.start}`} variant="gold" />
          {job.urgent && <Tag label="🔥 Urgent" variant="red" />}
          {pct !== null && <Tag label={`🎯 ${pct}% match`} variant="green" />}
        </View>
        {why ? <Text style={{ color: colors.green, fontSize: 12, marginTop: 2 }}>{why}</Text> : null}
        <View style={{ flexDirection: "row", marginVertical: 16 }}>
          <View style={{ flex: 1 }}><Text style={{ color: colors.text3, fontSize: 11 }}>UNDER 26</Text><Text style={{ color: colors.red, fontSize: 28, fontWeight: "800" }}>{job.payU26}<Text style={{ fontSize: 13, color: colors.text3 }}> zł/h</Text></Text></View>
          <View style={{ flex: 1 }}><Text style={{ color: colors.text3, fontSize: 11 }}>26 AND OVER</Text><Text style={{ color: colors.text1, fontSize: 28, fontWeight: "800" }}>{job.pay26}<Text style={{ fontSize: 13, color: colors.text3 }}> zł/h</Text></Text></View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{job.docs.map((d) => <Tag key={d} label={d} />)}</View>
        <Text style={{ color: job.accommodation ? colors.green : colors.text3, marginTop: 10, fontWeight: "600" }}>
          {job.accommodation ? "🏠 Accommodation included" : "🏠 No accommodation provided"}
        </Text>
        <Text onPress={() => router.push(`/job/${job.id}`)} style={{ color: colors.red, marginTop: 14, fontWeight: "600" }}>Full details →</Text>
      </Animated.View>
    </GestureDetector>
  );
}

export default function Swipe() {
  const { colors, allJobs, swipes, recordSwipe, saveJob, resetSwipes, session } = useApp();
  const apply = useApply();

  const byId = useMemo(() => Object.fromEntries(allJobs.map((j) => [j.id, j])), [allJobs]);
  const taste = useMemo(() => buildTaste(swipes, byId), [swipes, byId]);
  const deck = useMemo(() => rankDeck(allJobs.filter((j) => !swipes[j.id]), taste), [allJobs, swipes, taste]);
  const entry = deck[0];

  const like = () => { recordSwipe(entry.job.id, "like"); saveJob(entry.job.id); Haptics.selectionAsync().catch(() => {}); };
  const pass = () => { recordSwipe(entry.job.id, "pass"); Haptics.selectionAsync().catch(() => {}); };
  const handle = (dir) => (dir === "right" ? like() : pass());

  if (!entry) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Text style={{ fontSize: 56 }}>🎯</Text>
        <Text style={{ color: colors.text1, fontSize: 24, fontWeight: "800", marginTop: 8 }}>You're all caught up!</Text>
        <Text style={{ color: colors.text2, marginVertical: 8, textAlign: "center" }}>New jobs show up here as agencies post them. Liked jobs are in Profile → Saved.</Text>
        <Button title="Start over (clear my swipes)" variant="ghost" onPress={resetSwipes} style={{ marginTop: 10 }} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 16 }}>
      <Text style={{ color: colors.text3, textAlign: "center", marginBottom: 4 }}>{deck.length} job{deck.length === 1 ? "" : "s"} left · swipe right to like, left to pass</Text>
      <Text style={{ color: colors.text3, textAlign: "center", fontSize: 11, marginBottom: 10 }}>
        {taste.count >= 3 ? "🧠 Learning your taste — best matches first" : `Swipe ${3 - taste.count} more to start personalising`}
        {!session ? "  ·  Sign in to save your taste" : ""}
      </Text>
      <View style={{ flex: 1 }}>
        {deck[1] && <View style={{ position: "absolute", left: 10, right: 10, top: 12, minHeight: 440, backgroundColor: colors.bg3, borderRadius: 22, borderWidth: 1, borderColor: colors.border }} />}
        <SwipeCard key={entry.job.id} entry={entry} onSwipe={handle} />
      </View>
      <View style={{ flexDirection: "row", gap: 10, paddingBottom: 8 }}>
        <Button title="✕ Pass" variant="ghost" style={{ flex: 1 }} onPress={pass} />
        <Button title="♥ Like" variant="secondary" style={{ flex: 1 }} onPress={like} />
        <Button title="✓ Apply" style={{ flex: 1 }} onPress={() => apply(entry.job)} />
      </View>
    </View>
  );
}
